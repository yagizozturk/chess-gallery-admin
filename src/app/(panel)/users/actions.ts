"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { getAuthInfo } from "@/lib/auth-users";
import { getFeatures } from "@/lib/features";
import { fetchAll } from "@/lib/fetch-all";
import { addLedgerEntry, balanceOf } from "@/lib/ledger";
import { ADMIN_ROLE } from "@/lib/roles";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";

const Id = z.uuid();
const Reason = z.string().trim().min(3, "Sebep gerekli").max(500);

function revalidateUser(id: string) {
  revalidatePath("/users");
  revalidatePath(`/users/${id}`);
  revalidatePath("/leaderboard");
  revalidatePath("/");
}

async function mustProfile(id: string) {
  const profile = must(await adminDb().from("profiles").select("id, display_name").eq("id", id).maybeSingle());
  if (!profile) throw new UserError("Kullanıcı bulunamadı.");
  return profile;
}

/** Manual coins: a ledger row with reason admin_adjustment (needs the coin-adjustment migration). The balance cannot go below 0. */
export const adjustCoins = adminAction(
  z.object({ userId: Id, amount: z.coerce.number().int("Tam sayı").refine((v) => v !== 0, "0 olamaz").refine((v) => Math.abs(v) <= 1_000_000, "Çok büyük"), reason: Reason }),
  async ({ userId, amount, reason }, admin) => {
    if (!(await getFeatures()).coinAdjustment) throw new UserError("Coin düzeltmesi için 20261216100100_admin_coin_adjustment.sql migration'ı gerekli.");
    await mustProfile(userId);
    const before = await balanceOf(userId);
    if (before + amount < 0) throw new UserError(`Bakiye eksiye düşemez (şu an ${before}).`);
    await addLedgerEntry({ userId, amount, reason: "admin_adjustment", note: reason, adminId: admin.id });
    await audit(admin, { action: "user.coin_adjust", targetType: "user", targetId: userId, reason, before: { balance: before }, after: { balance: before + amount, amount } });
    revalidateUser(userId);
    return { ok: true, message: `Bakiye ${before} → ${before + amount}` };
  },
);

/**
 * Clears the map progress (all sections or one): player_progress, player_section_state and open attempts.
 * Kept: ledger, rating, streak, achievements, finished attempts and guesses (history).
 */
export const resetProgress = adminAction(z.object({ userId: Id, sectionId: Id.nullable(), reason: Reason }), async ({ userId, sectionId, reason }, admin) => {
  await mustProfile(userId);
  const db = adminDb();
  let chapterIds: string[] | null = null;
  if (sectionId) {
    chapterIds = (await fetchAll<{ id: string }>((a, b) => db.from("chapters").select("id").eq("section_id", sectionId).range(a, b))).map((c) => c.id);
    if (!chapterIds.length) throw new UserError("Section'da adım yok.");
  }
  let progressQuery = db.from("player_progress").delete().eq("user_id", userId);
  let openQuery = db.from("puzzle_attempts").delete().eq("user_id", userId).eq("status", "started");
  if (chapterIds) {
    progressQuery = progressQuery.in("chapter_id", chapterIds);
    openQuery = openQuery.in("chapter_id", chapterIds);
  }
  const progress = must(await progressQuery.select("chapter_id")) ?? [];
  const open = must(await openQuery.select("id")) ?? [];
  let stateQuery = db.from("player_section_state").delete().eq("user_id", userId);
  if (sectionId) stateQuery = stateQuery.eq("section_id", sectionId);
  const states = must(await stateQuery.select("section_id")) ?? [];

  const counts = { progress: progress.length, openAttempts: open.length, sectionStates: states.length };
  await audit(admin, { action: "user.progress_reset", targetType: "user", targetId: userId, reason, before: { sectionId: sectionId ?? "all", ...counts } });
  revalidateUser(userId);
  return { ok: true, message: `Sıfırlandı: ${counts.progress} adım, ${counts.sectionStates} section durumu, ${counts.openAttempts} açık deneme` };
});

