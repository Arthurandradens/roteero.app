import Image from "next/image";
import { MapPin, Clock, ExternalLink } from "lucide-react";
import type { TripDayWithActivities } from "@/lib/types/database";
import { buildMapsUrl } from "@/lib/utils";

interface ScheduleSectionViewProps {
  days: TripDayWithActivities[];
  labels: {
    heading: string;
    subtitle: string;
    dayLabel: string;
    maps: string;
  };
  locale: string;
}

export default function ScheduleSectionView({ days, labels, locale }: ScheduleSectionViewProps) {
  if (days.length === 0) return null;

  const dateLocale = locale === "pt-BR" ? "pt-BR" : "en-US";

  return (
    <section id="schedule" className="py-20 md:py-28 bg-sand-light">
      <div className="max-w-4xl mx-auto px-4">
        <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center mb-3">
          {labels.heading}
        </h2>
        <p className="text-center text-muted-foreground font-body mb-14 max-w-md mx-auto">
          {labels.subtitle}
        </p>

        <div className="space-y-8">
          {days.map((day, index) => (
            <div
              key={day.id}
              className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden"
            >
              <div className="px-6 py-4 bg-ocean-light/50 border-b border-border">
                <h3 className="font-display font-bold text-xl text-foreground">
                  {labels.dayLabel.replace("{number}", String(index + 1))}
                </h3>
                <p className="text-sm text-muted-foreground font-body">
                  {day.label}
                  {day.date && (
                    <span className="ml-2">
                      &middot;{" "}
                      {new Date(day.date + "T00:00:00").toLocaleDateString(dateLocale, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  )}
                </p>
              </div>
              <div className="divide-y divide-border">
                {day.activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex flex-row items-stretch hover:bg-muted/30 transition-colors"
                  >
                    {act.photo_name && (
                      <div className="shrink-0 w-28 relative overflow-hidden bg-muted">
                        <Image
                          src={`/api/places/photo?name=${encodeURIComponent(act.photo_name)}&maxWidth=256`}
                          alt={act.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 px-6 py-5">
                      <div className="flex items-center gap-2 shrink-0 text-sm text-muted-foreground font-body">
                        <Clock className="w-4 h-4 text-primary" />
                        {act.time}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-body font-semibold text-foreground">
                          {act.title}
                        </h4>
                        {act.location && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
                            <MapPin className="w-3.5 h-3.5" />
                            {act.location}
                          </div>
                        )}
                        {act.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {act.description}
                          </p>
                        )}
                      </div>
                      {act.maps_query && (
                        <a
                          href={buildMapsUrl(act.place_id ?? null, act.maps_query)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-body font-medium text-primary hover:text-ocean-deep transition-colors shrink-0"
                        >
                          {labels.maps} <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
