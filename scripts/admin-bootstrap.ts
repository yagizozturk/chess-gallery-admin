/**
 * Creates an admin account, or makes an existing account admin.
 *
 *   npm run admin:bootstrap -- --email admin@example.com --password '…'
 *   npm run admin:bootstrap -- --email someone@example.com            (existing user → admin)
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local (or the environment).
 * Admin = app_metadata.role "admin" (only the service role can set app_metadata).
 */
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";

import { createClient } from "@supabase/supabase-js";

const { values: args } = parseArgs({
  options: { email: { type: "string" }, password: { type: "string" } },
  strict: true,
});

async function main(): Promise<void> {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (.env.local)");
  const email = args.email?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) throw new Error("--email <address> is required");

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  let existing: { id: string; app_metadata: Record<string, unknown> } | undefined;
  for (let page = 1; !existing; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    existing = data.users.find((u) => u.email?.toLowerCase() === email);
    if (data.users.length < 1000) break;
  }

  if (existing) {
    const { error } = await db.auth.admin.updateUserById(existing.id, {
      app_metadata: { ...existing.app_metadata, role: "admin" },
      ...(args.password ? { password: args.password } : {}),
    });
    if (error) throw error;
    console.log(`${email} is now an admin (${existing.id}).`);
    return;
  }

  if (!args.password || args.password.length < 8) throw new Error("--password (8+ characters) is required for a new account");
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: args.password,
    email_confirm: true,
    app_metadata: { role: "admin" },
  });
  if (error) throw error;
  console.log(`Created admin ${email} (${data.user.id}).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
