"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { getT } from "@/lib/i18n-server";
import { fetchPreview, type LinkPreview } from "@/lib/link-preview";
import { createDemo } from "@/lib/demo";
import { runDraw } from "@/lib/run-draw";
import { createAdminClient, createClient, requireUser } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
import { cookieAttrs, esc, safeNext, siteUrl } from "@/lib/utils";

export type FormState = { error?: string; ok?: boolean } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const friendly = async (msg?: string) => {
  const t = await getT();
  if (msg && /[а-яё]/i.test(msg)) return t.db[msg] ?? msg; // messages raised by DB functions
  return msg?.includes("check constraint") ? t.checkFields : t.genericError;
};

export async function setLang(fd: FormData) {
  const lang = fd.get("lang");
  if (isLang(lang)) (await cookies()).set("lang", lang, { maxAge: 60 * 60 * 24 * 365, path: "/", ...cookieAttrs });
  revalidatePath("/", "layout");
}

export async function setTheme(fd: FormData) {
  const theme = fd.get("theme") === "light" ? "light" : "dark";
  (await cookies()).set("theme", theme, { maxAge: 60 * 60 * 24 * 365, path: "/", ...cookieAttrs });
  revalidatePath("/", "layout");
}

// ───────── auth ─────────
/** Server-side lookup; with email confirmation on, Supabase itself does not say whether an email is taken. */
const emailExists = async (email: string) =>
  !!(await createAdminClient().rpc("svc_email_exists", { p_email: email })).data;

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  const t = await getT();
  if (!name || name.length > 60) return { error: t.auth.nameReq };
  if (password.length < 6) return { error: t.auth.pwdShort };
  if (await emailExists(email)) return { error: t.auth.emailTaken };
  const supabase = await createClient();
  const next = safeNext(str(fd, "next"));
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message.includes("registered") ? t.auth.emailTaken : t.auth.signUpFailed + error.message };
  if (!data.session) return { ok: true }; // email confirmation is on: the form shows "check your inbox"
  redirect(next);
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const email = str(fd, "email");
  const { error } = await supabase.auth.signInWithPassword({ email, password: String(fd.get("password") ?? "") });
  if (error) {
    const t = (await getT()).auth;
    if (error.code === "email_not_confirmed") return { error: t.notConfirmed };
    return { error: (await emailExists(email)) ? t.badCreds : t.noAccount };
  }
  redirect(safeNext(str(fd, "next")));
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email");
  const t = (await getT()).auth;
  if (!(await emailExists(email))) return { error: t.noAccount };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/confirm?next=/reset` });
  if (error) return { error: error.status === 429 ? t.tooMany : t.signUpFailed + error.message };
  return { ok: true };
}

export async function updatePassword(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const password = String(fd.get("password") ?? "");
  const t = await getT();
  if (password.length < 6) return { error: t.auth.pwdShort };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? t.auth.samePassword : t.genericError };
  redirect("/groups");
}


export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ───────── profile ─────────
export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const t = await getT();
  const patch: { name: string; avatar_url?: string } = { name: str(fd, "name") };
  if (!patch.name) return { error: t.profile.nameEmpty };
  const file = fd.get("avatar");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return { error: t.profile.avatarSize };
    const path = `${user.id}/${Date.now()}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) return { error: t.profile.avatarFailed };
    patch.avatar_url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: await friendly(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAccount() {
  const { supabase, user } = await requireUser();
  const { data: files } = await supabase.storage.from("avatars").list(user.id);
  if (files?.length) await supabase.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  const { error } = await supabase.rpc("delete_me"); // cascades all user data
  if (error) throw new Error((await getT()).profile.deleteFailed);
  // local scope: just clear cookies, the user no longer exists on the auth server
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?deleted=1");
}

// ───────── groups ─────────
export async function createGroup(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const budget = str(fd, "budget");
  const { data, error } = await supabase.rpc("create_group", {
    p_name: str(fd, "name"),
    p_budget: budget ? Number(budget) : null,
    p_draw_date: str(fd, "draw_date") || null,
    p_gift_date: str(fd, "gift_date") || null,
    p_reveal_mode: str(fd, "reveal_mode") || "manual",
    p_anonymous: fd.get("anonymous") === "on",
  });
  if (error) return { error: await friendly(error.message) };
  if (fd.get("self_exclusions") === "on") await supabase.from("groups").update({ self_exclusions: true }).eq("id", data);
  redirect(`/g/${data}`);
}

export async function updateGroup(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const budget = str(fd, "budget");
  const draw = str(fd, "draw_date") || null;
  const gift = str(fd, "gift_date") || null;
  if (draw && gift && gift < draw) return { error: (await getT()).err.giftBeforeDraw };
  const patch: Record<string, unknown> = { name: str(fd, "name"), budget: budget ? Number(budget) : null, draw_date: draw, gift_date: gift };
  if (fd.has("reveal_mode")) patch.reveal_mode = str(fd, "reveal_mode");
  // the checkbox is only rendered before the draw; after it, anonymity stays as it was
  if (fd.has("anonymous_shown")) {
    patch.anonymous = fd.get("anonymous") === "on";
    patch.self_exclusions = fd.get("self_exclusions") === "on";
  }
  const { data, error } = await supabase
    .from("groups")
    .update(patch)
    .eq("id", groupId)
    .select("id");
  if (error || !data?.length) return { error: await friendly(error?.message) };
  revalidatePath(`/g/${groupId}`);
  return { ok: true };
}

export async function joinGroup(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const code = str(fd, "code").replace(/.*\/join\//, "");
  const { data, error } = await supabase.rpc("join_group", { p_code: code });
  if (error) return { error: await friendly(error.message) };
  redirect(`/g/${data}`);
}

/** Organizer removes a member by their group code (works in anonymous groups too). */
export async function removeMember(groupId: string, alias: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("remove_member", { p_group: groupId, p_alias: alias });
  if (error) return { error: (await getT()).err.cantRemove };
  revalidatePath(`/g/${groupId}`);
  return {};
}

export async function leaveGroup(groupId: string) {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("members").delete().eq("group_id", groupId).eq("user_id", user.id).select("user_id");
  if (!data?.length) return { error: (await getT()).err.cantRemove };
  redirect("/groups");
}

export async function deleteGroup(groupId: string) {
  const { supabase } = await requireUser();
  await supabase.from("groups").delete().eq("id", groupId);
  redirect("/groups");
}

export async function addExclusion(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const t = await getT();
  const [a, b] = [str(fd, "a"), str(fd, "b")].sort();
  if (!a || !b || a === b) return { error: t.err.pickTwo };
  const { error } = await supabase.from("exclusions").insert({ group_id: groupId, a, b });
  if (error) return { error: error.code === "23505" ? t.err.exclExists : t.err.exclFailed };
  revalidatePath(`/g/${groupId}`);
  return { ok: true };
}

export async function addPersonalExclusion(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const other = str(fd, "other");
  if (!other) return { error: (await getT()).err.pickTwo };
  const { error } = await supabase.rpc("add_personal_exclusion", { p_group: groupId, p_other: other });
  if (error) return { error: await friendly(error.message) };
  revalidatePath(`/g/${groupId}`);
  return { ok: true };
}

export async function removePersonalExclusion(groupId: string, other: string) {
  const { supabase, user } = await requireUser();
  await supabase.from("personal_exclusions").delete().match({ group_id: groupId, user_id: user.id, other_id: other });
  revalidatePath(`/g/${groupId}`);
}

export async function removeExclusion(groupId: string, a: string, b: string) {
  const { supabase } = await requireUser();
  await supabase.from("exclusions").delete().match({ group_id: groupId, a, b });
  revalidatePath(`/g/${groupId}`);
}

export async function startDraw(groupId: string): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  const { data: g } = await supabase.from("groups").select("owner_id").eq("id", groupId).single();
  const t = await getT();
  if (g?.owner_id !== user.id) return { error: t.err.onlyOwnerDraw };
  const res = await runDraw(groupId, t);
  revalidatePath(`/g/${groupId}`);
  return res;
}

export async function revealGroup(groupId: string): Promise<{ error?: string }> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reveal_group", { p_group: groupId });
  if (error) return { error: await friendly(error.message) };
  revalidatePath(`/g/${groupId}`, "layout");
  redirect(`/g/${groupId}/reveal`);
}

