import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { LanguageProvider } from "@/lib/i18n/context";
import { UserProvider } from "@/lib/user-context";
import { defaultLocale, type Locale, isValidLocale } from "@/lib/i18n/config";
import type { CurrentUser } from "@/lib/user-context";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let locale: Locale = defaultLocale;
  let currentUser: CurrentUser | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("language, display_name, avatar_url")
      .eq("id", user.id)
      .single();
    if (profile?.language && isValidLocale(profile.language)) {
      locale = profile.language;
    }
    currentUser = {
      id: user.id,
      display_name: profile?.display_name ?? null,
      avatar_url: profile?.avatar_url ?? null,
    };
  }

  const dictionary = await getDictionary(locale);

  return (
    <LanguageProvider locale={locale} dictionary={dictionary}>
      {currentUser ? (
        <UserProvider user={currentUser}>
          {children}
        </UserProvider>
      ) : (
        children
      )}
    </LanguageProvider>
  );
}
