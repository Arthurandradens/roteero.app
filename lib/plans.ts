import { createClient } from "@/lib/supabase/server";

/**
 * Get the plan name for a user (e.g., 'free' or 'pro').
 * Returns 'free' if anything goes wrong.
 */
export async function getUserPlanName(userId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan:plans(name)")
    .eq("id", userId)
    .single();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plan = data?.plan as any;
  return plan?.name ?? "free";
}

/**
 * Check if a user has a boolean feature enabled.
 */
export async function hasFeature(userId: string, featureKey: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan_id")
    .eq("id", userId)
    .single();

  if (!data?.plan_id) return false;

  const { data: feature } = await supabase
    .from("plan_features")
    .select("value")
    .eq("plan_id", data.plan_id)
    .eq("feature_key", featureKey)
    .single();

  return feature?.value === "true";
}

/**
 * Get a numeric feature limit for a user.
 * Returns the number, or Infinity if 'unlimited', or 0 if not found.
 */
export async function getFeatureLimit(userId: string, featureKey: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan_id")
    .eq("id", userId)
    .single();

  if (!data?.plan_id) return 0;

  const { data: feature } = await supabase
    .from("plan_features")
    .select("value")
    .eq("plan_id", data.plan_id)
    .eq("feature_key", featureKey)
    .single();

  if (!feature) return 0;
  if (feature.value === "unlimited") return Infinity;
  return parseInt(feature.value, 10) || 0;
}
