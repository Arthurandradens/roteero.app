"use client";

import Image from "next/image";
import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Clock, MapPin, Pencil, Check } from "lucide-react";
import { addDay, removeDay, addActivity, removeActivity } from "@/lib/actions/schedule";
import { useAutoSave, createFlushRegistry } from "@/hooks/use-auto-save";
import { SaveIndicator } from "@/components/ui/save-indicator";
import ActivityFeedback from "./ActivityFeedback";
import type { TripDayWithActivities, ActivityCommentWithProfile, ActivityVoteSummary, TripRole } from "@/lib/types/database";
import type { FlushRegistry, SaveStatus } from "@/hooks/use-auto-save";
import { useTranslation } from "@/lib/i18n/context";

interface Activity {
  id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
  photo_name: string | null;
}

function ActivityEditRow({
  activity,
  tripId,
  flushRegistry,
  setRowStatuses,
}: {
  activity: Activity;
  tripId: string;
  flushRegistry: FlushRegistry;
  setRowStatuses: React.Dispatch<React.SetStateAction<Record<string, SaveStatus>>>;
}) {
  const [time, setTime] = useState(activity.time);
  const [title, setTitle] = useState(activity.title);
  const [location, setLocation] = useState(activity.location);
  const [description, setDescription] = useState(activity.description);
  const { queueSave, flush, status } = useAutoSave({
    endpoint: "/api/activities/update",
    id: activity.id,
  });

  useEffect(() => {
    setRowStatuses((prev) => ({ ...prev, [activity.id]: status }));
  }, [status, activity.id, setRowStatuses]);

  useEffect(() => {
    return flushRegistry.register(flush);
  }, [flushRegistry, flush]);

  return (
    <div className="px-5 py-4 space-y-2">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 shrink-0">
          <Clock className="w-4 h-4 text-[hsl(var(--ocean))]" />
          <Input
            value={time}
            className="font-body text-sm w-20 h-10"
            placeholder="HH:MM"
            onChange={(e) => {
              setTime(e.target.value);
              queueSave({ time: e.target.value });
            }}
          />
        </div>
        <Input
          value={title}
          className="font-body font-semibold h-10"
          placeholder="Activity title"
          onChange={(e) => {
            setTitle(e.target.value);
            queueSave({ title: e.target.value });
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive shrink-0"
          onClick={() => removeActivity(activity.id, tripId)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
      <div className="flex items-center gap-3 pl-9">
        <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <Input
          value={location}
          className="font-body text-sm h-10"
          placeholder="Location"
          onChange={(e) => {
            setLocation(e.target.value);
            queueSave({ location: e.target.value });
          }}
        />
      </div>
      <div className="pl-9">
        <Input
          value={description}
          className="font-body text-sm h-10 text-muted-foreground"
          placeholder="Description"
          onChange={(e) => {
            setDescription(e.target.value);
            queueSave({ description: e.target.value });
          }}
        />
      </div>
    </div>
  );
}

interface Props {
  tripId: string;
  days: TripDayWithActivities[];
  role: TripRole;
  currentUserId: string;
  voteSummaries: Record<string, ActivityVoteSummary>;
  activityComments: Record<string, ActivityCommentWithProfile[]>;
}

export default function ScheduleEditor({ tripId, days, role, currentUserId, voteSummaries, activityComments }: Props) {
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
          <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.schedule")}</h2>
          {editing && <SaveIndicator status={aggregateStatus} />}
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addDay(tripId, null, `Day ${days.length + 1}`)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addDay")}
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

      <div className="space-y-6">
        {days.map((day) => (
          <Card key={day.id} className={editing ? "overflow-hidden ring-2 ring-[hsl(var(--ocean)/0.3)]" : "overflow-hidden"}>
            <div className="px-5 py-3 bg-ocean-light/30 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                {editing ? (
                  <Input
                    defaultValue={day.label}
                    className="font-display font-bold text-lg bg-transparent border-none p-0 h-auto w-48"
                    placeholder="Day label"
                  />
                ) : (
                  <span className="font-display font-bold text-lg">{day.label}</span>
                )}
              </div>
              {editing && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => removeDay(day.id, tripId)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>

            <div className="divide-y divide-border">
              {day.activities.map((act) => {
                const voteSummary = voteSummaries[act.id];
                const comments = activityComments[act.id];

                return (
                  <div key={act.id}>
                    {editing ? (
                      <ActivityEditRow
                        activity={act}
                        tripId={tripId}
                        flushRegistry={flushRegistry}
                        setRowStatuses={setRowStatuses}
                      />
                    ) : (
                      <div className="px-5 py-4 flex gap-4">
                        {act.photo_name && (
                          <div className="shrink-0 w-24 self-stretch rounded-lg overflow-hidden bg-muted">
                            <Image
                              src={`/api/places/photo?name=${encodeURIComponent(act.photo_name)}&maxWidth=256`}
                              alt={act.title}
                              width={96}
                              height={96}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Clock className="w-4 h-4 text-[hsl(var(--ocean))]" />
                              <span className="font-body text-sm font-medium text-[hsl(var(--ocean))] w-14">{act.time}</span>
                            </div>
                            <span className="font-body font-semibold text-foreground">{act.title}</span>
                          </div>
                          {act.location && (
                            <div className="flex items-center gap-1.5 pl-[4.5rem]">
                              <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="font-body text-sm text-muted-foreground">{act.location}</span>
                            </div>
                          )}
                          {act.description && (
                            <p className="font-body text-sm text-muted-foreground pl-[4.5rem]">{act.description}</p>
                          )}
                        </div>
                      </div>
                    )}
                    {voteSummary && comments && (
                      <ActivityFeedback
                        activityId={act.id}
                        tripId={tripId}
                        voteSummary={voteSummary}
                        comments={comments}
                        currentUserId={currentUserId}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {editing && (
              <div className="px-5 py-3 border-t border-border">
                <Button
                  size="sm"
                  variant="ghost"
                  className="font-body text-sm"
                  onClick={() => addActivity(day.id, tripId)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  {t("editor.addActivity")}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
