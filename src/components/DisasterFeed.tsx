// Recent disasters across Nepal (not just near the chosen place).
import type { AlertLevel, Disaster } from "@/lib/disasters";

const LEVEL_STYLES: Record<AlertLevel, string> = {
  Red: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  Orange: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
  Green: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
};

// GDACS levels describe expected humanitarian impact, so say that.
// ("Green alert" reads like "all clear", which it isn't.)
const LEVEL_LABELS: Record<AlertLevel, string> = { Red: "High impact", Orange: "Medium impact", Green: "Low impact" };

// Show "26 Aug 2026", or "26 Aug – 1 Sep 2026" for multi-day events.
function formatRange(from: string, to: string): string {
  const fmt = (iso: string, withYear: boolean) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    });
  return from === to ? fmt(from, true) : `${fmt(from, from.slice(0, 4) !== to.slice(0, 4))} – ${fmt(to, true)}`;
}

export default function DisasterFeed({ disasters }: { disasters: Disaster[] }) {
  if (disasters.length === 0) {
    return <p>No disasters recorded for Nepal in the last two years.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {disasters.map((d) => (
        <li key={d.id} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <a href={d.url} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-1 hover:underline">
            <div className="flex items-center gap-2">
              <span aria-hidden>{d.icon}</span>
              <span className="font-medium">{d.title}</span>
              <span className={`ml-auto rounded px-2 py-0.5 text-xs font-medium ${LEVEL_STYLES[d.alertLevel]}`}>
                {LEVEL_LABELS[d.alertLevel]}
              </span>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {formatRange(d.from, d.to)}
              {d.severity && ` · ${d.severity}`}
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}
