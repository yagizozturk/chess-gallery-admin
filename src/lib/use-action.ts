"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action";

/** Runs a server action, shows a toast and refreshes the server components. */
export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(
      action: () => Promise<ActionResult<T>>,
      options: { success?: string; onSuccess?: (data: T | undefined) => void; refresh?: boolean } = {},
    ) =>
      new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const result = await action();
            if (result.ok) {
              toast.success(result.message ?? options.success ?? "Kaydedildi");
              options.onSuccess?.(result.data);
              if (options.refresh !== false) router.refresh();
              resolve(true);
            } else {
              toast.error(result.error);
              resolve(false);
            }
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Beklenmeyen hata");
            resolve(false);
          }
        });
      }),
    [router],
  );

  return { run, pending };
}
