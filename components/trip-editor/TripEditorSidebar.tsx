"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Link2, Check, Trash2 } from "lucide-react";
import { updateTrip, toggleSection, deleteTrip } from "@/lib/actions/trips";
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

export default function TripEditorSidebar({ trip, sections, members, pendingInvitations, role }: Props) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation();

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
            <h2 className="font-display font-bold text-lg text-foreground">{t("editor.tripSettings")}</h2>

            <div className="space-y-2">
              <Label className="font-body text-sm">{t("editor.title")}</Label>
              <Input
                defaultValue={trip.title}
                className="font-body"
                onBlur={(e) => updateTrip(trip.id, { title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label className="font-body text-sm">{t("editor.destination")}</Label>
              <Input
                defaultValue={trip.destination}
                className="font-body"
                onBlur={(e) => updateTrip(trip.id, { destination: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="font-body text-xs">{t("editor.start")}</Label>
                <Input
                  type="date"
                  defaultValue={trip.start_date ?? ""}
                  className="font-body text-sm"
                  onBlur={(e) => updateTrip(trip.id, { start_date: e.target.value || null })}
                />
              </div>
              <div className="space-y-1">
                <Label className="font-body text-xs">{t("editor.end")}</Label>
                <Input
                  type="date"
                  defaultValue={trip.end_date ?? ""}
                  className="font-body text-sm"
                  onBlur={(e) => updateTrip(trip.id, { end_date: e.target.value || null })}
                />
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm text-foreground">{t("editor.sections")}</h3>
            {sections.map((section) => (
              <div key={section.id} className="flex items-center justify-between">
                <Label className="font-body text-sm">{t(sectionTypeKeys[section.type] ?? section.type)}</Label>
                <Switch
                  defaultChecked={section.enabled}
                  onCheckedChange={(checked) => toggleSection(section.id, trip.id, checked)}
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
