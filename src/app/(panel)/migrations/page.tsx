import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { getFeatures, PROPOSAL_FILES, type Features } from "@/lib/features";

export const metadata: Metadata = { title: "Önerilen migration'lar" };

const PURPOSE: Record<keyof Features, string> = {
  auditTable: "Audit log tablosu (şimdilik admin-audit storage bucket'ına yazılıyor).",
  coinAdjustment: "Elle coin düzeltme (admin_adjustment reason, note, created_by).",
  palette: "Section renk teması (sections.palette, get_journey'de döner).",
  ban: "Oyuncu engelleme (profiles.banned_at, oyun yazmalarını reddeden trigger'lar, leaderboard).",
  testGuess: "Tahmin test kutusu (admin_test_guess).",
  stats: "Dashboard RPC'si (admin_stats).",
  gameSettings: "Oyun ayarları tablosu ve onu okuyan oyun fonksiyonları — mobil mantığı değiştirir, ayrıca incelenmeli.",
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
        title="Önerilen migration'lar"
        description="supabase-proposals/ altındaki SQL dosyaları. chess-gallery/supabase/migrations'a taşınıp uygulanınca ilgili özellikler kendiliğinden açılır."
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
                  <Badge variant={applied ? "default" : "outline"}>{applied ? "Uygulanmış" : "Uygulanmamış"}</Badge>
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
