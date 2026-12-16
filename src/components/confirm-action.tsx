"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action";
import { useAction } from "@/lib/use-action";

/**
 * A button that asks before running a destructive or important action. With requireReason the admin must
 * write why (stored in the audit log).
 */
export function ConfirmAction<T = undefined>({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = true,
  requireReason = false,
  action,
  success,
  onDone,
  triggerVariant,
  triggerSize,
  disabled,
}: {
  trigger: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  requireReason?: boolean;
  action: (reason: string) => Promise<ActionResult<T>>;
  success?: string;
  onDone?: (data: T | undefined) => void;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  triggerSize?: React.ComponentProps<typeof Button>["size"];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { run, pending } = useAction();
  const reasonMissing = requireReason && reason.trim().length < 3;

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant ?? (destructive ? "destructive" : "outline")}
        size={triggerSize}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {trigger}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description && <AlertDialogDescription render={<div />}>{description}</AlertDialogDescription>}
          </AlertDialogHeader>
          {requireReason && (
            <Field>
              <FieldLabel htmlFor="confirm-reason">Reason (required, written to the audit log)</FieldLabel>
              <Textarea id="confirm-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
            </Field>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button
              variant={destructive ? "destructive" : "default"}
              disabled={pending || reasonMissing}
              onClick={async () => {
                const ok = await run(() => action(reason.trim()), {
                  success,
                  onSuccess: (data) => onDone?.(data),
                });
                if (ok) {
                  setOpen(false);
                  setReason("");
                }
              }}
            >
              {pending && <Spinner />}
              {confirmLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
