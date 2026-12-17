import Link from "next/link";

import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState title="Not found" description="The record you are looking for does not exist or was deleted.">
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        Back to dashboard
      </Button>
    </EmptyState>
  );
}