export const setAdmin = adminAction(z.object({ userId: Id, admin: z.boolean(), reason: Reason }), async ({ userId, admin: makeAdmin, reason }, admin) => {
  if (userId === admin.id && !makeAdmin) throw new UserError("Kendi admin yetkini kaldıramazsın.");
  const { data, error } = await adminDb().auth.admin.getUserById(userId);
  if (error || !data.user) throw new UserError("Auth kullanıcısı bulunamadı.");
  if (makeAdmin && data.user.is_anonymous) throw new UserError("Anonim hesap admin yapılamaz (e-postası yok, panele giremez).");
  // GoTrue merges app_metadata, so a removed key would stay: set role to null instead.
  const { error: updateError } = await adminDb().auth.admin.updateUserById(userId, { app_metadata: { role: makeAdmin ? ADMIN_ROLE : null } });
  if (updateError) throw updateError;
  await audit(admin, { action: makeAdmin ? "user.admin_grant" : "user.admin_revoke", targetType: "user", targetId: userId, reason, before: { role: data.user.app_metadata?.role ?? null } });
  revalidateUser(userId);
  return { ok: true, message: makeAdmin ? "Admin yapıldı" : "Admin yetkisi kaldırıldı" };
});

/** Auth ban (no new sign-in / token refresh) and, with the ban migration, profiles.banned_at (RPCs refuse, leaderboards hide). */
export const banUser = adminAction(z.object({ userId: Id, reason: Reason }), async ({ userId, reason }, admin) => {
  if (userId === admin.id) throw new UserError("Kendini engelleyemezsin.");
  const info = await getAuthInfo(userId);
  if (!info) throw new UserError("Auth kullanıcısı bulunamadı.");
  if (info.isAdmin) throw new UserError("Önce admin yetkisini kaldır.");
  const { error } = await adminDb().auth.admin.updateUserById(userId, { ban_duration: "876000h" });
  if (error) throw error;
  const features = await getFeatures();
  if (features.ban) must(await adminDbUntyped().from("profiles").update({ banned_at: new Date().toISOString(), ban_reason: reason }).eq("id", userId));
  await audit(admin, { action: "user.ban", targetType: "user", targetId: userId, reason, after: { profileFlag: features.ban } });
  revalidateUser(userId);
  return {
    ok: true,
    message: features.ban ? "Engellendi" : "Giriş engellendi (oturumu açık cihaz, token süresi dolana kadar oynayabilir; ban migration'ı bunu kapatır)",
  };
});

export const unbanUser = adminAction(z.object({ userId: Id, reason: Reason }), async ({ userId, reason }, admin) => {
  const { error } = await adminDb().auth.admin.updateUserById(userId, { ban_duration: "none" });
  if (error) throw error;
  if ((await getFeatures()).ban) must(await adminDbUntyped().from("profiles").update({ banned_at: null, ban_reason: null }).eq("id", userId));
  await audit(admin, { action: "user.unban", targetType: "user", targetId: userId, reason });
  revalidateUser(userId);
  return { ok: true, message: "Engel kaldırıldı" };
});

export const renameUser = adminAction(
  z.object({ userId: Id, name: z.string().trim().min(1, "Ad gerekli").max(40, "En fazla 40 karakter"), reason: Reason }),
  async ({ userId, name, reason }, admin) => {
    const before = await mustProfile(userId);
    const { error } = await adminDb().from("profiles").update({ display_name: name }).eq("id", userId);
    if (error?.code === "23505") throw new UserError(`"${name}" adı başka bir oyuncuda.`);
    if (error) throw error;
    await audit(admin, { action: "user.rename", targetType: "user", targetId: userId, reason, before: { display_name: before.display_name }, after: { display_name: name } });
    revalidateUser(userId);
    return { ok: true, message: "Ad değiştirildi" };
  },
);
