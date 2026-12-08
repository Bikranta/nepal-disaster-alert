// =====================================================================
// 3-DAY FORECAST. One small card per day, and a warning on days with
// heavy rain (flood / landslide risk).
// =====================================================================

import { HEAVY_RAIN_MM, weatherLabel, type DayForecast } from "@/lib/weather";

type Props = {
  days: DayForecast[];
};

// "2026-12-08" → "Tue, Dec 8". Adding "T00:00" makes JavaScript read it
// as a local date instead of shifting it by time zone.
function formatDay(date: string): string {
  return new Date(`${date}T00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function WeatherForecast({ days }: Props) {
  if (days.length === 0) {
    return <p className="text-sm text-zinc-500">No forecast available.</p>;
  }

  return (
    // A grid with 3 equal columns, one per day.
    <ul className="grid grid-cols-3 gap-3">
      {days.map((day) => {
        const { icon, text } = weatherLabel(day.weatherCode);
        const heavyRain = day.rainMm >= HEAVY_RAIN_MM;
        return (
          <li
            key={day.date}
            className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-center ${
              heavyRain ? "border-red-500 bg-red-50 dark:bg-red-950" : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <span className="text-sm font-medium">{formatDay(day.date)}</span>
            <span className="text-3xl" aria-hidden="true">{icon}</span>
            <span className="text-sm">{text}</span>
            <span className="text-sm">
              {Math.round(day.maxTempC)}° / {Math.round(day.minTempC)}°
            </span>
            <span className="text-xs text-zinc-600 dark:text-zinc-400">💧 {day.rainMm.toFixed(0)} mm</span>
            {heavyRain && (
              <span className="text-xs font-semibold text-red-600">⚠️ Heavy rain: flood/landslide risk</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
