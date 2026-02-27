import { createClient } from "@/lib/supabase/server";
import { defaultLocale, isValidLocale, type Locale } from "./config";

export async function getUserLocale(): Promise<Locale> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return defaultLocale;

  const { data: profile } = await supabase
    .from("profiles")
    .select("language")
    .eq("id", user.id)
    .single();

  if (profile?.language && isValidLocale(profile.language)) {
    return profile.language;
  }
  return defaultLocale;
}
