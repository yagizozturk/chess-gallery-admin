"use client";

import { useRouter } from "next/navigation";

import { deleteSection, setSectionActive } from "@/app/(panel)/sections/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DangerZone({
  sectionId,
  active,
  playerSummary,
  canDelete,
}: {
  sectionId: string;
  active: boolean;
  playerSummary: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Tehlikeli bölge</CardTitle>
        <CardDescription>{playerSummary}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <ConfirmAction
          trigger={active ? "Pasifleştir" : "Aktifleştir"}
          destructive={active}
          triggerVariant="outline"
          title={active ? "Section pasifleştirilsin mi?" : "Section aktifleştirilsin mi?"}
          description={
            active
              ? "Haritadan kalkar. Oyuncuların ilerlemesi silinmez; sonraki section'ların kilidi bu section yokmuş gibi hesaplanır."
              : "Haritada görünür. Görsel kesilmiş ve en az bir kabul edilen cevap olmalı."
          }
          confirmLabel={active ? "Pasifleştir" : "Aktifleştir"}
          action={() => setSectionActive({ id: sectionId, active: !active })}
        />
        <ConfirmAction
          trigger="Section'ı sil"
          disabled={!canDelete}
          requireReason
          title="Section kalıcı olarak silinsin mi?"
          description="Tablo, başlıklar, kabul edilen cevaplar, chapter'lar, süsler, kapı ve Storage'daki dosyalar silinir. Geri alınamaz."
          confirmLabel="Sil"
          action={(reason) => deleteSection({ id: sectionId, reason })}
          onDone={() => router.push("/sections")}
        />
        {!canDelete && <p className="w-full text-sm text-muted-foreground">Oyuncu verisi olduğu için silinemez; pasifleştirebilirsin.</p>}
      </CardContent>
    </Card>
  );
}
