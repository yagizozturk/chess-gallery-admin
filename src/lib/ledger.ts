import "server-only";

import { getFeatures } from "@/lib/features";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

type Reason = Database["public"]["Enums"]["currency_reason"] | "admin_adjustment";

/**
 * Writes one currency_ledger row from the panel. With the coin-adjustment migration applied the row also gets
 * the admin's note and id (note, created_by); without it only the base columns are written.
 */
export async function addLedgerEntry({ userId, amount, reason, note, adminId }: { userId: string; amount: number; reason: Reason; note?: string | null; adminId: string }) {
  if ((await getFeatures()).coinAdjustment) {
    const { error } = await adminDbUntyped().from("currency_ledger").insert({ user_id: userId, amount, reason, note: note ?? null, created_by: adminId });
    if (error) throw error;
    return;
  }
  if (reason === "admin_adjustment") throw new Error("admin_adjustment needs the coin adjustment migration");
  const { error } = await adminDb().from("currency_ledger").insert({ user_id: userId, amount, reason });
  if (error) throw error;
}

/** Sum of the player's ledger (the balance the app shows). */
export async function balanceOf(userId: string): Promise<number> {
  let total = 0;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await adminDb().from("currency_ledger").select("amount").eq("user_id", userId).order("id").range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) total += r.amount;
    if (!data || data.length < 1000) return total;
  }
}
