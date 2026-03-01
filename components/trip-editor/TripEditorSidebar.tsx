"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Link2, Check, Trash2 } from "lucide-react";
import { deleteTrip } from "@/lib/actions/trips";
import { useAutoSave } from "@/hooks/use-auto-save";
import { SaveIndicator } from "@/components/ui/save-indicator";
import type { Trip, TripSection, TripMemberWithProfile, TripInvitation, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";
import MembersSection from "./MembersSection";

const sectionTypeKeys: Record<string, string> = {
  schedule: "editor.sectionSchedule",
  checklist: "editor.sectionChecklist",
  cost: "editor.sectionCost",
};

interface Props {
  trip: Trip;
  sections: TripSection[];
  members: TripMemberWithProfile[];
  pendingInvitations: TripInvitation[];
  role: TripRole;
}

export default function TripEditorSidebar({ trip, sections: initialSections, members, pendingInvitations, role }: Props) {
  const [copied, setCopied] = useState(false);
  const [title, setTitle] = useState(trip.title);
  const [destination, setDestination] = useState(trip.destination);
  const [startDate, setStartDate] = useState(trip.start_date);
  const [endDate, setEndDate] = useState(trip.end_date);
  const [localSections, setLocalSections] = useState(initialSections);
  const { t } = useTranslation();

  const { queueSave, status } = useAutoSave({
    endpoint: "/api/trips/update",
    id: trip.id,
  });

  const handleToggleSection = (sectionId: string, enabled: boolean) => {
    // Optimistic update
    setLocalSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, enabled } : s))
    );

    // Fire and forget
    fetch("/api/sections/toggle", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId, enabled }),
    });
  };

  const handleDateChange = (range: { start_date: string | null; end_date: string | null }) => {
    setStartDate(range.start_date);
    setEndDate(range.end_date);
    queueSave(range);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/t/${trip.share_slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside className="w-72 shrink-0 space-y-6">
      {role !== "viewer" && (
        <>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-foreground">{t("editor.tripSettings")}</h2>
              <SaveIndicator status={status} />
            </div>

            <div className="space-y-2">
              <Label className="font-body text-sm">{t("editor.title")}</Label>
              <Input
                value={title}
                className="font-body"
                onChange={(e) => {
                  setTitle(e.target.value);
                  queueSave({ title: e.target.value });
                }}
              />
            </div>

            <div className="space-y-2">
              <Label className="font-body text-sm">{t("editor.destination")}</Label>
              <Input
                value={destination}
                className="font-body"
                onChange={(e) => {
                  setDestination(e.target.value);
                  queueSave({ destination: e.target.value });
                }}
              />
            </div>

            <div className="space-y-1">
              <Label className="font-body text-xs">{t("editor.dates") ?? "Dates"}</Label>
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onRangeChange={handleDateChange}
                startLabel={t("editor.start")}
                endLabel={t("editor.end")}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm text-foreground">{t("editor.sections")}</h3>
            {localSections.map((section) => (
              <div key={section.id} className="flex items-center justify-between">
                <Label className="font-body text-sm">{t(sectionTypeKeys[section.type] ?? section.type)}</Label>
                <Switch
                  checked={section.enabled}
                  onCheckedChange={(checked) => handleToggleSection(section.id, checked)}
                />
              </div>
            ))}
          </div>

          <Separator />
        </>
      )}

      <div className="space-y-3">
        <h3 className="font-display font-bold text-sm text-foreground">{t("editor.share")}</h3>
        <Button
          variant="outline"
          size="sm"
          className="w-full font-body"
          onClick={copyShareLink}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 mr-1" />
              {t("editor.copied")}
            </>
          ) : (
            <>
              <Link2 className="w-4 h-4 mr-1" />
              {t("editor.copyLink")}
            </>
          )}
        </Button>
      </div>

      {role === "owner" && (
        <>
          <Separator />

          <MembersSection
            tripId={trip.id}
            members={members}
            pendingInvitations={pendingInvitations}
          />

          <Separator />

          <Button
            variant="destructive"
            size="sm"
            className="w-full font-body"
            onClick={() => {
              if (confirm(t("editor.deleteConfirm"))) {
                deleteTrip(trip.id);
              }
            }}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            {t("editor.deleteTrip")}
          </Button>
        </>
      )}
    </aside>
  );
}
