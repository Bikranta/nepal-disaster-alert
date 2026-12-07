// =====================================================================
// GEOCODING: turning a place NAME ("Dharan") into COORDINATES
// (26.81, 87.28). We use Open-Meteo's free geocoding API (no key needed).
// =====================================================================

import { cacheLife } from "next/cache";

export type Place = {
  label: string; // e.g. "Dharān, Koshi" (name + province, so users can spot a wrong match)
  lat: number;
  lon: number;
};

type OpenMeteoResponse = {
  results?: { name: string; admin1?: string; latitude: number; longitude: number }[];
};

// Returns null when nothing matches.
export async function findPlace(name: string): Promise<Place | null> {
  // Place names never change, so cache for days, not minutes.
  "use cache";
  cacheLife("days");

  // encodeURIComponent makes user text safe to put in a URL
  // (spaces, "&", Nepali script, etc.). Without it, typing "A&B" would
  // break the URL. ALWAYS encode user input before putting it in a URL.
  // countryCode=NP: only search inside Nepal (there's a Pokhara in other
  // countries too!).
  const url =
    "https://geocoding-api.open-meteo.com/v1/search" +
    `?name=${encodeURIComponent(name)}&count=1&countryCode=NP&language=en&format=json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding failed with status ${response.status}`);
  }
  const data = (await response.json()) as OpenMeteoResponse;

  // `?.` = "optional chaining": if results is missing, give undefined
  // instead of crashing. `[0]` = first (best) match.
  const best = data.results?.[0];
  if (!best) return null;

  return {
    label: best.admin1 ? `${best.name}, ${best.admin1}` : best.name,
    lat: best.latitude,
    lon: best.longitude,
  };
}
