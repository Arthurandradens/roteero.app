import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";
import TripCard from "@/components/TripCard";
import Link from "next/link";
import { Plus, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/lib/types/database";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: trips } = await supabase
    .from("trips")
    .select("*")
    .eq("owner_id", user!.id)
    .order("created_at", { ascending: false });

  const { data: sharedTripsData } = await supabase
    .from("trip_members")
    .select("role, trip:trips(*)")
    .eq("user_id", user!.id)
    .not("accepted_at", "is", null);

  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  return (
    <div className="min-h-screen bg-sand-light grain-overlay">
      <DashboardHeader />
      <main className="relative z-10 max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-display font-bold text-foreground mb-8">
          {t("dashboard.yourTrips")}
        </h1>

        {trips && trips.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(trips as Trip[]).map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[hsl(var(--ocean-light))]">
              <Compass className="h-8 w-8 text-[hsl(var(--ocean)/0.6)]" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground mb-2">
              {t("dashboard.noTrips")}
            </h2>
            <p className="text-muted-foreground font-body mb-6 max-w-xs mx-auto">
              {t("dashboard.noTripsDescription")}
            </p>
            <Link href="/trips/new">
              <Button className="rounded-full font-body px-6">
                <Plus className="w-4 h-4 mr-1.5" />
                {t("dashboard.createTrip")}
              </Button>
            </Link>
          </div>
        )}

        {sharedTripsData && sharedTripsData.length > 0 && (
          <>
            <h2 className="text-2xl font-display font-bold text-foreground mt-12 mb-6">
              {t("dashboard.sharedWithMe")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sharedTripsData.map((member) => {
                const trip = member.trip as unknown as Trip;
                return (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    badge={member.role}
                  />
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
