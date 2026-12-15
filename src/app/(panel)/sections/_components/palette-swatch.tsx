import { SECTION_PALETTES, type PaletteName } from "@/types/proposals";

const NAMES: Record<PaletteName, string> = { violet: "Mor", teal: "Turkuaz", coral: "Mercan", azure: "Mavi", rose: "Pembe", lime: "Yeşil" };

export function paletteLabel(name: PaletteName): string {
  return NAMES[name];
}

export function PaletteSwatch({ name, pinned }: { name: PaletteName | null; pinned?: boolean }) {
  if (!name) return <span className="text-xs text-muted-foreground">Pasif</span>;
  const p = SECTION_PALETTES.find((x) => x.name === name)!;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className="inline-flex overflow-hidden rounded-sm border">
        <span className="size-3.5" style={{ background: p.accent }} />
        <span className="size-3.5" style={{ background: p.accentDark }} />
      </span>
      {NAMES[name]}
      {pinned === false && <span className="text-muted-foreground">(sıradan)</span>}
    </span>
  );
}