// ───────── wishlist ─────────
export async function addWish(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const t = await getT();
  const url = str(fd, "url");
  if (url && !/^https?:\/\//i.test(url)) return { error: t.err.urlScheme };
  const { error } = await supabase.from("wishlist_items").insert({
    group_id: groupId,
    user_id: user.id,
    title: str(fd, "title"),
    comment: str(fd, "comment"),
    url: url || null,
    image_url: url && str(fd, "image_url").startsWith("https://") ? str(fd, "image_url") : null,
    price: str(fd, "price").slice(0, 40) || null,
  });
  if (error) return { error: str(fd, "title") ? await friendly(error.message) : t.err.titleReq };
  revalidatePath(`/g/${groupId}/wishlist`);
  return { ok: true };
}

export async function previewLink(url: string): Promise<LinkPreview> {
  await requireUser();
  return fetchPreview(url);
}

export async function deleteWish(groupId: string, id: string) {
  const { supabase } = await requireUser();
  await supabase.from("wishlist_items").delete().eq("id", id);
  revalidatePath(`/g/${groupId}/wishlist`);
}

export async function saveDontGift(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("members").update({ dont_gift: str(fd, "dont_gift") }).match({ group_id: groupId, user_id: user.id });
  if (error) return { error: await friendly(error.message) };
  revalidatePath(`/g/${groupId}/wishlist`);
  return { ok: true };
}

// ───────── statuses ─────────
export async function setBought(groupId: string, value: boolean) {
  const { supabase } = await requireUser();
  await supabase.rpc("set_bought", { p_group: groupId, p_value: value });
  revalidatePath(`/g/${groupId}`, "layout");
}

export async function setReceived(groupId: string, value: boolean) {
  const { supabase } = await requireUser();
  await supabase.rpc("set_received", { p_group: groupId, p_value: value });
  revalidatePath(`/g/${groupId}`, "layout");
}

// ───────── thank-you to the Santa ─────────
export async function sendThanks(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const t = await getT();
  const text = str(fd, "thanks").slice(0, 300);
  const file = fd.get("photo");
  let photo: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: t.thanks.photoSize };
    photo = `${user.id}/${groupId}-${Date.now()}`;
    const { error } = await supabase.storage.from("thanks").upload(photo, file, { contentType: file.type });
    if (error) return { error: t.thanks.failed };
  }
  if (!text && !photo) return { error: t.thanks.empty };
  const { error } = await supabase.rpc("send_thanks", { p_group: groupId, p_text: text, p_photo: photo });
  if (error) return { error: await friendly(error.message) };

  const { data: a } = await createAdminClient()
    .from("assignments")
    .select("giver_id, groups(name)")
    .eq("group_id", groupId)
    .eq("receiver_id", user.id)
    .single();
  if (a) {
    const groupName = esc((a.groups as { name?: string } | null)?.name ?? "");
    await notify([a.giver_id], `🎁 Вам сказали спасибо за подарок в группе «${groupName}»: ${siteUrl()}/g/${groupId}/recipient`);
  }
  revalidatePath(`/g/${groupId}`, "layout");
  return { ok: true };
}

