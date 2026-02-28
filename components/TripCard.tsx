import Link from "next/link";
import Image from "next/image";
import { Calendar, MapPin } from "lucide-react";
import type { Trip } from "@/lib/types/database";
import { format } from "date-fns";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import ShareBadge from "@/components/ShareBadge";

interface TripCardProps {
  trip: Trip;
  badge?: string;
}

export default async function TripCard({ trip, badge }: TripCardProps) {
  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  return (
    <Link
      href={`/trips/${trip.id}/edit`}
      className="group relative block rounded-2xl border border-border bg-card overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-[hsl(var(--ocean)/0.25)]"
    >
      {/* Cover image */}
      <div className="relative aspect-[16/9] bg-gradient-to-br from-[hsl(var(--ocean-light))] to-[hsl(var(--coral)/0.15)]">
        {trip.cover_image_url ? (
          <Image
            src={trip.cover_image_url}
            alt={trip.destination || trip.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <MapPin className="w-8 h-8 text-[hsl(var(--ocean)/0.3)]" />
          </div>
        )}
        {/* Gradient overlay at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
        {badge && (
          <span className="absolute top-3 right-3 text-[10px] font-medium font-body uppercase tracking-wide rounded-full border border-white/20 bg-white/80 backdrop-blur-sm text-foreground px-2 py-0.5">
            {badge}
          </span>
        )}
      </div>

      {/* Info section */}
      <div className="p-4">
        <h3 className="font-display text-lg font-bold text-foreground group-hover:text-[hsl(var(--ocean))] transition-colors line-clamp-1">
          {trip.title}
        </h3>
        {trip.destination && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-body mt-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{trip.destination}</span>
          </div>
        )}

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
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
            <ShareBadge href={`/t/${trip.share_slug}`} label={t("tripCard.share")} />
          )}
        </div>
      </div>
    </Link>
  );
}
