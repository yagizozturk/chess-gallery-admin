import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { getFeatures, PROPOSAL_FILES, type Features } from "@/lib/features";

export const metadata: Metadata = { title: "Proposed migrations" };

const PURPOSE: Record<keyof Features, string> = {
  auditTable: "Audit log table (for now, entries are written to the admin-audit storage bucket).",
  coinAdjustment: "Manual coin adjustment (admin_adjustment reason, note, created_by).",
  palette: "Section colour theme (sections.palette, returned by get_journey).",
  ban: "Player bans (profiles.banned_at, triggers that reject game writes, leaderboard).",
  testGuess: "Guess test box (admin_test_guess).",
  stats: "Dashboard RPC (admin_stats).",
  gameSettings: "Game settings table and the game functions that read it — changes mobile game logic, review separately.",
};

/** The first comment block of a migration file (its explanation). */
function headerOf(sql: string): string {
  const lines = sql.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (!line.startsWith("--")) break;
    const text = line.replace(/^--\s?/, "");
    if (/^=+$/.test(text.trim())) continue;
    out.push(text);
  }
  return out.join("\n").trim();
}

export default async function MigrationsPage() {
  await requireAdmin();
  const features = await getFeatures();
  const dir = path.join(process.cwd(), "supabase-proposals");
  const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".sql")).sort();
  const sources = await Promise.all(files.map((file) => readFile(path.join(dir, file), "utf8")));
  const byFile = new Map(Object.entries(PROPOSAL_FILES).map(([key, file]) => [file, key as keyof Features]));

  return (
    <>
      <PageHeader
        title="Proposed migrations"
        description="SQL files under supabase-proposals/. Once moved to chess-gallery/supabase/migrations and applied, the related features turn on automatically."
      />
      <div className="grid gap-4">
        {files.map((file, i) => {
          const key = byFile.get(file);
          const applied = key ? features[key] : false;
          const sql = sources[i] ?? "";
          return (
            <Card key={file}>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2 font-mono text-sm">
                  {file}
                  <Badge variant={applied ? "default" : "outline"}>{applied ? "Applied" : "Not applied"}</Badge>
                </CardTitle>
                {key && <CardDescription>{PURPOSE[key]}</CardDescription>}
              </CardHeader>
              <CardContent>
                <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">{headerOf(sql)}</pre>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
