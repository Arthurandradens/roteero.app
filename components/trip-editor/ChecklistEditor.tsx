"use client";

import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addChecklistItem, removeChecklistItem } from "@/lib/actions/checklist";
import { useAutoSave, createFlushRegistry } from "@/hooks/use-auto-save";
import { SaveIndicator } from "@/components/ui/save-indicator";
import type { ChecklistItem, TripRole } from "@/lib/types/database";
import type { FlushRegistry, SaveStatus } from "@/hooks/use-auto-save";
import { useTranslation } from "@/lib/i18n/context";

function ChecklistEditRow({
  item,
  flushRegistry,
  setRowStatuses,
}: {
  item: ChecklistItem;
  flushRegistry: FlushRegistry;
  setRowStatuses: React.Dispatch<React.SetStateAction<Record<string, SaveStatus>>>;
}) {
  const [emoji, setEmoji] = useState(item.emoji);
  const [label, setLabel] = useState(item.label);
  const { queueSave, flush, status } = useAutoSave({
    endpoint: "/api/checklist/update",
    id: item.id,
  });

  useEffect(() => {
    setRowStatuses((prev) => ({ ...prev, [item.id]: status }));
  }, [status, item.id, setRowStatuses]);

  useEffect(() => {
    return flushRegistry.register(flush);
  }, [flushRegistry, flush]);

  return (
    <div className="px-5 py-4 flex items-center gap-3">
      <Input
        value={emoji}
        className="font-body text-lg w-12 h-10 text-center"
        placeholder="🎒"
        onChange={(e) => {
          setEmoji(e.target.value);
          queueSave({ emoji: e.target.value });
        }}
      />
      <Input
        value={label}
        className="font-body h-10 flex-1"
        placeholder="Item name"
        onChange={(e) => {
          setLabel(e.target.value);
          queueSave({ label: e.target.value });
        }}
      />
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive hover:text-destructive shrink-0"
        onClick={() => removeChecklistItem(item.id, item.trip_id)}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

interface Props {
  tripId: string;
  items: ChecklistItem[];
  role: TripRole;
}

export default function ChecklistEditor({ tripId, items, role }: Props) {
  const { t } = useTranslation();
  const isViewer = role === "viewer";
  const [editing, setEditing] = useState(false);
  const [rowStatuses, setRowStatuses] = useState<Record<string, SaveStatus>>({});
  const flushRegistry = useMemo(() => createFlushRegistry(), []);

  const aggregateStatus: SaveStatus = Object.values(rowStatuses).some((s) => s === "error")
    ? "error"
    : Object.values(rowStatuses).some((s) => s === "saving")
      ? "saving"
      : Object.values(rowStatuses).some((s) => s === "pending")
        ? "pending"
        : Object.values(rowStatuses).some((s) => s === "saved")
          ? "saved"
          : "idle";

  const handleDone = async () => {
    await flushRegistry.flushAll();
    setEditing(false);
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.checklist")}</h2>
          {editing && <SaveIndicator status={aggregateStatus} />}
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addChecklistItem(tripId)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addItem")}
            </Button>
          )}
          {!isViewer && (
            <Button
              size="sm"
              variant={editing ? "default" : "ghost"}
              className="font-body"
              onClick={editing ? handleDone : () => setEditing(true)}
            >
              {editing ? (
                <><Check className="w-4 h-4 mr-1" />{t("editor.done")}</>
              ) : (
                <><Pencil className="w-4 h-4 mr-1" />{t("editor.edit")}</>
              )}
            </Button>
          )}
        </div>
      </div>

      <Card className={editing ? "ring-2 ring-[hsl(var(--ocean)/0.3)]" : ""}>
        <div className="divide-y divide-border">
          {items.map((item) => (
            editing ? (
              <ChecklistEditRow
                key={item.id}
                item={item}
                flushRegistry={flushRegistry}
                setRowStatuses={setRowStatuses}
              />
            ) : (
              <div key={item.id} className="px-5 py-4 flex items-center gap-3">
                <span className="text-lg w-8 text-center">{item.emoji}</span>
                <span className="font-body flex-1 text-foreground">{item.label}</span>
              </div>
            )
          ))}
          {items.length === 0 && (
            <div className="px-5 py-8 text-center text-muted-foreground font-body text-sm">
              {t("editor.noItems")}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
