"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { reorderSections, setSectionActive } from "@/app/(panel)/sections/actions";
import { PaletteSwatch } from "@/app/(panel)/sections/_components/palette-swatch";
import { EmptyState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SectionListItem } from "@/lib/sections/queries";
import { useAction } from "@/lib/use-action";

function Row({ s, onToggle, busy }: { s: SectionListItem; onToggle: (active: boolean) => void; busy: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  return (
    <TableRow
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "relative z-10 bg-muted shadow" : undefined}
    >
      <TableCell className="w-10">
        <button type="button" className="cursor-grab touch-none text-muted-foreground" aria-label="Drag" {...attributes} {...listeners}>
          <GripVerticalIcon className="size-4" />
        </button>
      </TableCell>
      <TableCell className="tabular-nums">{s.order_index}</TableCell>
      <TableCell>
        <Link href={`/sections/${s.id}`} className="font-medium hover:underline">
          {s.title}
        </Link>
        <div className="text-xs text-muted-foreground">
          {s.artist}
          {s.name && <> · {s.name}</>}
        </div>
      </TableCell>
      <TableCell className="tabular-nums">
        {s.grid_rows}×{s.grid_cols}
        <div className="text-xs text-muted-foreground">{s.grid_rows * s.grid_cols} steps</div>
      </TableCell>
      <TableCell>
        {s.tile_version > 0 ? <Badge variant="secondary">v{s.tile_version}</Badge> : <Badge variant="destructive">No image</Badge>}
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {s.titles.length ? s.titles.map((l) => <Badge key={l} variant="outline">{l}</Badge>) : <span className="text-muted-foreground">—</span>}
        </div>
      </TableCell>
      <TableCell className="tabular-nums">{s.answers}</TableCell>
      <TableCell>
        <PaletteSwatch name={s.effectivePalette} pinned={s.palette !== null} />
      </TableCell>
      <TableCell className="tabular-nums">{s.players}</TableCell>
      <TableCell>
        <Switch checked={s.is_active} disabled={busy} onCheckedChange={(v) => onToggle(Boolean(v))} aria-label="Active" />
      </TableCell>
    </TableRow>
  );
}

export function SortableSections({ sections }: { sections: SectionListItem[] }) {
  const [items, setItems] = useState(sections);
  const [seen, setSeen] = useState(sections);
  if (seen !== sections) {
    setSeen(sections);
    setItems(sections);
  }
  const { run, pending } = useAction();
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const dirty = items.some((s, i) => s.id !== sections[i]?.id);

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((s) => s.id === e.active.id);
    const to = items.findIndex((s) => s.id === e.over!.id);
    setItems(arrayMove(items, from, to).map((s, i) => ({ ...s, order_index: i + 1 })));
  };

  if (!items.length) return <EmptyState title="No sections yet" description="Add a new section from the top right." />;

  return (
    <div className="flex flex-col gap-3">
      {dirty && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-3 text-sm">
          <span>Order changed. Saving also changes the unlock order and colours of active sections.</span>
          <Button size="sm" disabled={pending} onClick={() => run(() => reorderSections({ ids: items.map((s) => s.id) }))}>
            Save order
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setItems(sections)}>
            Undo
          </Button>
        </div>
      )}
      <div className="overflow-hidden rounded-lg border">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead />
                <TableHead>Order</TableHead>
                <TableHead>Painting</TableHead>
                <TableHead>Grid</TableHead>
                <TableHead>Tiles</TableHead>
                <TableHead>Title languages</TableHead>
                <TableHead>Answers</TableHead>
                <TableHead>Colour</TableHead>
                <TableHead>Players</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext items={items.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                {items.map((s) => (
                  <Row
                    key={s.id}
                    s={s}
                    busy={pending || dirty}
                    onToggle={(active) => run(() => setSectionActive({ id: s.id, active }))}
                  />
                ))}
              </SortableContext>
            </TableBody>
          </Table>
        </DndContext>
      </div>
    </div>
  );
}
