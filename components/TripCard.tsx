import Link from "next/link";
import { Calendar, ExternalLink, MapPin } from "lucide-react";
import type { Trip } from "@/lib/types/database";
import { format } from "date-fns";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";

interface TripCardProps {
  trip: Trip;
  badge?: string;
}

export default async function TripCard({ trip, badge }: TripCardProps) {
  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  return (
    <div className="group relative rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[hsl(var(--ocean)/0.2)]">
      {badge && (
        <span className="absolute top-3 right-3 text-[10px] font-medium font-body uppercase tracking-wide rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.3)] text-[hsl(var(--ocean))] px-2 py-0.5">
          {badge}
        </span>
      )}
      <Link href={`/trips/${trip.id}/edit`} className="block">
        <h3 className="font-display text-lg font-bold text-foreground group-hover:text-[hsl(var(--ocean))] transition-colors">
          {trip.title}
        </h3>
        {trip.destination && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-body mt-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{trip.destination}</span>
          </div>
        )}
      </Link>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/50">
        {trip.start_date ? (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-body">
            <Calendar className="w-3 h-3" />
            {format(new Date(trip.start_date), "MMM d")}
            {trip.end_date && ` – ${format(new Date(trip.end_date), "MMM d, yyyy")}`}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground/50 font-body">{t("tripCard.noDates")}</span>
        )}
        {trip.is_public && (
          <Link
            href={`/t/${trip.share_slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-medium text-[hsl(var(--ocean))] font-body rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.3)] px-2.5 py-0.5 transition-colors hover:bg-[hsl(var(--ocean-light))]"
          >
            {t("tripCard.share")} <ExternalLink className="w-2.5 h-2.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
