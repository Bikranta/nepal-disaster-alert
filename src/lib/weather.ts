// =====================================================================
// WEATHER DATA: a 3-day forecast from Open-Meteo (free, no key).
// Same pattern as earthquakes.ts: fetch THEIR shape → return OUR shape.
// =====================================================================

import { cacheLife } from "next/cache";

// OUR shape: one object per day.
export type DayForecast = {
  date: string;          // "2026-12-08"
  weatherCode: number;   // a number meaning "clear", "rain", "fog", … (see weatherLabel)
  maxTempC: number;
  minTempC: number;
  rainMm: number;        // total rain + snow that day, in millimetres
};

// THEIR shape: PARALLEL LISTS. Day 1 is index [0] in every list,
// day 2 is [1], and so on.
type OpenMeteoForecast = {
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
  };
};

export async function getForecast(lat: number, lon: number): Promise<DayForecast[]> {
  "use cache";
  cacheLife("hours"); // forecasts update a few times a day

  const url =
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${lat}&longitude=${lon}` +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum" +
    "&timezone=Asia%2FKathmandu&forecast_days=3";

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather request failed with status ${response.status}`);
  }
  const data = (await response.json()) as OpenMeteoForecast;
  const daily = data.daily;

  // -------------------------------------------------------------------
  // 🧑‍💻 TODO (your part): turn the parallel lists into one object per day.
  //
  // Hint: .map gives you each item AND its position (index):
  //     daily.time.map((date, i) => { ... })
  // On each call, `date` is daily.time[i]. Use the same `i` to pick the
  // matching value from the other lists, e.g. daily.temperature_2m_max[i].
  //
  // Return an object with exactly the fields of DayForecast above.
  // Look at earthquakes.ts if you want an example of .map returning objects.
  // -------------------------------------------------------------------
  return daily.time.map((date, i) => ({
    date,
    weatherCode: daily.weather_code[i],
    maxTempC: daily.temperature_2m_max[i],
    minTempC: daily.temperature_2m_min[i],
    rainMm: daily.precipitation_sum[i]
  }));
}

// Open-Meteo describes the sky with WMO weather codes (a world standard).
// We group them into a few simple labels.
export function weatherLabel(code: number): { icon: string; text: string } {
  if (code === 0) return { icon: "☀️", text: "Clear" };
  if (code <= 3) return { icon: "⛅", text: "Partly cloudy" };
  if (code <= 48) return { icon: "🌫️", text: "Fog" };
  if (code <= 57) return { icon: "🌦️", text: "Drizzle" };
  if (code <= 67) return { icon: "🌧️", text: "Rain" };
  if (code <= 77) return { icon: "🌨️", text: "Snow" };
  if (code <= 82) return { icon: "🌧️", text: "Rain showers" };
  if (code <= 86) return { icon: "🌨️", text: "Snow showers" };
  return { icon: "⛈️", text: "Thunderstorm" };
}

// Heavy rain is what triggers floods and landslides in Nepal.
// 50 mm in a day is OUR rough threshold for a warning, not an official one.
export const HEAVY_RAIN_MM = 50;

// For the rain alert job: daily rain for today + tomorrow at MANY points.
// Open-Meteo accepts comma-separated coordinates and returns one result
// per point, in the same order. NOT cached: the job needs fresh forecasts.
export async function getRainForecasts(points: { lat: number; lon: number }[]): Promise<{ date: string; rainMm: number }[][]> {
  const BATCH = 50; // keep URLs a sensible length
  const results: { date: string; rainMm: number }[][] = [];
  for (let start = 0; start < points.length; start += BATCH) {
    const batch = points.slice(start, start + BATCH);
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${batch.map((p) => p.lat).join(",")}&longitude=${batch.map((p) => p.lon).join(",")}` +
      "&daily=precipitation_sum&timezone=Asia%2FKathmandu&forecast_days=2";
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error(`Weather request failed with status ${response.status}`);
    const data = (await response.json()) as RainResponse | RainResponse[];
    // One point → a single object; several → an array. Normalise.
    for (const item of Array.isArray(data) ? data : [data]) {
      results.push(item.daily.time.map((date, i) => ({ date, rainMm: item.daily.precipitation_sum[i] ?? 0 })));
    }
  }
  return results;
}

type RainResponse = { daily: { time: string[]; precipitation_sum: (number | null)[] } };
