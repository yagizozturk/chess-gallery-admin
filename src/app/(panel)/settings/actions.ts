"use server";

import { revalidatePath } from "next/cache";

import { SettingsForm } from "@/app/(panel)/settings/schemas";
import { adminAction, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { getFeatures } from "@/lib/features";
import { adminDbUntyped } from "@/lib/supabase/admin";

/** Writes only the keys that changed; each change is one audit entry with the old and new value. */
export const saveSettings = adminAction(SettingsForm, async (input, admin) => {
  if (!(await getFeatures()).gameSettings) throw new UserError("Game settings require the game_settings migration.");
  const db = adminDbUntyped();
  const { data, error } = await db.from("game_settings").select("key, value");
  if (error) throw error;
  const current = new Map(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
  const changed = Object.entries(input).filter(([key, value]) => JSON.stringify(current.get(key)) !== JSON.stringify(value));
  if (!changed.length) return { ok: true, message: "No changes" };
  const now = new Date().toISOString();
  const { error: upsertError } = await db
    .from("game_settings")
    .upsert(changed.map(([key, value]) => ({ key, value, updated_at: now, updated_by: admin.id })), { onConflict: "key" });
  if (upsertError) throw upsertError;
  for (const [key, value] of changed) {
    await audit(admin, { action: "settings.update", targetType: "game_setting", targetId: key, before: current.get(key) ?? null, after: value });
  }
  revalidatePath("/settings");
  return { ok: true, message: `${changed.length} setting${changed.length === 1 ? "" : "s"} saved` };
});
