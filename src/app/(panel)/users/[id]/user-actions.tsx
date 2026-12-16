"use client";

import { BanIcon, CoinsIcon, RotateCcwIcon, ShieldIcon, UserPenIcon } from "lucide-react";
import { useState } from "react";

import { adjustCoins, banUser, renameUser, resetProgress, setAdmin, unbanUser } from "@/app/(panel)/users/actions";
import { ConfirmAction } from "@/components/confirm-action";
import { FeatureNotice } from "@/components/feature-notice";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Props = {
  userId: string;
  displayName: string | null;
  balance: number;
  isAdmin: boolean;
  isAnonymous: boolean;
  banned: boolean;
  isSelf: boolean;
  sections: { id: string; label: string; completed: number }[];
  coinFeature: boolean;
  banFeature: boolean;
};

export function UserActions(p: Props) {
  const [amount, setAmount] = useState("");
  const [name, setName] = useState(p.displayName ?? "");
  const [section, setSection] = useState("all");
  const n = Number(amount);
  const amountValid = amount.trim() !== "" && Number.isInteger(n) && n !== 0 && p.balance + n >= 0;
  const sectionItems = [{ value: "all", label: "Tüm harita" }, ...p.sections.map((s) => ({ value: s.id, label: `${s.label} (${s.completed} adım)` }))];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CoinsIcon className="size-4" /> Coin düzeltmesi
          </CardTitle>
          <CardDescription>
            Ledger&apos;a &apos;admin_adjustment&apos; satırı yazılır; iki sıralamada da sayılır. Şu anki bakiye: {p.balance}. Bakiye eksiye düşemez.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {!p.coinFeature && <FeatureNotice feature="coinAdjustment" />}
          <Field>
            <FieldLabel htmlFor="amount">Miktar (+ ekler, − düşer)</FieldLabel>
            <Input id="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d-]/g, ""))} disabled={!p.coinFeature} placeholder="ör. 50 ya da -20" />
            {amount && !amountValid && <FieldDescription className="text-destructive">Sıfır olmayan tam sayı; bakiye eksiye düşmemeli.</FieldDescription>}
          </Field>
          <ConfirmAction
            trigger="Uygula"
            triggerVariant="default"
            disabled={!p.coinFeature || !amountValid}
            destructive={n < 0}
            title={`${n > 0 ? "+" : ""}${n} coin uygulansın mı?`}
            description={`Bakiye ${p.balance} → ${p.balance + (Number.isFinite(n) ? n : 0)}. Sebep ledger notuna ve audit log'a yazılır.`}
            requireReason
            action={(reason) => adjustCoins({ userId: p.userId, amount: n, reason })}
            onDone={() => setAmount("")}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcwIcon className="size-4" /> İlerlemeyi sıfırla
          </CardTitle>
          <CardDescription>
            Açılan kareler, section durumu (kare sırası, tahmin hakkı) ve açık denemeler silinir. Coin, rating, seri, başarımlar ve geçmiş (denemeler,
            tahminler) kalır. Tam koleksiyon bonusu ikinci kez ödenmez.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Field>
            <FieldLabel>Kapsam</FieldLabel>
            <Select items={sectionItems} value={section} onValueChange={(v) => setSection(String(v ?? "all"))}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sectionItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <ConfirmAction
            trigger="Sıfırla"
            triggerVariant="destructive"
            title="İlerleme sıfırlansın mı?"
            description={section === "all" ? "Oyuncu haritanın başına döner." : "Oyuncu bu section'a baştan başlar."}
            confirmLabel="Sıfırla"
            requireReason
            action={(reason) => resetProgress({ userId: p.userId, sectionId: section === "all" ? null : section, reason })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPenIcon className="size-4" /> Görünen ad
          </CardTitle>
          <CardDescription>Sıralamada görünen ad. Büyük/küçük harf duyarsız benzersiz, en fazla 40 karakter.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <ConfirmAction
            trigger="Adı değiştir"
            triggerVariant="outline"
            destructive={false}
            disabled={!name.trim() || name.trim() === p.displayName}
            title={`Ad "${name.trim()}" olsun mu?`}
            requireReason
            action={(reason) => renameUser({ userId: p.userId, name, reason })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldIcon className="size-4" /> Yetki ve engelleme
          </CardTitle>
          <CardDescription>
            Admin = auth app_metadata.role &apos;admin&apos;. Engelleme Supabase Auth ban&apos;ı{p.banFeature ? " + profiles.banned_at (RPC'ler reddeder, sıralamada görünmez)" : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {!p.banFeature && <FeatureNotice feature="ban" />}
          <div className="flex flex-wrap gap-2">
            {p.isAdmin ? (
              <ConfirmAction
                trigger="Admin yetkisini kaldır"
                triggerVariant="outline"
                disabled={p.isSelf}
                title="Admin yetkisi kaldırılsın mı?"
                description="Bu hesap panele giremez."
                requireReason
                action={(reason) => setAdmin({ userId: p.userId, admin: false, reason })}
              />
            ) : (
              <ConfirmAction
                trigger="Admin yap"
                triggerVariant="outline"
                disabled={p.isAnonymous || p.banned}
                title="Admin yapılsın mı?"
                description="Bu hesap panele girip her işlemi yapabilir. Ayrıca istatistik ve listelerde gizlenir."
                requireReason
                action={(reason) => setAdmin({ userId: p.userId, admin: true, reason })}
              />
            )}
            {p.banned ? (
              <ConfirmAction
                trigger="Engeli kaldır"
                triggerVariant="outline"
                destructive={false}
                title="Engel kaldırılsın mı?"
                requireReason
                action={(reason) => unbanUser({ userId: p.userId, reason })}
              />
            ) : (
              <ConfirmAction
                trigger={
                  <>
                    <BanIcon /> Engelle
                  </>
                }
                triggerVariant="destructive"
                disabled={p.isSelf || p.isAdmin}
                title="Oyuncu engellensin mi?"
                description="Yeni giriş ve oturum yenileme kapanır. Veriler silinmez."
                confirmLabel="Engelle"
                requireReason
                action={(reason) => banUser({ userId: p.userId, reason })}
              />
            )}
          </div>
          {p.isAnonymous && !p.isAdmin && <p className="text-xs text-muted-foreground">Anonim hesabın e-postası olmadığı için admin yapılamaz.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
