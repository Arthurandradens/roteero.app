import type { Locale } from "./config";

const dictionaries = {
  en: () => import("./locales/en.json").then((m) => m.default),
  "pt-BR": () => import("./locales/pt-BR.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;

export const getDictionary = async (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();
