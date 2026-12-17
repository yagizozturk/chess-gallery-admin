"use client";

import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // In production React hides server errors' messages (error #441); the digest matches the line in the server logs.
  const message = error.digest
    ? `The server could not render this page. Find error ID ${error.digest} in the server logs for the cause.`
    : error.message || "Could not load the page.";
  return (
    <ErrorState message={message}>
      <Button variant="outline" onClick={() => reset()}>
        Try again
      </Button>
    </ErrorState>
  );
}
