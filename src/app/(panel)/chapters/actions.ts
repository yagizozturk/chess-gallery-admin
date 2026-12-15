"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adminAction, must, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { PUZZLE_TYPES } from "@/lib/labels";
import { hasPlayerData, sectionPlayerData } from "@/lib/sections/queries";
import { adminDb } from "@/lib/supabase/admin";

const Id = z.uuid();

export const saveChapters = adminAction(
  z.object({
    sectionId: Id,
    /** Every chapter of the section, in the new order. */
    chapters: z.array(z.object({ id: Id, type: z.enum(PUZZLE_TYPES as [string, ...string[]]) })).min(1),
  }),
  async ({ sectionId, chapters }, admin) => {
    const db = adminDb();
    const { data: current, error } = await db.from("chapters").select("id, order_index, type, is_final").eq("section_id", sectionId).order("order_index");
    if (error) throw error;
    const rows = current ?? [];
    if (rows.length !== chapters.length || chapters.some((c) => !rows.find((r) => r.id === c.id))) {
      throw new UserError("Chapter listesi güncel değil; sayfayı yenile.");
    }
    const orderChanged = chapters.some((c, i) => rows[i]!.id !== c.id);
    if (orderChanged && hasPlayerData(await sectionPlayerData(sectionId))) {
      throw new UserError("Bu section'da oyuncu verisi var; adımların sırası değiştirilemez (oyuncuların açtığı kareler kayar). Tipler değiştirilebilir.");
    }

    const n = chapters.length;
    const payload = chapters.map((c, i) => ({
      id: c.id,
      section_id: sectionId,
      order_index: i + 1,
      type: c.type as (typeof PUZZLE_TYPES)[number],
      is_final: i === n - 1,
    }));
    // One statement. The order key is deferrable; the one-final index is not, so the new final row goes last
    // (every earlier row has is_final false by the time it is written).
    const ordered = [...payload.slice(0, -1), payload[n - 1]!];
    must(await db.from("chapters").upsert(ordered, { onConflict: "id" }));

    await audit(admin, {
      action: "chapter.save",
      targetType: "section",
      targetId: sectionId,
      before: rows.map((r) => ({ id: r.id, order: r.order_index, type: r.type })),
      after: payload.map((r) => ({ id: r.id, order: r.order_index, type: r.type })),
    });
    revalidatePath("/chapters");
    revalidatePath(`/sections/${sectionId}`);
    return { ok: true, message: orderChanged ? "Sıra ve tipler kaydedildi." : "Tipler kaydedildi." };
  },
);
