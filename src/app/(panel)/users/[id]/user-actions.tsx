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
  const sectionItems = [{ value: "all", label: "Whole map" }, ...p.sections.map((s) => ({ value: s.id, label: `${s.label} (${s.completed} ${s.completed === 1 ? "chapter" : "chapters"})` }))];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CoinsIcon className="size-4" /> Adjust coins
          </CardTitle>
          <CardDescription>
            Writes an &apos;admin_adjustment&apos; row to the ledger; it counts on both leaderboards. Current balance: {p.balance}. The balance cannot go below 0.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {!p.coinFeature && <FeatureNotice feature="coinAdjustment" />}
          <Field>
            <FieldLabel htmlFor="amount">Amount (+ adds, − deducts)</FieldLabel>
            <Input id="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d-]/g, ""))} disabled={!p.coinFeature} placeholder="e.g. 50 or -20" />
            {amount && !amountValid && <FieldDescription className="text-destructive">A non-zero whole number; the balance must not go below 0.</FieldDescription>}
          </Field>
          <ConfirmAction
            trigger="Apply"
            triggerVariant="default"
            disabled={!p.coinFeature || !amountValid}
            destructive={n < 0}
            title={`Apply ${n > 0 ? "+" : ""}${n} coins?`}
            description={`Balance ${p.balance} → ${p.balance + (Number.isFinite(n) ? n : 0)}. The reason is written to the ledger note and the audit log.`}
            requireReason
            action={(reason) => adjustCoins({ userId: p.userId, amount: n, reason })}
            onDone={() => setAmount("")}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcwIcon className="size-4" /> Reset progress
          </CardTitle>
          <CardDescription>
            Deletes revealed tiles, section state (tile order, guesses left) and open attempts. Coins, rating, streak, achievements and history (attempts,
            guesses) are kept. The full collection bonus is not paid twice.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Field>
            <FieldLabel>Scope</FieldLabel>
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
            trigger="Reset"
            triggerVariant="destructive"
            title="Reset progress?"
            description={section === "all" ? "The player goes back to the start of the map." : "The player starts this section over."}
            confirmLabel="Reset"
            requireReason
            action={(reason) => resetProgress({ userId: p.userId, sectionId: section === "all" ? null : section, reason })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPenIcon className="size-4" /> Display name
          </CardTitle>
          <CardDescription>Name shown on the leaderboard. Unique (case-insensitive), at most 40 characters.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <ConfirmAction
            trigger="Change name"
            triggerVariant="outline"
            destructive={false}
            disabled={!name.trim() || name.trim() === p.displayName}
            title={`Rename to "${name.trim()}"?`}
            requireReason
            action={(reason) => renameUser({ userId: p.userId, name, reason })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldIcon className="size-4" /> Permissions and ban
          </CardTitle>
          <CardDescription>
            Admin = auth app_metadata.role &apos;admin&apos;. Ban = Supabase Auth ban{p.banFeature ? " + profiles.banned_at (RPCs refuse, hidden from leaderboards)" : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {!p.banFeature && <FeatureNotice feature="ban" />}
          <div className="flex flex-wrap gap-2">
            {p.isAdmin ? (
              <ConfirmAction
                trigger="Revoke admin"
                triggerVariant="outline"
                disabled={p.isSelf}
                title="Revoke admin?"
                description="This account will no longer be able to sign in to the panel."
                requireReason
                action={(reason) => setAdmin({ userId: p.userId, admin: false, reason })}
              />
            ) : (
              <ConfirmAction
                trigger="Make admin"
                triggerVariant="outline"
                disabled={p.isAnonymous || p.banned}
                title="Make admin?"
                description="This account will be able to sign in to the panel and do anything. It will also be hidden from stats and lists."
                requireReason
                action={(reason) => setAdmin({ userId: p.userId, admin: true, reason })}
              />
            )}
            {p.banned ? (
              <ConfirmAction
                trigger="Unban"
                triggerVariant="outline"
                destructive={false}
                title="Unban player?"
                requireReason
                action={(reason) => unbanUser({ userId: p.userId, reason })}
              />
            ) : (
              <ConfirmAction
                trigger={
                  <>
                    <BanIcon /> Ban
                  </>
                }
                triggerVariant="destructive"
                disabled={p.isSelf || p.isAdmin}
                title="Ban player?"
                description="New sign-ins and session refreshes are blocked. No data is deleted."
                confirmLabel="Ban"
                requireReason
                action={(reason) => banUser({ userId: p.userId, reason })}
              />
            )}
          </div>
          {p.isAnonymous && !p.isAdmin && <p className="text-xs text-muted-foreground">An anonymous account has no email, so it cannot be made admin.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
