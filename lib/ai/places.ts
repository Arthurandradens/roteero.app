interface PlaceResult {
  place_id: string;
  formatted_address: string;
  photo_name: string | null;
}

export async function lookupPlace(query: string): Promise<PlaceResult | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.formattedAddress,places.photos",
        },
        body: JSON.stringify({ textQuery: query }),
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    const place = data.places?.[0];
    if (!place) return null;

    return {
      place_id: place.id,
      formatted_address: place.formattedAddress,
      photo_name: place.photos?.[0]?.name ?? null,
    };
  } catch {
    return null;
  }
}

export async function enrichActivitiesWithPlaces(
  days: Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      place_query: string;
    }>;
  }>
): Promise<
  Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      maps_query: string;
      place_id: string | null;
      photo_name: string | null;
    }>;
  }>
> {
  const enrichedDays = [];

  for (const day of days) {
    const enrichedActivities = await Promise.all(
      day.activities.map(async (act) => {
        const place = await lookupPlace(act.place_query);
        return {
          time: act.time,
          title: act.title,
          location: place?.formatted_address || act.location,
          description: act.description,
          maps_query: act.place_query,
          place_id: place?.place_id || null,
          photo_name: place?.photo_name || null,
        };
      })
    );

    enrichedDays.push({
      label: day.label,
      activities: enrichedActivities,
    });
  }

  return enrichedDays;
}
