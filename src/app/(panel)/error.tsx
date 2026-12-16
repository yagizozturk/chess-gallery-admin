"use client";

import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState message={error.message || "Could not load the page."}>
      <Button variant="outline" onClick={() => reset()}>
        Try again
      </Button>
    </ErrorState>
  );
}
