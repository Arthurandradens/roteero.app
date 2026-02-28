"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Clock, MapPin } from "lucide-react";
import { addDay, removeDay, addActivity, updateActivity, removeActivity } from "@/lib/actions/schedule";
import ActivityFeedback from "./ActivityFeedback";
import type { TripDayWithActivities, ActivityCommentWithProfile, ActivityVoteSummary, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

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

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.schedule")}</h2>
        {!isViewer && (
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
      </div>

      <div className="space-y-6">
        {days.map((day) => (
          <Card key={day.id} className="overflow-hidden">
            <div className="px-5 py-3 bg-ocean-light/50 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isViewer ? (
                  <span className="font-display font-bold text-lg">{day.label}</span>
                ) : (
                  <Input
                    defaultValue={day.label}
                    className="font-display font-bold text-lg bg-transparent border-none p-0 h-auto w-48"
                    onBlur={(e) => {
                      // Could add updateDay action here
                    }}
                    placeholder="Day label"
                  />
                )}
              </div>
              {!isViewer && (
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
                    <div className="px-5 py-4 space-y-2">
                      {isViewer ? (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1 shrink-0">
                              <Clock className="w-4 h-4 text-primary" />
                              <span className="font-body text-sm w-20">{act.time}</span>
                            </div>
                            <span className="font-body font-semibold">{act.title}</span>
                          </div>
                          {act.location && (
                            <div className="flex items-center gap-3 pl-9">
                              <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="font-body text-sm">{act.location}</span>
                            </div>
                          )}
                          {act.description && (
                            <div className="pl-9">
                              <span className="font-body text-sm text-muted-foreground">{act.description}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1 shrink-0">
                              <Clock className="w-4 h-4 text-primary" />
                              <Input
                                defaultValue={act.time}
                                className="font-body text-sm w-20 h-8"
                                placeholder="HH:MM"
                                onBlur={(e) => updateActivity(act.id, tripId, { time: e.target.value })}
                              />
                            </div>
                            <Input
                              defaultValue={act.title}
                              className="font-body font-semibold h-8"
                              placeholder="Activity title"
                              onBlur={(e) => updateActivity(act.id, tripId, { title: e.target.value })}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive shrink-0"
                              onClick={() => removeActivity(act.id, tripId)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                          <div className="flex items-center gap-3 pl-9">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <Input
                              defaultValue={act.location}
                              className="font-body text-sm h-7"
                              placeholder="Location"
                              onBlur={(e) => updateActivity(act.id, tripId, { location: e.target.value })}
                            />
                          </div>
                          <div className="pl-9">
                            <Input
                              defaultValue={act.description}
                              className="font-body text-sm h-7 text-muted-foreground"
                              placeholder="Description"
                              onBlur={(e) => updateActivity(act.id, tripId, { description: e.target.value })}
                            />
                          </div>
                        </>
                      )}
                    </div>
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

            {!isViewer && (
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
