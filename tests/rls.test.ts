// Security checks against a LOCAL Supabase (`npx supabase start`). Skipped otherwise.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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
      const { data } = await u.c.from("assignments").select("*").eq("group_id", gid);
      expect(data).toHaveLength(1);
      expect(data![0].giver_id).toBe(u.id);
      expect(data![0].receiver_id).toBe(pairs[u.id]);
    }
  });

  it("anon and outsiders read nothing", async () => {
    const anon = createClient(url, anonKey, { auth: { persistSession: false } });
    expect((await anon.from("assignments").select("*")).data ?? []).toHaveLength(0);
    expect((await outsider.from("assignments").select("*")).data).toHaveLength(0);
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
});
