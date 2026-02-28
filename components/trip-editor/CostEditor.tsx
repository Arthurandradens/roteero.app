"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addCostItem, updateCostItem, removeCostItem } from "@/lib/actions/costs";
import type { CostItem, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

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

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.costs")}</h2>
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
                    defaultValue={item.label}
                    className="font-body h-10 flex-1"
                    placeholder="Cost description"
                    onBlur={(e) => updateCostItem(item.id, tripId, { label: e.target.value })}
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-sm text-muted-foreground font-body">R$</span>
                    <Input
                      defaultValue={item.amount.toString()}
                      type="number"
                      className="font-body h-10 w-24 text-right"
                      placeholder="0"
                      onBlur={(e) => updateCostItem(item.id, tripId, { amount: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Switch
                      defaultChecked={item.per_person}
                      onCheckedChange={(checked) => updateCostItem(item.id, tripId, { per_person: checked })}
                    />
                    <Label className="text-xs text-muted-foreground font-body">{t("editor.perPerson")}</Label>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removeCostItem(item.id, tripId)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="font-body flex-1 text-foreground">{item.label}</span>
                  <span className="text-sm font-medium text-foreground font-body shrink-0">
                    R$ {Number(item.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                  {item.per_person && (
                    <span className="text-xs text-muted-foreground font-body shrink-0">
                      ({t("editor.perPerson")})
                    </span>
                  )}
                </>
              )}
            </div>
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