// ───────── anonymous chat ─────────
export type ChatMessage = { id: number; body: string; created_at: string; mine: boolean };

export async function loadMessages(groupId: string, toSanta: boolean): Promise<ChatMessage[]> {
  const { supabase, user } = await requireUser();
  if (toSanta) {
    const { data } = await supabase.rpc("santa_messages", { p_group: groupId });
    return (data ?? []) as ChatMessage[];
  }
  const { data } = await supabase
    .from("messages")
    .select("id, body, created_at, from_giver")
    .eq("group_id", groupId)
    .eq("giver_id", user.id)
    .order("id");
  return (data ?? []).map(({ from_giver, ...m }) => ({ ...m, mine: from_giver }));
}

export async function sendMessage(groupId: string, toSanta: boolean, body: string): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  const text = body.trim();
  if (!text || text.length > 2000) return { error: (await getT()).err.msgLen };
  const { error } = await supabase.rpc("send_message", { p_group: groupId, p_to_santa: toSanta, p_body: text });
  if (error) return { error: await friendly(error.message) };

  // notify the other side without revealing who wrote
  const admin = createAdminClient();
  const { data: a } = await admin
    .from("assignments")
    .select("giver_id, receiver_id, groups(name)")
    .eq("group_id", groupId)
    .eq(toSanta ? "receiver_id" : "giver_id", user.id)
    .single();
  if (a) {
    const groupName = esc((a.groups as { name?: string } | null)?.name ?? "");
    await notify(
      [toSanta ? a.giver_id : a.receiver_id],
      toSanta
        ? `💌 Ваш получатель ответил вам в группе «${groupName}»: ${siteUrl()}/g/${groupId}/recipient`
        : `🎅 Тайный Санта написал вам в группе «${groupName}»: ${siteUrl()}/g/${groupId}/santa`,
    );
  }
  return {};
}

// ───────── notifications ─────────
export async function markNotificationsRead() {
  const { supabase, user } = await requireUser();
  await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  revalidatePath("/", "layout");
}

// ───────── demo ─────────
export async function startDemo(): Promise<FormState> {
  const t = await getT();
  let gid: string;
  try {
    gid = await createDemo(t);
  } catch (e) {
    console.error("demo failed", e);
    return { error: t.home.demoFailed };
  }
  redirect(`/g/${gid}`);
}
