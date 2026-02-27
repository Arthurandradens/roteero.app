import DashboardHeader from "@/components/DashboardHeader";
import TripWizard from "@/components/trip-wizard/TripWizard";
import { createTrip } from "@/lib/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export default async function NewTripPage() {
  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user!.id)
    .single();

  const isPro = profile?.plan === "pro";

  return (
    <div className="min-h-screen bg-sand-light grain-overlay">
      <DashboardHeader />
      <main className="relative z-10 px-4 py-10">
        {isPro ? (
          <TripWizard />
        ) : (
          <div className="max-w-lg mx-auto">
            <h1 className="text-3xl font-display font-bold text-foreground mb-8">
              {t("newTrip.heading")}
            </h1>
            <form action={createTrip} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="font-body">{t("newTrip.titleLabel")}</Label>
                <Input id="title" name="title" placeholder={t("newTrip.titlePlaceholder")} required className="font-body" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="destination" className="font-body">{t("newTrip.destinationLabel")}</Label>
                <Input id="destination" name="destination" placeholder={t("newTrip.destinationPlaceholder")} className="font-body" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date" className="font-body">{t("newTrip.startDateLabel")}</Label>
                  <Input id="start_date" name="start_date" type="date" className="font-body" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date" className="font-body">{t("newTrip.endDateLabel")}</Label>
                  <Input id="end_date" name="end_date" type="date" className="font-body" />
                </div>
              </div>
              <Button type="submit" className="w-full font-body">
                {t("newTrip.submit")}
              </Button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
