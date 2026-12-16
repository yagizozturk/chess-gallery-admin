import { DatabaseZapIcon } from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PROPOSAL_FILES, type Features } from "@/lib/feature-files";

/** Shown where a feature waits for a migration from supabase-proposals/. */
export function FeatureNotice({ feature, children }: { feature: keyof Features; children?: React.ReactNode }) {
  return (
    <Alert>
      <DatabaseZapIcon />
      <AlertTitle>Migration pending</AlertTitle>
      <AlertDescription>
        <p>
          This feature turns on once <code className="font-mono text-xs">supabase-proposals/{PROPOSAL_FILES[feature]}</code> is
          applied. {children}
        </p>
        <Link href="/migrations" className="underline underline-offset-4">
          Proposed migrations
        </Link>
      </AlertDescription>
    </Alert>
  );
}
