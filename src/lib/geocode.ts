// =====================================================================
// GEOCODING: turning a place NAME ("Dharan") into COORDINATES
// (26.81, 87.28). We use Open-Meteo's free geocoding API (no key needed).
//
// Two operations:
//   searchPlaces("Bandipur") → every matching place (may be several!)
//   getPlace(1283680)        → exactly one place, by its unique id
// =====================================================================

import { cacheLife } from "next/cache";

export type Place = {
  id: number;       // unique, never changes → safe to put in the URL
  name: string;     // "Bandipur"
  details: string;  // "Bandipur Municipality, Tanahun District, Gandaki Pradesh"
  lat: number;
  lon: number;
};

// One result, as Open-Meteo sends it (only the fields we use).
// The `?` means the field is sometimes missing.
type OpenMeteoPlace = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string; // province
  admin2?: string; // district
  admin3?: string; // municipality
};

const BASE_URL = "https://geocoding-api.open-meteo.com/v1";

// Some names come with stray accent marks, e.g. "Bandi̇̄pur".
// normalize("NFD") splits "ī" into "i" + "¯"; the regex then deletes
// every mark (\p{M}), leaving plain "Bandipur".
export function cleanName(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "");
}

// THEIR shape → OUR shape.
function toPlace(raw: OpenMeteoPlace): Place {
  const name = cleanName(raw.name);
  // Build "Municipality, District, Province", skipping missing parts and
  // skipping the municipality when it's just the same as the name.
  const parts = [
    raw.admin3 && raw.admin3 !== name ? `${raw.admin3} Municipality` : undefined,
    raw.admin2 ? `${raw.admin2} District` : undefined,
    raw.admin1,
  ];
  return {
    id: raw.id,
    name,
    // .filter(Boolean) drops the undefined entries; .join glues the rest.
    details: parts.filter(Boolean).join(", "),
    lat: raw.latitude,
    lon: raw.longitude,
  };
}

export async function searchPlaces(query: string): Promise<Place[]> {
  "use cache";
  cacheLife("days"); // place names don't move

  // ALWAYS encode user input before putting it in a URL (spaces, "&", …).
  // countryCode=NP: only search inside Nepal.
  const url =
    `${BASE_URL}/search?name=${encodeURIComponent(query)}` +
    "&count=10&countryCode=NP&language=en&format=json";

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Place search failed with status ${response.status}`);
  }
  const data = (await response.json()) as { results?: OpenMeteoPlace[] };
  return dedupePlaces((data.results ?? []).map(toPlace)); // `??` = "if missing, use []"
}

// DEDUPLICATE: if two places would look identical to the user,
// keep only the first. A Set remembers which labels we've already seen.
export function dedupePlaces(places: Place[]): Place[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const label = `${place.name}|${place.details}`;
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}

// Prefer EXACT name matches: "Dharan" should mean Dharan, not Dharane or
// Dharandi. If nothing matches exactly (e.g. someone typed just "Dhar"),
// keep every near match. Ignores upper/lower case.
export function preferExactMatches(places: Place[], query: string): Place[] {
  const exact = places.filter((p) => p.name.toLowerCase() === query.toLowerCase());
  return exact.length > 0 ? exact : places;
}

export async function getPlace(id: number): Promise<Place | null> {
  "use cache";
  cacheLife("days");

  const response = await fetch(`${BASE_URL}/get?id=${id}`);
  // Open-Meteo answers 400 for an id that doesn't exist. That's not a
  // server failure, just "no such place", so return null.
  if (response.status === 400) return null;
  if (!response.ok) {
    throw new Error(`Place lookup failed with status ${response.status}`);
  }
  const raw = (await response.json()) as OpenMeteoPlace;
  // Our app is Nepal-only, even if someone edits the id in the URL.
  return (raw as { country_code?: string }).country_code === "NP" ? toPlace(raw) : null;
}
