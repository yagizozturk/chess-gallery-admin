import "server-only";

import { z } from "zod";

import { currentAdmin, type AdminIdentity } from "@/lib/auth";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

/** A failure the admin should read as is (not a bug). */
export class UserError extends Error {}

/**
 * Wraps a server action: checks the admin on the server, validates the input with zod, turns errors into
 * { ok: false, error } for a toast.
 */
export function adminAction<S extends z.ZodType, T = undefined>(
  schema: S,
  handler: (input: z.infer<S>, admin: AdminIdentity) => Promise<ActionResult<T> | void>,
) {
  return async (raw: z.input<S>): Promise<ActionResult<T>> => {
    const admin = await currentAdmin();
    if (!admin) return { ok: false, error: "Oturum yok ya da admin değilsin. Yeniden giriş yap." };
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return { ok: false, error: issue ? `${issue.path.join(".") || "Girdi"}: ${issue.message}` : "Geçersiz girdi" };
    }
    try {
      return (await handler(parsed.data, admin)) ?? { ok: true };
    } catch (error) {
      if (error instanceof UserError) return { ok: false, error: error.message };
      console.error("[action]", error);
      return { ok: false, error: describeError(error) };
    }
  };
}

/** Readable text for Supabase / Postgres errors. */
export function describeError(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { message?: string; details?: string; hint?: string; code?: string };
    if (e.code === "23503") return `Bu kayda bağlı başka veriler var, silinemez/değiştirilemez. (${e.details ?? e.message})`;
    if (e.code === "23505") return `Aynı değere sahip bir kayıt zaten var. (${e.details ?? e.message})`;
    if (e.code === "23514") return `Kural ihlali: ${e.message}`;
    if (e.message) return [e.message, e.details, e.hint].filter(Boolean).join(" — ");
  }
  return error instanceof Error ? error.message : String(error);
}

/** Throws the Supabase error (if any) and returns the data. */
export function must<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data;
}
