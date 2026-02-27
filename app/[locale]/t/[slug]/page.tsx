import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type {
  TripDayWithActivities,
  ChecklistItem,
  CostItem,
  TripSection,
} from "@/lib/types/database";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { isValidLocale } from "@/lib/i18n/config";
import HeroSectionView from "@/components/trip-view/HeroSectionView";
import ScheduleSectionView from "@/components/trip-view/ScheduleSectionView";
import ChecklistSectionView from "@/components/trip-view/ChecklistSectionView";
import CostSectionView from "@/components/trip-view/CostSectionView";

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = await createClient();
  const { data: trip } = await supabase
    .from("trips")
    .select("title, destination")
    .eq("share_slug", slug)
    .eq("is_public", true)
    .single();

  if (!trip) {
    if (isValidLocale(locale)) {
      const dict = await getDictionary(locale);
      const t = (key: string) =>
        (dict as Record<string, string>)[key] ?? key;
      return { title: t("tripView.notFound") };
    }
    return { title: "Trip Not Found" };
  }
  return {
    title: `${trip.title} | roteero`,
    description: isValidLocale(locale)
      ? (await getDictionary(locale) as Record<string, string>)["tripView.tripTo"]?.replace("{destination}", trip.destination) ?? `Trip to ${trip.destination}`
      : `Trip to ${trip.destination}`,
  };
}

export default async function PublicTripPage({ params }: Props) {
  const { locale, slug } = await params;
  const supabase = await createClient();

  const dictionary = isValidLocale(locale)
    ? await getDictionary(locale)
    : await getDictionary("en");
  const t = (key: string, tParams?: Record<string, string>) => {
    let value = (dictionary as Record<string, string>)[key] ?? key;
    if (tParams) {
      Object.entries(tParams).forEach(([k, v]) => {
        value = value.replace(`{${k}}`, v);
      });
    }
    return value;
  };

  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("share_slug", slug)
    .eq("is_public", true)
    .single();

  if (!trip) notFound();

  const [sectionsRes, daysRes, checklistRes, costsRes] = await Promise.all([
    supabase
      .from("trip_sections")
      .select("*")
      .eq("trip_id", trip.id)
      .order("position"),
    supabase
      .from("trip_days")
      .select("*")
      .eq("trip_id", trip.id)
      .order("position"),
    supabase
      .from("checklist_items")
      .select("*")
      .eq("trip_id", trip.id)
      .order("position"),
    supabase
      .from("cost_items")
      .select("*")
      .eq("trip_id", trip.id)
      .order("position"),
  ]);

  const sections = (sectionsRes.data ?? []) as TripSection[];
  const days = (daysRes.data ?? []) as TripDayWithActivities[];
  const checklist = (checklistRes.data ?? []) as ChecklistItem[];
  const costs = (costsRes.data ?? []) as CostItem[];

  // Fetch activities for each day
  for (const day of days) {
    const { data: activities } = await supabase
      .from("activities")
      .select("*")
      .eq("day_id", day.id)
      .order("position");
    day.activities = activities ?? [];
  }

  const enabledSections = new Set(
    sections.filter((s) => s.enabled).map((s) => s.type)
  );

  return (
    <main>
      <HeroSectionView
        title={trip.title}
        destination={trip.destination}
        startDate={trip.start_date}
        endDate={trip.end_date}
        coverImageUrl={trip.cover_image_url}
      />
      {enabledSections.has("schedule") && (
        <ScheduleSectionView
          days={days}
          labels={{
            heading: t("tripView.schedule"),
            subtitle: t("tripView.scheduleSubtitle"),
            dayLabel: t("tripView.day"),
            maps: t("common.maps"),
          }}
          locale={locale}
        />
      )}
      {enabledSections.has("checklist") && (
        <ChecklistSectionView items={checklist} />
      )}
      {enabledSections.has("cost") && (
        <CostSectionView
          items={costs}
          labels={{
            heading: t("tripView.costs"),
            subtitle: t("tripView.costsSubtitle"),
            perPerson: t("tripView.perPerson"),
            total: t("tripView.total"),
          }}
          locale={locale}
        />
      )}
      <footer className="py-8 text-center text-sm text-muted-foreground font-body bg-background border-t border-border">
        {t("tripView.footer")}
      </footer>
    </main>
  );
}
