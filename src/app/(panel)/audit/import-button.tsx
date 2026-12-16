"use client";

import { DatabaseIcon } from "lucide-react";

import { importAuditFromStorage } from "@/app/(panel)/audit/actions";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/lib/use-action";

export function ImportStorageAudit({ pending: count }: { pending: number }) {
  const { run, pending } = useAction();
  return (
    <Alert>
      <DatabaseIcon />
      <AlertTitle>Storage&apos;da {count} eski audit kaydı var</AlertTitle>
      <AlertDescription>Tablo yokken admin-audit bucket&apos;ına yazılmışlar. Tabloya aktarınca burada görünürler (dosyalar silinmez).</AlertDescription>
      <AlertAction>
        <Button size="sm" disabled={pending} onClick={() => run(() => importAuditFromStorage({}))}>
          {pending && <Spinner />} Tabloya aktar
        </Button>
      </AlertAction>
    </Alert>
  );
}
