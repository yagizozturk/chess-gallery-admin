"use client";

import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState message={error.message || "Sayfa yüklenemedi."}>
      <Button variant="outline" onClick={() => reset()}>
        Tekrar dene
      </Button>
    </ErrorState>
  );
}
