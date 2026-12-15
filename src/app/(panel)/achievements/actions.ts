"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { AchievementFields, BUILT_IN_ACHIEVEMENTS, NewAchievement } from "@/app/(panel)/achievements/schemas";
import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { addLedgerEntry } from "@/lib/ledger";
import { findPlayer } from "@/lib/players";
import { adminDb } from "@/lib/supabase/admin";

const Id = z.uuid();

function revalidateAchievements(id?: string, userId?: string) {
  revalidatePath("/achievements");
  if (id) revalidatePath(`/achievements/${id}`);
  if (userId) revalidatePath(`/users/${userId}`);
}

async function getAchievement(id: string) {
  const row = must(await adminDb().from("achievements").select("*").eq("id", id).maybeSingle());
  if (!row) throw new UserError("Başarım bulunamadı.");
  return row;
}

export const createAchievement = adminAction(NewAchievement, async (input, admin) => {
  const { data } = await adminDb().from("achievements").select("id").eq("slug", input.slug).maybeSingle();
  if (data) throw new UserError(`"${input.slug}" slug'ı zaten var.`);
  const row = must(await adminDb().from("achievements").insert(input).select("id").single())!;
  await audit(admin, { action: "achievement.create", targetType: "achievement", targetId: row.id, after: input });
  revalidateAchievements();
  return { ok: true, data: row.id, message: "Başarım eklendi" };
});

/** Title, description and coin reward; the slug stays (the game finds achievements and the app translates them by slug). */
export const updateAchievement = adminAction(AchievementFields.extend({ id: Id }), async ({ id, ...input }, admin) => {
  const before = await getAchievement(id);
  must(await adminDb().from("achievements").update(input).eq("id", id));
  await audit(admin, {
    action: before.coin_reward !== input.coin_reward ? "achievement.update_reward" : "achievement.update",
    targetType: "achievement",
    targetId: id,
    before,
    after: input,
  });
  revalidateAchievements(id);
});

/** Only achievements without a game rule; earners lose it (player_achievements cascades), their coins stay. */
export const deleteAchievement = adminAction(z.object({ id: Id, reason: z.string().trim().min(3, "Sebep gerekli").max(500) }), async ({ id, reason }, admin) => {
  const before = await getAchievement(id);
  if (before.slug in BUILT_IN_ACHIEVEMENTS) throw new UserError("Oyunun verdiği başarımlar silinemez.");
  const { count } = await adminDb().from("player_achievements").select("user_id", { count: "exact", head: true }).eq("achievement_id", id);
  must(await adminDb().from("achievements").delete().eq("id", id));
  await audit(admin, { action: "achievement.delete", targetType: "achievement", targetId: id, reason, before: { ...before, earners: count ?? 0 } });
  revalidateAchievements();
  return { ok: true, message: "Başarım silindi" };
});

/** Gives the achievement to a player like the game does: once, and its coin reward goes to the ledger (reason achievement). */
export const grantAchievement = adminAction(
  z.object({ id: Id, player: z.string().trim().min(1, "Oyuncu gerekli"), reason: z.string().trim().min(3, "Sebep gerekli").max(500), payCoins: z.boolean() }),
  async ({ id, player, reason, payCoins }, admin) => {
    const achievement = await getAchievement(id);
    const target = await findPlayer(player);
    if (!target) throw new UserError("Oyuncu bulunamadı (profil id'si ya da tam görünen ad gir).");
    const { error } = await adminDb().from("player_achievements").insert({ user_id: target.id, achievement_id: id });
    if (error?.code === "23505") throw new UserError(`${target.display_name ?? target.id} bu başarımı zaten kazanmış.`);
    if (error) throw error;
    const coins = payCoins ? achievement.coin_reward : 0;
    if (coins > 0) {
      await addLedgerEntry({ userId: target.id, amount: coins, reason: "achievement", note: `Panel: ${achievement.slug} — ${reason}`, adminId: admin.id });
    }
    await audit(admin, {
      action: "achievement.grant",
      targetType: "user",
      targetId: target.id,
      reason,
      after: { achievement: achievement.slug, coins },
    });
    revalidateAchievements(id, target.id);
    return { ok: true, message: `${target.display_name ?? "Oyuncu"} başarımı aldı${coins ? ` (+${coins} coin)` : ""}` };
  },
);

/** Takes the achievement back; coins already paid stay (adjust them from the player's page if needed). */
export const revokeAchievement = adminAction(
  z.object({ id: Id, userId: Id, reason: z.string().trim().min(3, "Sebep gerekli").max(500) }),
  async ({ id, userId, reason }, admin) => {
    const achievement = await getAchievement(id);
    const { data } = await adminDb().from("player_achievements").delete().eq("achievement_id", id).eq("user_id", userId).select("earned_at");
    if (!data?.length) throw new UserError("Oyuncu bu başarıma sahip değil.");
    await audit(admin, {
      action: "achievement.revoke",
      targetType: "user",
      targetId: userId,
      reason,
      before: { achievement: achievement.slug, earned_at: data[0]!.earned_at },
    });
    revalidateAchievements(id, userId);
    return { ok: true, message: "Başarım geri alındı (coin'ler geri alınmadı)" };
  },
);
