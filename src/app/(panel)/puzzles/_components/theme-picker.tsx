"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ThemeOption } from "@/lib/puzzles/queries";

export type ThemeLink = { theme_id: string; weight: unknown };

/** puzzle_themes editor: add themes from a searchable list, set each one's 1–10 weight. */
export function ThemePicker({ themes, value, onChange, disabled }: { themes: ThemeOption[]; value: ThemeLink[]; onChange: (v: ThemeLink[]) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const byId = new Map(themes.map((t) => [t.id, t]));
  const taken = new Set(value.map((v) => v.theme_id));
  const groups = new Map<string, ThemeOption[]>();
  for (const t of themes) if (!taken.has(t.id)) groups.set(t.category, [...(groups.get(t.category) ?? []), t]);

  return (
    <div className="flex flex-col gap-2">
      {value.length === 0 && <p className="text-sm text-muted-foreground">No themes.</p>}
      <ul className="flex flex-col gap-1">
        {value.map((link, i) => {
          const t = byId.get(link.theme_id);
          return (
            <li key={link.theme_id} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm">
                {t?.title ?? link.theme_id} <Badge variant="outline">{t?.category ?? "?"}</Badge>
              </span>
              <span className="text-xs text-muted-foreground">weight</span>
              <Input
                className="w-16"
                type="number"
                min={1}
                max={10}
                value={String(link.weight ?? "")}
                disabled={disabled}
                onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, weight: e.target.value } : v)))}
              />
              <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove theme" disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <XIcon />
              </Button>
            </li>
          );
        })}
      </ul>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button type="button" variant="outline" size="sm" className="self-start" disabled={disabled} />}>
          <PlusIcon /> Add theme
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <Command>
            <CommandInput placeholder="Search themes…" />
            <CommandList>
              <CommandEmpty>No themes found.</CommandEmpty>
              {[...groups].map(([category, list]) => (
                <CommandGroup key={category} heading={category}>
                  {list.map((t) => (
                    <CommandItem
                      key={t.id}
                      value={`${t.title} ${t.slug}`}
                      onSelect={() => {
                        onChange([...value, { theme_id: t.id, weight: Math.max(1, 10 - value.length * 2) }]);
                        setOpen(false);
                      }}
                    >
                      {t.title} <span className="ml-auto text-xs text-muted-foreground">{t.slug}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
