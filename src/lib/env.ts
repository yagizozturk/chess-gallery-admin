/** Public Supabase settings (safe in the browser). */
export function publicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalı (.env.local, bkz. .env.example)");
  }
  return { url, anonKey };
}

/** Local stack (127.0.0.1 / localhost): some steps differ, e.g. URL signing is configured by the seed. */
export function isLocalSupabase(url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""): boolean {
  return /^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0|host\.docker\.internal)(:\d+)?/i.test(url);
}
