// =====================================================================
// DATA LAYER: everything about getting earthquake data lives here.
// No HTML/UI in this file. The page just calls getNearbyEarthquakes()
// and doesn't care HOW the data is fetched. If we switch from USGS to
// another source later, only this file changes.
// =====================================================================

import { cacheLife } from "next/cache";
import { distanceKm } from "@/lib/geo";

// OUR shape (same idea as learning/02-fetch.ts).
// `time` is a number (milliseconds since 1970) instead of a Date,
// because plain numbers are the safest thing to store in a cache.
export type Earthquake = {
  id: string;
  place: string;
  magnitude: number;
  distanceKm: number;
  time: number;
  url: string; // link to the USGS details page
  lat: number; 
  lon: number; 
};

// THEIR shape: only the fields we use.
type UsgsResponse = {
  features: {
    id: string;
    properties: { mag: number; place: string; time: number; url: string };
    geometry: { coordinates: number[] }; // [longitude, latitude, depth]
  }[];
};

// `export` = other files are allowed to import this function.
export async function getNearbyEarthquakes(lat: number, lon: number): Promise<Earthquake[]> {
  // CACHING: remember the result for a few minutes instead of asking
  // USGS on every page visit. Faster for users, kinder to USGS.
  // 'minutes' fits: USGS updates its feed about once a minute.
  // `lat` and `lon` become part of the cache KEY, so different
  // locations get different cached results.
  "use cache";
  cacheLife("minutes");

  const url =
    "https://earthquake.usgs.gov/fdsnws/event/1/query" +
    `?format=geojson&latitude=${lat}&longitude=${lon}` +
    "&maxradiuskm=500&minmagnitude=4&limit=20&orderby=time";

  const data = await fetchUsgs(url);
  return data.features.map((feature) => toEarthquake(feature, lat, lon));
}

// For the alert cron job: quakes (M4.5+) since `since` anywhere within
// reach of Nepal. NOT cached: the job must see brand-new quakes.
// `distanceKm` is measured from the centre of Nepal; the job measures
// the real distance to each subscriber itself.
export async function getRecentQuakesNearNepal(since: Date, radiusKm: number): Promise<Earthquake[]> {
  const url =
    "https://earthquake.usgs.gov/fdsnws/event/1/query" +
    `?format=geojson&latitude=${NEPAL_CENTRE.lat}&longitude=${NEPAL_CENTRE.lon}` +
    `&maxradiuskm=${radiusKm}&minmagnitude=4.5&starttime=${since.toISOString()}&orderby=time`;
  const data = await fetchUsgs(url, { cache: "no-store" });
  return data.features.map((feature) => toEarthquake(feature, NEPAL_CENTRE.lat, NEPAL_CENTRE.lon));
}

// Nepal is ~900 km wide; this point is roughly in the middle.
const NEPAL_CENTRE = { lat: 28.4, lon: 84.1 };

async function fetchUsgs(url: string, init?: RequestInit): Promise<UsgsResponse> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`USGS request failed with status ${response.status}`);
  }
  return (await response.json()) as UsgsResponse;
}

function toEarthquake(feature: UsgsResponse["features"][number], fromLat: number, fromLon: number): Earthquake {
  const [quakeLon, quakeLat] = feature.geometry.coordinates;
  return {
    id: feature.id,
    place: feature.properties.place,
    magnitude: feature.properties.mag,
    distanceKm: Math.round(distanceKm(fromLat, fromLon, quakeLat, quakeLon)),
    time: feature.properties.time,
    url: feature.properties.url,
    lat: quakeLat,
    lon: quakeLon,
  };
}
