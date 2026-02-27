export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan: "free" | "pro";
  language: "pt-BR" | "en";
  created_at: string;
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
