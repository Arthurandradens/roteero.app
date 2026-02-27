import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { LanguageProvider } from "@/lib/i18n/context";
import { defaultLocale, type Locale, isValidLocale } from "@/lib/i18n/config";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let locale: Locale = defaultLocale;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("language")
      .eq("id", user.id)
      .single();
    if (profile?.language && isValidLocale(profile.language)) {
      locale = profile.language;
    }
  }

  const dictionary = await getDictionary(locale);

  return (
    <LanguageProvider locale={locale} dictionary={dictionary}>
      {children}
    </LanguageProvider>
  );
}
