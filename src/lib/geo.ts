// =====================================================================
// PURE GEOGRAPHY HELPERS: no network, no React, no Next.js.
// Same input → same output, every time. That makes them easy to TEST.
// =====================================================================

// Haversine formula: km between two points on Earth (black box).
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// NEVER TRUST INPUT. Anyone can type /?lat=banana into the address bar.
// Turn the text into a number and check it's a real coordinate
// (latitude: -90..90, longitude: -180..180). Otherwise return null.
export function parseCoordinate(value: unknown, limit: number): number | null {
  if (typeof value !== "string") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || Math.abs(n) > limit) return null;
  return n;
}
