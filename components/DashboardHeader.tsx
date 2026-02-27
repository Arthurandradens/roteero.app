import Link from "next/link";
import { MapPin, Plus, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";

export default async function DashboardHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user!.id)
    .single();

  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  const initials = (profile?.display_name || "U")
    .split(" ")
    .map((w: string) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="border-b border-border/60 bg-white/70 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <MapPin className="w-5 h-5 text-[hsl(var(--coral))]" />
          <span className="text-lg font-display font-bold text-[hsl(var(--ocean-deep))]">
            roteero
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/trips/new">
            <Button size="sm" className="rounded-full font-body text-sm h-8 px-4">
              <Plus className="w-3.5 h-3.5 mr-1" />
              {t("nav.newTrip")}
            </Button>
          </Link>

          <div className="flex items-center gap-2.5 pl-2 border-l border-border/60">
            {/* Avatar */}
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name || "Avatar"}
                className="w-7 h-7 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[hsl(var(--ocean-light))] flex items-center justify-center">
                <span className="text-[10px] font-semibold text-[hsl(var(--ocean))] font-body">
                  {initials}
                </span>
              </div>
            )}

            <span className="hidden sm:block text-sm text-muted-foreground font-body max-w-[120px] truncate">
              {profile?.display_name}
            </span>

            <form action={async () => {
              "use server";
              const { updateLanguage } = await import("@/lib/actions/profile");
              await updateLanguage(locale === "pt-BR" ? "en" : "pt-BR");
            }}>
              <Button variant="ghost" size="sm" type="submit" className="h-7 px-2 text-xs font-body text-muted-foreground hover:text-foreground">
                {locale === "pt-BR" ? "EN" : "PT"}
              </Button>
            </form>

            <form action="/auth/signout" method="post">
              <Button variant="ghost" size="sm" type="submit" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}
