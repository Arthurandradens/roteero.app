"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Locale } from "@/lib/i18n/config";

export async function updateLanguage(language: Locale) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("profiles")
    .update({ language })
    .eq("id", user.id);

  revalidatePath("/", "layout");
}
