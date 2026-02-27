"use client";

import { createContext, useContext } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./get-dictionary";

interface LanguageContextValue {
  locale: Locale;
  t: (key: string, params?: Record<string, string>) => string;
  dictionary: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "pt-BR",
  t: (key) => key,
  dictionary: {} as Dictionary,
});

export function LanguageProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const t = (key: string, params?: Record<string, string>) => {
    let value = (dictionary as Record<string, string>)[key] ?? key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        value = value.replace(`{${k}}`, v);
      });
    }
    return value;
  };

  return (
    <LanguageContext.Provider value={{ locale, t, dictionary }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useTranslation = () => useContext(LanguageContext);
