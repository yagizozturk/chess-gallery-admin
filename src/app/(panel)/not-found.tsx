import Link from "next/link";

import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState title="Bulunamadı" description="Aradığın kayıt yok ya da silinmiş.">
      <Button variant="outline" render={<Link href="/" />}>
        Dashboard&apos;a dön
      </Button>
    </EmptyState>
  );
}
