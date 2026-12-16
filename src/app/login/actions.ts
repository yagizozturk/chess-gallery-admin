"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { isAdminUser } from "@/lib/roles";
import { createSessionClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.email("Geçerli bir e-posta gir"),
  password: z.string().min(1, "Şifre gerekli"),
  next: z.string().optional(),
});

export type LoginState = { error?: string; next?: string };

export async function signIn(input: z.input<typeof LoginSchema>): Promise<LoginState> {
  const parsed = LoginSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Geçersiz girdi" };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { error: error.message === "Invalid login credentials" ? "E-posta ya da şifre hatalı." : error.message };

  if (!isAdminUser(data.user)) {
    await supabase.auth.signOut();
    return { error: "Bu hesap admin değil. Panele sadece admin rolündeki kullanıcılar girebilir." };
  }

  // The browser does a full page load to this path, so the proxy sees the new session cookie on the first request.
  const next = parsed.data.next;
  return { next: next && next.startsWith("/") && !next.startsWith("//") ? next : "/" };
}

export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/login");
}
