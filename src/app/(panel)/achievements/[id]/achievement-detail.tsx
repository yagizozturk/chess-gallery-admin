"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { PencilIcon, Trash2Icon, UndoIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AchievementDialog, type AchievementRow } from "@/app/(panel)/achievements/achievement-dialog";
import { deleteAchievement, grantAchievement, revokeAchievement } from "@/app/(panel)/achievements/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { fmtDateTime } from "@/lib/format";
import { useAction } from "@/lib/use-action";

export type Earner = { user_id: string; display_name: string | null; earned_at: string };

export function AchievementHeaderActions({ achievement, builtIn }: { achievement: AchievementRow; builtIn: boolean }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <PencilIcon /> Düzenle
      </Button>
      {!builtIn && (
        <ConfirmAction
          trigger={
            <>
              <Trash2Icon /> Sil
            </>
          }
          triggerVariant="destructive"
          title="Başarım silinsin mi?"
          description="Kazananlardan da kalkar. Ödenmiş coin'ler ledger'da kalır."
          confirmLabel="Sil"
          requireReason
          action={(reason) => deleteAchievement({ id: achievement.id, reason })}
          onDone={() => router.push("/achievements")}
        />
      )}
      {editing && <AchievementDialog achievement={achievement} onClose={() => setEditing(false)} />}
    </>
  );
}

export function GrantCard({ id, coinReward }: { id: string; coinReward: number }) {
  const [player, setPlayer] = useState("");
  const [reason, setReason] = useState("");
  const [payCoins, setPayCoins] = useState(true);
  const { run, pending } = useAction();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Elle ver</CardTitle>
        <CardDescription>Audit log&apos;a yazılır. Oyuncu bu başarımı zaten kazanmışsa verilmez.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => grantAchievement({ id, player, reason, payCoins }), {
              onSuccess: () => {
                setPlayer("");
                setReason("");
              },
            });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="player">Oyuncu</FieldLabel>
              <Input id="player" value={player} onChange={(e) => setPlayer(e.target.value)} placeholder="Görünen ad ya da kullanıcı id'si" />
            </Field>
            <Field>
              <FieldLabel htmlFor="reason">Sebep</FieldLabel>
              <Textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="pay" checked={payCoins} onCheckedChange={(v) => setPayCoins(v === true)} disabled={coinReward === 0} />
              <div>
                <FieldLabel htmlFor="pay">Coin ödülünü de öde ({coinReward})</FieldLabel>
                <FieldDescription>Ledger&apos;a &apos;achievement&apos; sebebiyle yazılır.</FieldDescription>
              </div>
            </Field>
          </FieldGroup>
          <Button type="submit" className="self-end" disabled={pending || !player.trim() || reason.trim().length < 3}>
            {pending && <Spinner />} Ver
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function EarnersTable({ id, earners }: { id: string; earners: Earner[] }) {
  const columns: ColumnDef<Earner>[] = [
    {
      accessorKey: "display_name",
      header: "Oyuncu",
      cell: ({ row }) => (
        <Link className="hover:underline" href={`/users/${row.original.user_id}`}>
          {row.original.display_name ?? <span className="font-mono text-xs">{row.original.user_id}</span>}
        </Link>
      ),
    },
    { accessorKey: "earned_at", header: "Kazanma", cell: ({ row }) => fmtDateTime(row.original.earned_at) },
    {
      id: "actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ConfirmAction
            trigger={
              <>
                <UndoIcon /> Geri al
              </>
            }
            triggerVariant="ghost"
            triggerSize="sm"
            title="Başarım geri alınsın mı?"
            description="Ödenmiş coin geri alınmaz; gerekirse oyuncunun sayfasından coin düzeltmesi yap."
            confirmLabel="Geri al"
            requireReason
            action={(reason) => revokeAchievement({ id, userId: row.original.user_id, reason })}
          />
        </div>
      ),
    },
  ];
  return (
    <DataTable columns={columns} data={earners} searchPlaceholder="Oyuncu ara…" emptyText="Henüz kimse kazanmadı." initialSorting={[{ id: "earned_at", desc: true }]} />
  );
}
