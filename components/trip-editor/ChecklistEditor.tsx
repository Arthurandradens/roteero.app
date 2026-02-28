"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addChecklistItem, updateChecklistItem, removeChecklistItem } from "@/lib/actions/checklist";
import type { ChecklistItem, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  items: ChecklistItem[];
  role: TripRole;
}

export default function ChecklistEditor({ tripId, items, role }: Props) {
  const { t } = useTranslation();
  const isViewer = role === "viewer";
  const [editing, setEditing] = useState(false);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.checklist")}</h2>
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
              onClick={() => setEditing(!editing)}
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
            <div key={item.id} className="px-5 py-4 flex items-center gap-3">
              {editing ? (
                <>
                  <Input
                    defaultValue={item.emoji}
                    className="font-body text-lg w-12 h-10 text-center"
                    placeholder="🎒"
                    onBlur={(e) => updateChecklistItem(item.id, tripId, { emoji: e.target.value })}
                  />
                  <Input
                    defaultValue={item.label}
                    className="font-body h-10 flex-1"
                    placeholder="Item name"
                    onBlur={(e) => updateChecklistItem(item.id, tripId, { label: e.target.value })}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removeChecklistItem(item.id, tripId)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="text-lg w-8 text-center">{item.emoji}</span>
                  <span className="font-body flex-1 text-foreground">{item.label}</span>
                </>
              )}
            </div>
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
