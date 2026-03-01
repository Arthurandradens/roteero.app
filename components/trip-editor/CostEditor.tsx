"use client";

import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addCostItem, removeCostItem } from "@/lib/actions/costs";
import { useAutoSave, createFlushRegistry } from "@/hooks/use-auto-save";
import { SaveIndicator } from "@/components/ui/save-indicator";
import type { CostItem, TripRole } from "@/lib/types/database";
import type { FlushRegistry, SaveStatus } from "@/hooks/use-auto-save";
import { useTranslation } from "@/lib/i18n/context";

function CostEditRow({
  item,
  flushRegistry,
  setRowStatuses,
}: {
  item: CostItem;
  flushRegistry: FlushRegistry;
  setRowStatuses: React.Dispatch<React.SetStateAction<Record<string, SaveStatus>>>;
}) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(item.label);
  const [amount, setAmount] = useState(item.amount.toString());
  const [perPerson, setPerPerson] = useState(item.per_person);
  const { queueSave, flush, status } = useAutoSave({
    endpoint: "/api/costs/update",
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
        value={label}
        className="font-body h-10 flex-1"
        placeholder="Cost description"
        onChange={(e) => {
          setLabel(e.target.value);
          queueSave({ label: e.target.value });
        }}
      />
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-sm text-muted-foreground font-body">R$</span>
        <Input
          value={amount}
          type="number"
          className="font-body h-10 w-24 text-right"
          placeholder="0"
          onChange={(e) => {
            setAmount(e.target.value);
            queueSave({ amount: parseFloat(e.target.value) || 0 });
          }}
        />
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Switch
          checked={perPerson}
          onCheckedChange={(checked) => {
            setPerPerson(checked);
            queueSave({ per_person: checked });
          }}
        />
        <Label className="text-xs text-muted-foreground font-body">{t("editor.perPerson")}</Label>
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive hover:text-destructive shrink-0"
        onClick={() => removeCostItem(item.id, item.trip_id)}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

interface Props {
  tripId: string;
  items: CostItem[];
  role: TripRole;
}

export default function CostEditor({ tripId, items, role }: Props) {
  const { t } = useTranslation();
  const total = items.reduce((sum, item) => sum + Number(item.amount), 0);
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
          <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.costs")}</h2>
          {editing && <SaveIndicator status={aggregateStatus} />}
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addCostItem(tripId)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addCost")}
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
              <CostEditRow
                key={item.id}
                item={item}
                flushRegistry={flushRegistry}
                setRowStatuses={setRowStatuses}
              />
            ) : (
              <div key={item.id} className="px-5 py-4 flex items-center gap-3">
                <span className="font-body flex-1 text-foreground">{item.label}</span>
                <span className="text-sm font-medium text-foreground font-body shrink-0">
                  R$ {Number(item.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </span>
                {item.per_person && (
                  <span className="text-xs text-muted-foreground font-body shrink-0">
                    ({t("editor.perPerson")})
                  </span>
                )}
              </div>
            )
          ))}
          {items.length === 0 && (
            <div className="px-5 py-8 text-center text-muted-foreground font-body text-sm">
              {t("editor.noCosts")}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-border bg-ocean-light/30 flex items-center justify-between">
            <span className="font-body font-semibold text-foreground">{t("editor.total")}</span>
            <span className="font-body font-bold text-lg text-foreground">
              R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </Card>
    </section>
  );
}
