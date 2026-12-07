// =====================================================================
// A COMPONENT is a function that returns UI. Its name starts with a
// capital letter so React can tell it apart from plain HTML tags.
//
// PROPS are the inputs to a component, like arguments to a function.
// The page writes   <EarthquakeCard quake={someQuake} />
// and React calls   EarthquakeCard({ quake: someQuake })
// =====================================================================

import type { Earthquake } from "@/lib/earthquakes";

// Describes which props this component accepts.
type Props = {
  quake: Earthquake;
  originLabel: string;
};

// Pick a color by strength. Tailwind class names are just text.
function magnitudeColor(magnitude: number): string {
  if (magnitude >= 6) return "bg-red-600";
  if (magnitude >= 4.5) return "bg-orange-500";
  return "bg-yellow-500";
}

// `{ quake }` unpacks the props object (destructuring, from lesson 2).
export default function EarthquakeCard({ quake, originLabel }: Props) {
  // Show the time in Nepal's time zone, e.g. "Dec 6, 2026, 9:15 PM".
  const when = new Date(quake.time).toLocaleString("en-US", {
    timeZone: "Asia/Kathmandu",
    dateStyle: "medium",
    timeStyle: "short",
  });

  // This HTML-looking syntax is JSX. Anything inside { } is TypeScript.
  // In JSX, `class` is spelled `className`.
  return (
    <li className="flex items-center gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <span
        className={`${magnitudeColor(quake.magnitude)} flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-bold text-white`}
      >
        {quake.magnitude.toFixed(1)}
      </span>
      <div className="flex flex-col">
        <a href={quake.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
          {quake.place}
        </a>
        <span className="text-sm text-zinc-600 dark:text-zinc-400">
          {when} · {quake.distanceKm} km from {originLabel}
        </span>
      </div>
    </li>
  );
}
