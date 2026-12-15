"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FlagIcon, GripVerticalIcon } from "lucide-react";
import { useState } from "react";

import { saveChapters } from "@/app/(panel)/chapters/actions";
import type { ChapterStats } from "@/app/(panel)/chapters/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtNumber } from "@/lib/format";
import { PUZZLE_TYPE_LABELS, PUZZLE_TYPES } from "@/lib/labels";
import { useAction } from "@/lib/use-action";

type Item = ChapterStats;
const TYPE_ITEMS = PUZZLE_TYPES.map((t) => ({ value: t, label: PUZZLE_TYPE_LABELS[t] }));

function Row({ c, index, last, canDrag, onType }: { c: Item; index: number; last: boolean; canDrag: boolean; onType: (t: Item["type"]) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id, disabled: !canDrag });
  const rate = c.attempts ? Math.round((c.completed / c.attempts) * 100) : null;
  return (
    <TableRow ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={isDragging ? "relative z-10 bg-muted" : undefined}>
      <TableCell className="w-8">
        {canDrag && (
          <button type="button" className="cursor-grab touch-none text-muted-foreground" aria-label="Sürükle" {...attributes} {...listeners}>
            <GripVerticalIcon className="size-4" />
          </button>
        )}
      </TableCell>
      <TableCell className="tabular-nums">
        {index + 1}
        {last && (
          <Badge variant="secondary" className="ml-2">
            <FlagIcon /> Final
          </Badge>
        )}
      </TableCell>
      <TableCell className="w-44">
        <Select items={TYPE_ITEMS} value={c.type} onValueChange={(v) => v && onType(v as Item["type"])}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_ITEMS.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="text-right tabular-nums">{fmtNumber(c.assigned)}</TableCell>
      <TableCell className="text-right tabular-nums">{fmtNumber(c.attempts)}</TableCell>
      <TableCell className="text-right tabular-nums">
        {fmtNumber(c.completed)} {rate !== null && <span className="text-muted-foreground">(%{rate})</span>}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {c.minRating !== null ? `${c.minRating}–${c.maxRating}` : "—"}
      </TableCell>
      <TableCell className="text-right tabular-nums">{fmtNumber(c.avgRating)}</TableCell>
      <TableCell className="text-right tabular-nums">{fmtNumber(c.avgPlayerRating)}</TableCell>
    </TableRow>
  );
}

export function ChapterEditor({ sectionId, chapters, canReorder }: { sectionId: string; chapters: Item[]; canReorder: boolean }) {
  const [items, setItems] = useState(chapters);
  const [seen, setSeen] = useState(chapters);
  if (seen !== chapters) {
    setSeen(chapters);
    setItems(chapters);
  }
  const { run, pending } = useAction();
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const dirty = items.some((c, i) => c.id !== chapters[i]?.id || c.type !== chapters[i]?.type);

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setItems(arrayMove(items, items.findIndex((c) => c.id === e.active.id), items.findIndex((c) => c.id === e.over!.id)));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!dirty || pending} onClick={() => run(() => saveChapters({ sectionId, chapters: items.map((c) => ({ id: c.id, type: c.type })) }))}>
          Kaydet
        </Button>
        <Button variant="ghost" disabled={!dirty || pending} onClick={() => setItems(chapters)}>
          Geri al
        </Button>
        <span className="text-sm text-muted-foreground">
          {canReorder
            ? "Adımları sürükleyerek sırala. Son adım her zaman final olur."
            : "Oyuncu verisi olduğu için sıra kilitli; sadece tipler (haritadaki ikon) değiştirilebilir."}
        </span>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead />
                <TableHead>Adım</TableHead>
                <TableHead>Tip (ikon)</TableHead>
                <TableHead className="text-right">Oynanan puzzle</TableHead>
                <TableHead className="text-right">Biten deneme</TableHead>
                <TableHead className="text-right">Çözülen</TableHead>
                <TableHead className="text-right">Puzzle rating aralığı</TableHead>
                <TableHead className="text-right">Ort. puzzle rating</TableHead>
                <TableHead className="text-right">Ort. oyuncu rating</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                {items.map((c, i) => (
                  <Row
                    key={c.id}
                    c={c}
                    index={i}
                    last={i === items.length - 1}
                    canDrag={canReorder}
                    onType={(type) => setItems(items.map((x) => (x.id === c.id ? { ...x, type } : x)))}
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
