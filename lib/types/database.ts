export interface Plan {
  id: string;
  name: string;
  display_name: string;
  description: string | null;
  stripe_product_id: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlanPrice {
  id: string;
  plan_id: string;
  stripe_price_id: string | null;
  interval: "month" | "year";
  amount: number;
  currency: string;
  is_active: boolean;
  created_at: string;
}

export interface PlanFeature {
  id: string;
  plan_id: string;
  feature_key: string;
  value: string;
}

export interface PlanWithPrices extends Plan {
  plan_prices: PlanPrice[];
  plan_features: PlanFeature[];
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  language: "pt-BR" | "en";
  created_at: string;
}

export interface ProfileWithPlan extends Profile {
  plan: Plan;
}

export interface Trip {
  id: string;
  owner_id: string;
  title: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  share_slug: string;
  is_public: boolean;
  cover_image_url: string | null;
  created_at: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id: string;
  role: "viewer" | "editor" | "admin";
  invited_at: string;
  accepted_at: string | null;
}

export interface TripInvitation {
  id: string;
  trip_id: string;
  invited_by: string;
  email: string;
  role: "viewer" | "editor";
  token: string;
  status: "pending" | "accepted" | "revoked";
  created_at: string;
  accepted_at: string | null;
}

export interface ActivityComment {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface ActivityVote {
  id: string;
  activity_id: string;
  user_id: string;
  vote: boolean;
  created_at: string;
}

export interface ActivityCommentWithProfile extends ActivityComment {
  profile: Pick<Profile, "display_name" | "avatar_url">;
}

export interface ActivityVoteSummary {
  activity_id: string;
  interested: number;
  not_interested: number;
  user_vote: boolean | null;
}

export type TripRole = "owner" | "editor" | "viewer";

export interface TripMemberWithProfile extends TripMember {
  profile: Pick<Profile, "display_name" | "avatar_url">;
}

export interface TripSection {
  id: string;
  trip_id: string;
  type: "schedule" | "checklist" | "cost";
  enabled: boolean;
  position: number;
}

export interface TripDay {
  id: string;
  trip_id: string;
  date: string | null;
  label: string;
  position: number;
}

export interface Activity {
  id: string;
  day_id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
  photo_name: string | null;
  position: number;
}

export interface ChecklistItem {
  id: string;
  trip_id: string;
  label: string;
  emoji: string;
  position: number;
}

export interface CostItem {
  id: string;
  trip_id: string;
  label: string;
  amount: number;
  currency: string;
  per_person: boolean;
  position: number;
}

export interface TripDayWithActivities extends TripDay {
  activities: Activity[];
}

export interface TripFull extends Trip {
  sections: TripSection[];
  days: TripDayWithActivities[];
  checklist_items: ChecklistItem[];
  cost_items: CostItem[];
}
