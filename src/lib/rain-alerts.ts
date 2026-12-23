// =====================================================================
// HEAVY RAIN ALERT RULES: pure functions, unit tested.
// =====================================================================

import { HEAVY_RAIN_MM } from "@/lib/weather";

export type DayRain = { date: string; rainMm: number };

// Only today and tomorrow: further out, forecasts are too uncertain to
// wake someone up for. `days[0]` is today in Nepal time (Open-Meteo
// returns dates in the timezone we ask for), so no date maths needed.
export function heavyRainDay(days: DayRain[]): { day: DayRain; when: "today" | "tomorrow" } | null {
  for (const [i, when] of [[0, "today"], [1, "tomorrow"]] as const) {
    const day = days[i];
    if (day && day.rainMm >= HEAVY_RAIN_MM) return { day, when };
  }
  return null;
}

export function rainAlertMessage(label: string, rainMm: number, when: "today" | "tomorrow") {
  return {
    title: `Heavy rain ${when} in ${label}: ${Math.round(rainMm)} mm forecast`,
    body: "Risk of floods and landslides. Avoid rivers and steep slopes, and follow local warnings.",
  };
}

// Many subscribers live in the same town. Rounding to 0.1° (~11 km)
// lets them share one forecast, so we make far fewer API calls.
export function gridKey(lat: number, lon: number): string {
  return `${lat.toFixed(1)},${lon.toFixed(1)}`;
}
