"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fetchPreview, type LinkPreview } from "@/lib/link-preview";
import { runDraw } from "@/lib/run-draw";
import { createAdminClient, createClient, requireUser } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
import { esc, siteUrl } from "@/lib/utils";

export type FormState = { error?: string; ok?: boolean } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const friendly = (msg?: string) =>
  !msg ? "Что-то пошло не так" : /[а-яё]/i.test(msg) ? msg : msg.includes("check constraint") ? "Проверьте поля формы" : "Что-то пошло не так";

// ───────── auth ─────────
export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!name || name.length > 60) return { error: "Введите имя (до 60 символов)" };
  if (password.length < 6) return { error: "Пароль — минимум 6 символов" };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
  if (error) return { error: error.message.includes("registered") ? "Этот email уже зарегистрирован" : "Не удалось зарегистрироваться: " + error.message };
  if (!data.session) return { error: "Аккаунт создан, войдите с этим email и паролем" };
  redirect(safeNext(str(fd, "next")));
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(fd, "email"), password: String(fd.get("password") ?? "") });
  if (error) return { error: "Неверный email или пароль" };
  redirect(safeNext(str(fd, "next")));
}

const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/groups");

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ───────── profile ─────────
export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const patch: { name: string; avatar_url?: string } = { name: str(fd, "name") };
  if (!patch.name) return { error: "Имя не может быть пустым" };
  const file = fd.get("avatar");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return { error: "Аватар — до 2 МБ" };
    const path = `${user.id}/${Date.now()}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) return { error: "Не удалось загрузить аватар (PNG, JPG, WEBP, GIF)" };
    patch.avatar_url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: friendly(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAccount() {
  const { user } = await requireUser();
  const admin = createAdminClient();
  const { data: files } = await admin.storage.from("avatars").list(user.id);
  if (files?.length) await admin.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  // end the session first: once the user is gone, signOut can no longer clear cookies
  const supabase = await createClient();
  await supabase.auth.signOut();
  const { error } = await admin.auth.admin.deleteUser(user.id); // cascades all user data
  if (error) throw new Error("Не удалось удалить аккаунт");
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
  });
  if (error) return { error: friendly(error.message) };
  redirect(`/g/${data}`);
}

export async function updateGroup(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const budget = str(fd, "budget");
  const draw = str(fd, "draw_date") || null;
  const gift = str(fd, "gift_date") || null;
  if (draw && gift && gift < draw) return { error: "Дата вручения раньше даты жеребьёвки" };
  const { data, error } = await supabase
    .from("groups")
    .update({ name: str(fd, "name"), budget: budget ? Number(budget) : null, draw_date: draw, gift_date: gift })
    .eq("id", groupId)
    .select("id");
  if (error || !data?.length) return { error: friendly(error?.message) };
  revalidatePath(`/g/${groupId}`);
  return { ok: true };
}

export async function joinGroup(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const code = str(fd, "code").replace(/.*\/join\//, "");
  const { data, error } = await supabase.rpc("join_group", { p_code: code });
  if (error) return { error: friendly(error.message) };
  redirect(`/g/${data}`);
}

export async function removeMember(groupId: string, userId: string) {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("members").delete().eq("group_id", groupId).eq("user_id", userId).select("user_id");
  if (!data?.length) return { error: "Нельзя удалить участника (жеребьёвка уже прошла?)" };
  if (userId === user.id) redirect("/groups");
  revalidatePath(`/g/${groupId}`);
  return {};
}

export async function deleteGroup(groupId: string) {
  const { supabase } = await requireUser();
  await supabase.from("groups").delete().eq("id", groupId);
  redirect("/groups");
}

export async function addExclusion(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const [a, b] = [str(fd, "a"), str(fd, "b")].sort();
  if (!a || !b || a === b) return { error: "Выберите двух разных участников" };
  const { error } = await supabase.from("exclusions").insert({ group_id: groupId, a, b });
  if (error) return { error: error.code === "23505" ? "Такое исключение уже есть" : "Не удалось добавить исключение" };
  revalidatePath(`/g/${groupId}`);
  return { ok: true };
}

export async function removeExclusion(groupId: string, a: string, b: string) {
  const { supabase } = await requireUser();
  await supabase.from("exclusions").delete().match({ group_id: groupId, a, b });
  revalidatePath(`/g/${groupId}`);
}

export async function startDraw(groupId: string): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  const { data: g } = await supabase.from("groups").select("owner_id").eq("id", groupId).single();
  if (g?.owner_id !== user.id) return { error: "Жеребьёвку запускает только организатор" };
  const res = await runDraw(groupId);
  revalidatePath(`/g/${groupId}`);
  return res;
}

export async function revealGroup(groupId: string): Promise<{ error?: string }> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reveal_group", { p_group: groupId });
  if (error) return { error: friendly(error.message) };
  revalidatePath(`/g/${groupId}`, "layout");
  redirect(`/g/${groupId}/reveal`);
}

// ───────── wishlist ─────────
export async function addWish(groupId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const url = str(fd, "url");
  if (url && !/^https?:\/\//i.test(url)) return { error: "Ссылка должна начинаться с http:// или https://" };
  const { error } = await supabase.from("wishlist_items").insert({
    group_id: groupId,
    user_id: user.id,
    title: str(fd, "title"),
    comment: str(fd, "comment"),
    url: url || null,
    image_url: url && str(fd, "image_url").startsWith("https://") ? str(fd, "image_url") : null,
    price: url ? str(fd, "price").slice(0, 40) || null : null,
  });
  if (error) return { error: str(fd, "title") ? friendly(error.message) : "Введите название" };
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
  if (error) return { error: friendly(error.message) };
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
  if (!text || text.length > 2000) return { error: "Сообщение пустое или слишком длинное" };
  const { error } = await supabase.rpc("send_message", { p_group: groupId, p_to_santa: toSanta, p_body: text });
  if (error) return { error: friendly(error.message) };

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
