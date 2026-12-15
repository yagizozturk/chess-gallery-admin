"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Writes a filter to the URL (resetting the page) so the server component fetches again. */
export function useUrlParam(name: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(name) ?? "";
  const set = (next: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === null || next === "") params.delete(name);
    else params.set(name, next);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };
  return [value, set] as const;
}

export function UrlSearch({ name = "q", placeholder = "Ara…" }: { name?: string; placeholder?: string }) {
  const [value, set] = useUrlParam(name);
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    // The URL changed elsewhere (back button, "clear filters"): show it.
    setSeen(value);
    setText(value);
  }
  return (
    <form
      className="relative w-full max-w-xs"
      onSubmit={(e) => {
        e.preventDefault();
        set(text.trim());
      }}
    >
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="pr-8 pl-8" />
      {text && (
        <button
          type="button"
          aria-label="Temizle"
          className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onClick={() => {
            setText("");
            set(null);
          }}
        >
          <XIcon className="size-4" />
        </button>
      )}
    </form>
  );
}

const ALL = "__all__";

export function UrlSelect({
  name,
  label,
  options,
  allLabel = "Tümü",
  fallback,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  allLabel?: string;
  /** No "all" choice: this value is selected when the URL has none. */
  fallback?: string;
}) {
  const [value, set] = useUrlParam(name);
  const items = [
    ...(fallback === undefined ? [{ value: ALL, label: `${label}: ${allLabel}` }] : []),
    ...options.map((o) => ({ value: o.value, label: `${label}: ${o.label}` })),
  ];
  return (
    <Select items={items} value={value || fallback || ALL} onValueChange={(v) => set(v === ALL || v === null ? null : String(v))}>
      <SelectTrigger className="min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function UrlNumberRange({ minName, maxName, label }: { minName: string; maxName: string; label: string }) {
  const [min, setMin] = useUrlParam(minName);
  const [max, setMax] = useUrlParam(maxName);
  const [a, setA] = useState(min);
  const [b, setB] = useState(max);
  const [seen, setSeen] = useState(`${min}|${max}`);
  if (seen !== `${min}|${max}`) {
    setSeen(`${min}|${max}`);
    setA(min);
    setB(max);
  }
  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (a !== min) setMin(a);
        else if (b !== max) setMax(b);
      }}
      onBlur={() => {
        if (a !== min) setMin(a);
        else if (b !== max) setMax(b);
      }}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <Input className="w-20" inputMode="numeric" placeholder="min" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} />
      <span className="text-muted-foreground">–</span>
      <Input className="w-20" inputMode="numeric" placeholder="max" value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ""))} />
    </form>
  );
}

export function ClearFilters({ names }: { names: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = names.some((n) => searchParams.get(n));
  if (!active) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        const params = new URLSearchParams(searchParams.toString());
        for (const n of [...names, "page"]) params.delete(n);
        router.push(`${pathname}?${params.toString()}`);
      }}
    >
      <XIcon /> Filtreleri temizle
    </Button>
  );
}
