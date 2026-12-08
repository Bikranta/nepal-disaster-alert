// =====================================================================
// DATA LAYER: everything about getting earthquake data lives here.
// No HTML/UI in this file. The page just calls getNearbyEarthquakes()
// and doesn't care HOW the data is fetched. If we switch from USGS to
// another source later, only this file changes.
// =====================================================================

import { cacheLife } from "next/cache";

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

// Haversine formula: km between two points on Earth (black box).
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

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

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`USGS request failed with status ${response.status}`);
  }
  const data = (await response.json()) as UsgsResponse;

  return data.features.map((feature) => {
    const [quakeLon, quakeLat] = feature.geometry.coordinates;
    return {
      id: feature.id,
      place: feature.properties.place,
      magnitude: feature.properties.mag,
      distanceKm: Math.round(distanceKm(lat, lon, quakeLat, quakeLon)),
      time: feature.properties.time,
      url: feature.properties.url,
      lat: quakeLat,
      lon: quakeLon,
    };
  });
}
