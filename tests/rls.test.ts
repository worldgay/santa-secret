// Security checks against a LOCAL Supabase (`npx supabase start`). Skipped otherwise.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { draw } from "../lib/draw";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const local = url.includes("127.0.0.1") || url.includes("localhost");

describe.skipIf(!local)("RLS: pairs are visible only to the giver", () => {
  const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY ?? "x", { auth: { persistSession: false } });
  const users: { id: string; c: SupabaseClient }[] = [];
  let outsider: SupabaseClient;
  let gid = "";
  let pairs: Record<string, string> = {};

  async function makeUser(i: number) {
    const email = `t${Date.now()}_${i}@test.local`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: "secret123", email_confirm: true, user_metadata: { name: `User ${i}` } });
    if (error) throw error;
    const c = createClient(url, anonKey, { auth: { persistSession: false } });
    await c.auth.signInWithPassword({ email, password: "secret123" });
    return { id: data.user.id, c };
  }

  beforeAll(async () => {
    for (let i = 0; i < 4; i++) users.push(await makeUser(i));
    outsider = (await makeUser(9)).c;
    const { data, error } = await users[0].c.rpc("create_group", { p_name: "Test", p_budget: 5000, p_draw_date: null, p_gift_date: null });
    if (error) throw error;
    gid = data;
    const { data: g } = await users[0].c.from("groups").select("invite_code").eq("id", gid).single();
    for (const u of users.slice(1)) await u.c.rpc("join_group", { p_code: g!.invite_code });
    const [a, b] = [users[1].id, users[2].id].sort();
    const ex = await users[0].c.from("exclusions").insert({ group_id: gid, a, b });
    expect(ex.error).toBeNull();
    const res = draw(users.map((u) => u.id), [[a, b]]);
    if (!res.ok) throw new Error("draw failed");
    pairs = res.pairs;
    await admin.from("assignments").insert(Object.entries(pairs).map(([giver_id, receiver_id]) => ({ group_id: gid, giver_id, receiver_id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", gid);
  }, 30000);

  it("each member (organizer included) reads exactly their own pair", async () => {
    for (const u of users) {
      const { data } = await u.c.rpc("my_recipient", { p_group: gid });
      expect(data).toHaveLength(1);
      expect(data![0].receiver_id).toBe(pairs[u.id]);
      expect((await u.c.from("assignments").select("giver_id").eq("group_id", gid)).data).toHaveLength(1);
      // receiver_id is not readable directly any more
      expect((await u.c.from("assignments").select("receiver_id").eq("group_id", gid)).error).not.toBeNull();
    }
  });

  it("anon and outsiders read nothing", async () => {
    const anon = createClient(url, anonKey, { auth: { persistSession: false } });
    expect((await anon.from("assignments").select("*")).data ?? []).toHaveLength(0);
    expect((await outsider.from("assignments").select("giver_id")).data).toHaveLength(0);
    expect((await outsider.from("groups").select("*").eq("id", gid)).data).toHaveLength(0);
    expect((await outsider.from("members").select("*").eq("group_id", gid)).data).toHaveLength(0);
    expect((await outsider.rpc("group_progress", { p_group: gid })).data ?? []).toHaveLength(0);
  });

  it("members cannot write pairs or flip draw state", async () => {
    const u = users[1];
    const ins = await u.c.from("assignments").insert({ group_id: gid, giver_id: u.id, receiver_id: users[3].id });
    expect(ins.error).not.toBeNull();
    const upd = await users[0].c.from("groups").update({ drawn_at: null }).eq("id", gid);
    expect(upd.error).not.toBeNull();
    const upd2 = await users[0].c.from("groups").update({ owner_id: users[1].id }).eq("id", gid);
    expect(upd2.error).not.toBeNull();
  });

  it("exclusions are honored and visible only to organizer", async () => {
    expect(pairs[users[1].id]).not.toBe(users[2].id);
    expect(pairs[users[2].id]).not.toBe(users[1].id);
    expect((await users[1].c.from("exclusions").select("*").eq("group_id", gid)).data).toHaveLength(0);
    expect((await users[0].c.from("exclusions").select("*").eq("group_id", gid)).data).toHaveLength(1);
  });

  it("wishlist is readable by owner and their giver only", async () => {
    const recv = users[1];
    await recv.c.from("wishlist_items").insert({ group_id: gid, user_id: recv.id, title: "Носки" });
    const giver = users.find((u) => pairs[u.id] === recv.id)!;
    const other = users.find((u) => u !== giver && u !== recv)!;
    expect((await giver.c.from("wishlist_items").select("*").eq("user_id", recv.id)).data).toHaveLength(1);
    expect((await other.c.from("wishlist_items").select("*").eq("user_id", recv.id)).data).toHaveLength(0);
  });

  it("chat hides the santa from the receiver", async () => {
    const giver = users[0];
    const recv = users.find((u) => u.id === pairs[giver.id])!;
    expect((await giver.c.rpc("send_message", { p_group: gid, p_to_santa: false, p_body: "Привет!" })).error).toBeNull();
    expect((await recv.c.rpc("send_message", { p_group: gid, p_to_santa: true, p_body: "Спасибо" })).error).toBeNull();
    const { data } = await recv.c.rpc("santa_messages", { p_group: gid });
    expect(data).toHaveLength(2);
    expect(JSON.stringify(data)).not.toContain(giver.id);
    expect(Object.keys(data![0]).sort()).toEqual(["body", "created_at", "id", "mine"]);
    expect((await recv.c.from("messages").select("*")).data?.filter((m) => m.group_id === gid && m.giver_id === giver.id)).toHaveLength(0);
    const other = users.find((u) => u !== giver && u !== recv)!;
    expect((await other.c.rpc("santa_messages", { p_group: gid })).data?.map((m: { body: string }) => m.body)).not.toContain("Привет!");
  });

  it("statuses roll up to counts only", async () => {
    await users[0].c.rpc("set_bought", { p_group: gid, p_value: true });
    await users[2].c.rpc("set_received", { p_group: gid, p_value: true });
    const { data } = await users[3].c.rpc("group_progress", { p_group: gid });
    expect(data).toEqual([{ total: 4, bought: 1, received: 1 }]);
  });

  it("nobody can join after the draw", async () => {
    const { data: g } = await users[0].c.from("groups").select("invite_code").eq("id", gid).single();
    const { error } = await outsider.rpc("join_group", { p_code: g!.invite_code });
    expect(error?.message).toContain("уже прошла");
  });

  it("reveal: hidden until the organizer opens it, then members only", async () => {
    expect((await users[1].c.rpc("group_reveal", { p_group: gid })).data).toHaveLength(0);
    expect((await users[1].c.rpc("reveal_group", { p_group: gid })).error).not.toBeNull(); // not organizer
    expect((await users[0].c.rpc("reveal_group", { p_group: gid })).error).toBeNull(); // no gift date set
    expect((await users[1].c.rpc("group_reveal", { p_group: gid })).data).toHaveLength(4);
    expect((await outsider.rpc("group_reveal", { p_group: gid })).data).toHaveLength(0);
  });

  it("app secret header unlocks server access; wrong or missing header does not", async () => {
    const secret = randomBytes(16).toString("hex");
    const hash = createHash("sha256").update(secret).digest("hex");
    execSync(`docker exec supabase_db_santa-secret psql -U postgres -c "insert into private.app_secret values ('${hash}') on conflict do nothing"`);
    const as = (h: string) => createClient(url, anonKey, { auth: { persistSession: false }, global: { headers: { "x-app-secret": h } } });
    expect((await as(secret).from("assignments").select("*").eq("group_id", gid)).data).toHaveLength(4);
    expect((await as("wrong").from("assignments").select("*").eq("group_id", gid)).data ?? []).toHaveLength(0);
    expect((await as("wrong").from("tg_links").insert({ user_id: users[0].id, chat_id: 1 })).error).not.toBeNull();
    // signed-in users cannot use it even with the header (policies are for anon only)
    const { data: sess } = await users[1].c.auth.getSession();
    const u = createClient(url, anonKey, { auth: { persistSession: false }, global: { headers: { "x-app-secret": secret, Authorization: `Bearer ${sess.session!.access_token}` } } });
    expect((await u.from("assignments").select("giver_id").eq("group_id", gid)).data).toHaveLength(1);
    // emails: server only; wrong secret gets nothing, signed-in users cannot call it
    const ids = users.map((x) => x.id);
    expect((await as(secret).rpc("svc_user_emails", { p_ids: ids })).data).toHaveLength(4);
    expect((await as("wrong").rpc("svc_user_emails", { p_ids: ids })).data ?? []).toHaveLength(0);
    expect((await u.rpc("svc_user_emails", { p_ids: ids })).error).not.toBeNull();
    const { data: me } = await admin.auth.admin.getUserById(users[0].id);
    expect((await as(secret).rpc("svc_email_exists", { p_email: me.user!.email!.toUpperCase() })).data).toBe(true);
    expect((await as(secret).rpc("svc_email_exists", { p_email: "nobody@test.local" })).data).toBe(false);
    expect((await as("wrong").rpc("svc_email_exists", { p_email: me.user!.email! })).data).toBe(false);
    expect((await u.rpc("svc_email_exists", { p_email: me.user!.email! })).error).not.toBeNull();
    execSync(`docker exec supabase_db_santa-secret psql -U postgres -c "delete from private.app_secret where hash = '${hash}'"`);
  });

  it("anonymous group: members are codes, the giver never learns the receiver", async () => {
    const [a, b, c] = [await makeUser(11), await makeUser(12), await makeUser(13)];
    const { data: ag, error } = await a.c.rpc("create_group", { p_name: "Anon", p_budget: null, p_draw_date: null, p_gift_date: null, p_reveal_mode: "auto", p_anonymous: true });
    expect(error).toBeNull();
    const { data: g } = await a.c.from("groups").select("invite_code, anonymous").eq("id", ag).single();
    expect(g!.anonymous).toBe(true);
    for (const u of [b, c]) await u.c.rpc("join_group", { p_code: g!.invite_code });

    // others are visible only by code
    expect((await b.c.from("members").select("user_id").eq("group_id", ag)).data).toEqual([{ user_id: b.id }]);
    const { data: list } = await b.c.rpc("group_members", { p_group: ag });
    expect(list).toHaveLength(3);
    expect(JSON.stringify(list)).not.toContain(a.id);
    expect(JSON.stringify(list)).not.toContain("User 11");
    expect(list!.filter((m: { is_owner: boolean }) => m.is_owner)).toHaveLength(0); // organizer hidden too
    expect((await b.c.from("profiles").select("id").eq("id", c.id)).data).toHaveLength(0);

    // organizer removes by code only; members cannot
    const cAlias = (await c.c.rpc("group_members", { p_group: ag })).data!.find((m: { is_me: boolean }) => m.is_me).alias;
    expect((await b.c.rpc("remove_member", { p_group: ag, p_alias: cAlias })).error).not.toBeNull();

    const p = { [a.id]: b.id, [b.id]: c.id, [c.id]: a.id };
    await admin.from("assignments").insert(Object.entries(p).map(([giver_id, receiver_id]) => ({ group_id: ag, giver_id, receiver_id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", ag);

    await b.c.from("wishlist_items").insert({ group_id: ag, user_id: b.id, title: "Шарф" });
    const { data: mine } = await a.c.rpc("my_recipient", { p_group: ag });
    expect(mine![0].receiver_id).toBeNull();
    expect(mine![0].name).toBeNull();
    expect((await a.c.from("wishlist_items").select("title").eq("group_id", ag).neq("user_id", a.id)).data).toEqual([{ title: "Шарф" }]);
    expect((await c.c.from("wishlist_items").select("title").eq("group_id", ag)).data).toHaveLength(0);

    // anonymity is locked after the draw; reveal (auto, no gift date) shows codes, not names
    expect((await a.c.from("groups").update({ anonymous: false }).eq("id", ag)).error).not.toBeNull();
    const { data: rev } = await c.c.rpc("group_reveal", { p_group: ag });
    expect(rev).toHaveLength(3);
    expect(JSON.stringify(rev)).not.toContain("User 1");
    expect(rev!.every((r: { giver_name: string }) => r.giver_name.startsWith("#"))).toBe(true);
  });

  it("reveal modes: off never opens, personal shows only my own Santa after receiving", async () => {
    const [a, b, c] = [await makeUser(21), await makeUser(22), await makeUser(23)];
    const { data: og } = await a.c.rpc("create_group", { p_name: "Off", p_budget: null, p_draw_date: null, p_gift_date: null, p_reveal_mode: "off" });
    const { data: g } = await a.c.from("groups").select("invite_code").eq("id", og).single();
    for (const u of [b, c]) await u.c.rpc("join_group", { p_code: g!.invite_code });
    const p = { [a.id]: b.id, [b.id]: c.id, [c.id]: a.id };
    await admin.from("assignments").insert(Object.entries(p).map(([giver_id, receiver_id]) => ({ group_id: og, giver_id, receiver_id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", og);
    expect((await a.c.rpc("reveal_group", { p_group: og })).error).not.toBeNull();
    expect((await a.c.rpc("group_reveal", { p_group: og })).data).toHaveLength(0);

    expect((await a.c.from("groups").update({ reveal_mode: "personal" }).eq("id", og)).error).toBeNull();
    expect((await b.c.rpc("my_santa", { p_group: og })).data![0].santa_name).toBeNull();
    await b.c.rpc("set_received", { p_group: og, p_value: true });
    expect((await b.c.rpc("my_santa", { p_group: og })).data![0].santa_name).toBe("User 21");
    expect((await b.c.rpc("group_reveal", { p_group: og })).data).toHaveLength(0);
  });

  it("notifications: only the server writes, each user reads and marks only their own", async () => {
    const [a, b] = users;
    await admin.from("notifications").insert({ user_id: a.id, body: "hi", url: "/groups" });
    expect((await a.c.from("notifications").insert({ user_id: b.id, body: "spoof" })).error).not.toBeNull();
    expect((await a.c.from("notifications").select("body").eq("body", "hi")).data).toHaveLength(1);
    expect((await b.c.from("notifications").select("body").eq("body", "hi")).data).toHaveLength(0);
    await b.c.from("notifications").update({ read: true }).eq("user_id", a.id);
    expect((await admin.from("notifications").select("read").eq("user_id", a.id).single()).data!.read).toBe(false);
    expect((await a.c.from("notifications").update({ body: "edited" }).eq("user_id", a.id)).error).not.toBeNull();
  });

  it("account deletion after the draw stitches the chain and clears the old chat", async () => {
    const q = [await makeUser(30), await makeUser(31), await makeUser(32), await makeUser(33)];
    const { data: sg } = await q[0].c.rpc("create_group", { p_name: "Stitch", p_budget: null, p_draw_date: null, p_gift_date: null });
    const { data: g } = await q[0].c.from("groups").select("invite_code").eq("id", sg).single();
    for (const u of q.slice(1)) await u.c.rpc("join_group", { p_code: g!.invite_code });
    // chain 30 -> 31 -> 32 -> 33 -> 30
    await admin.from("assignments").insert(q.map((u, i) => ({ group_id: sg, giver_id: u.id, receiver_id: q[(i + 1) % 4].id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", sg);
    await q[0].c.rpc("send_message", { p_group: sg, p_to_santa: false, p_body: "для 31" });

    expect((await q[1].c.rpc("delete_me")).error).toBeNull();

    const { data: rows } = await admin.from("assignments").select("giver_id, receiver_id").eq("group_id", sg);
    expect(rows).toHaveLength(3);
    expect(rows!.find((r) => r.giver_id === q[0].id)!.receiver_id).toBe(q[2].id);
    expect((await q[2].c.rpc("santa_messages", { p_group: sg })).data ?? []).toHaveLength(0); // 32 never sees the old thread
    expect((await q[0].c.from("notifications").select("url").like("url", `%${sg}%`)).data).toHaveLength(1);

    // deleting the whole group does not stitch or notify anyone
    expect((await q[0].c.from("groups").delete().eq("id", sg)).error).toBeNull();
    expect((await admin.from("notifications").select("id").like("url", `%${sg}%`)).data).toHaveLength(1);
  });

  it("personal exclusions: private, at most two, honored only before the draw", async () => {
    const q = [await makeUser(40), await makeUser(41), await makeUser(42), await makeUser(43)];
    const { data: pg } = await q[0].c.rpc("create_group", { p_name: "Personal", p_budget: null, p_draw_date: null, p_gift_date: null });
    const { data: g } = await q[0].c.from("groups").select("invite_code").eq("id", pg).single();
    for (const u of q.slice(1)) await u.c.rpc("join_group", { p_code: g!.invite_code });
    const add = (u: number, other: number) => q[u].c.rpc("add_personal_exclusion", { p_group: pg, p_other: q[other].id });

    expect((await add(1, 2)).error?.message).toContain("не разрешил"); // off by default
    expect((await q[1].c.from("groups").update({ self_exclusions: true }).eq("id", pg).select("id")).data).toHaveLength(0); // not the organizer
    await q[0].c.from("groups").update({ self_exclusions: true }).eq("id", pg);
    expect((await add(1, 2)).error).toBeNull();
    expect((await add(1, 3)).error).toBeNull();
    expect((await add(1, 0)).error?.message).toContain("не больше двух");
    expect((await add(1, 1)).error).not.toBeNull(); // not myself
    expect((await q[1].c.from("personal_exclusions").insert({ group_id: pg, user_id: q[1].id, other_id: q[0].id })).error).not.toBeNull();
    expect((await q[1].c.from("personal_exclusions").select("other_id").eq("group_id", pg)).data).toHaveLength(2);
    expect((await q[0].c.from("personal_exclusions").select("other_id").eq("group_id", pg)).data).toHaveLength(0); // organizer
    expect((await outsider.rpc("add_personal_exclusion", { p_group: pg, p_other: q[1].id })).error).not.toBeNull();

    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", pg);
    expect((await add(2, 3)).error?.message).toContain("уже прошла");
  });

  it("thanks: the receiver writes it, only their Santa sees it, the group only after the reveal", async () => {
    const q = [await makeUser(50), await makeUser(51), await makeUser(52)];
    const { data: tg } = await q[0].c.rpc("create_group", { p_name: "Thanks", p_budget: null, p_draw_date: null, p_gift_date: null });
    const { data: g } = await q[0].c.from("groups").select("invite_code").eq("id", tg).single();
    for (const u of q.slice(1)) await u.c.rpc("join_group", { p_code: g!.invite_code });
    // 50 -> 51 -> 52 -> 50
    await admin.from("assignments").insert(q.map((u, i) => ({ group_id: tg, giver_id: u.id, receiver_id: q[(i + 1) % 3].id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", tg);

    const photo = `${q[1].id}/${tg}-1`;
    const png = new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" });
    expect((await q[1].c.storage.from("thanks").upload(photo, png, { contentType: "image/png" })).error).toBeNull();
    expect((await q[1].c.storage.from("thanks").upload(`${q[2].id}/x`, png, { contentType: "image/png" })).error).not.toBeNull(); // not my folder
    expect((await q[1].c.rpc("send_thanks", { p_group: tg, p_text: "Спасибо!", p_photo: `${q[2].id}/x` })).error).not.toBeNull();
    expect((await q[1].c.rpc("send_thanks", { p_group: tg, p_text: "Спасибо!", p_photo: photo })).error).toBeNull();

    // Santa (50) sees it on their own row and can open the photo; 52 cannot
    const mine = await q[0].c.from("assignments").select("thanks, thanks_photo, received").eq("group_id", tg).single();
    expect(mine.data).toEqual({ thanks: "Спасибо!", thanks_photo: photo, received: true });
    expect((await q[0].c.storage.from("thanks").createSignedUrl(photo, 60)).error).toBeNull();
    expect((await q[2].c.storage.from("thanks").createSignedUrl(photo, 60)).error).not.toBeNull();
    expect((await q[2].c.from("assignments").select("thanks").eq("group_id", tg)).data).toEqual([{ thanks: null }]); // only 52's own row

    // after the reveal the whole group sees it
    await admin.from("groups").update({ revealed_at: new Date().toISOString() }).eq("id", tg);
    const rev = (await q[2].c.rpc("group_reveal", { p_group: tg })).data as { thanks: string | null }[];
    expect(rev.map((r) => r.thanks)).toContain("Спасибо!");
    expect((await q[2].c.storage.from("thanks").createSignedUrl(photo, 60)).error).toBeNull();
    expect((await outsider.storage.from("thanks").createSignedUrl(photo, 60)).error).not.toBeNull();
  });

  it("gift day comes early once everyone has received their gift", async () => {
    const q = [await makeUser(60), await makeUser(61), await makeUser(62)];
    const { data: ag } = await q[0].c.rpc("create_group", { p_name: "Early", p_budget: null, p_draw_date: null, p_gift_date: "2099-12-31", p_reveal_mode: "auto" });
    const { data: g } = await q[0].c.from("groups").select("invite_code").eq("id", ag).single();
    for (const u of q.slice(1)) await u.c.rpc("join_group", { p_code: g!.invite_code });
    await admin.from("assignments").insert(q.map((u, i) => ({ group_id: ag, giver_id: u.id, receiver_id: q[(i + 1) % 3].id })));
    await admin.from("groups").update({ drawn_at: new Date().toISOString() }).eq("id", ag);

    for (const u of q.slice(0, 2)) await u.c.rpc("set_received", { p_group: ag, p_value: true });
    expect((await q[1].c.rpc("group_reveal", { p_group: ag })).data).toHaveLength(0); // one gift still on its way
    await q[2].c.rpc("set_received", { p_group: ag, p_value: true });
    expect((await q[1].c.rpc("group_reveal", { p_group: ag })).data).toHaveLength(3);
  });

  it("delete_me removes only the caller and their data", async () => {
    const u = await makeUser(7);
    expect((await createClient(url, anonKey).rpc("delete_me")).error).not.toBeNull(); // anon cannot
    expect((await u.c.rpc("delete_me")).error).toBeNull();
    expect((await admin.from("profiles").select("id").eq("id", u.id)).data).toHaveLength(0);
    expect((await admin.from("profiles").select("id").eq("id", users[0].id)).data).toHaveLength(1);
  });
});
