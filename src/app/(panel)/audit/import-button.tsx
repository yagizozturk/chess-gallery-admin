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
      <AlertTitle>{count} old audit {count === 1 ? "entry" : "entries"} in Storage</AlertTitle>
      <AlertDescription>They were written to the admin-audit bucket before the table existed. Import them into the table to see them here (the files are not deleted).</AlertDescription>
      <AlertAction>
        <Button size="sm" disabled={pending} onClick={() => run(() => importAuditFromStorage({}))}>
          {pending && <Spinner />} Import into table
        </Button>
      </AlertAction>
    </Alert>
  );
}
