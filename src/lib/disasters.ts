// =====================================================================
// RECENT DISASTERS IN NEPAL from GDACS (Global Disaster Alert and
// Coordination System, run by the UN and the European Commission).
// Free, no key. Covers floods, earthquakes, wildfires, droughts,
// cyclones, each with a Green / Orange / Red alert level.
// (We applied for ReliefWeb's news API too; GDACS needs no approval.)
// =====================================================================

import { cacheLife } from "next/cache";

export type AlertLevel = "Green" | "Orange" | "Red";

export type Disaster = {
  id: string;
  type: string;       // "Flood", "Earthquake", …
  icon: string;
  title: string;      // "Flood in Nepal"
  alertLevel: AlertLevel;
  from: string;       // "2026-08-26"
  to: string;
  severity: string | null; // "Magnitude 5.3M, Depth:10km", or null if GDACS has nothing useful
  url: string;        // GDACS report page
};

export type GdacsFeature = {
  properties: {
    eventtype: string;
    eventid: number;
    episodeid: number;
    name: string;
    alertlevel: string;
    fromdate: string;
    todate: string;
    severitydata?: { severitytext?: string };
    url: { report: string };
  };
};

const TYPES: Record<string, { type: string; icon: string }> = {
  EQ: { type: "Earthquake", icon: "🌍" },
  FL: { type: "Flood", icon: "🌊" },
  WF: { type: "Wildfire", icon: "🔥" },
  DR: { type: "Drought", icon: "☀️" },
  TC: { type: "Cyclone", icon: "🌀" },
  VO: { type: "Volcano", icon: "🌋" },
};

// THEIR shape → OUR shape. Exported for unit tests.
export function toDisaster(feature: GdacsFeature): Disaster {
  const p = feature.properties;
  const kind = TYPES[p.eventtype] ?? { type: "Disaster", icon: "⚠️" };
  const alertLevel: AlertLevel = p.alertlevel === "Red" || p.alertlevel === "Orange" ? p.alertlevel : "Green";
  const severityText = p.severitydata?.severitytext?.trim() ?? "";
  return {
    id: `${p.eventtype}-${p.eventid}-${p.episodeid}`,
    type: kind.type,
    icon: kind.icon,
    title: p.name,
    alertLevel,
    from: p.fromdate.slice(0, 10),
    to: p.todate.slice(0, 10),
    // GDACS writes "Magnitude 0" for floods, which means "no data".
    severity: severityText === "" || /^Magnitude 0\b/.test(severityText) ? null : severityText,
    url: p.url.report,
  };
}

// Newest first, keeping one entry per event (GDACS can list an event's
// episodes separately; we keep the latest episode).
export function newestUnique(disasters: Disaster[], limit: number): Disaster[] {
  const byEvent = new Map<string, Disaster>();
  for (const d of disasters) {
    const eventKey = d.id.split("-").slice(0, 2).join("-");
    const existing = byEvent.get(eventKey);
    if (!existing || d.to > existing.to) byEvent.set(eventKey, d);
  }
  return [...byEvent.values()].sort((a, b) => b.from.localeCompare(a.from)).slice(0, limit);
}

export async function getRecentDisasters(limit = 10): Promise<Disaster[]> {
  "use cache";
  cacheLife("hours"); // GDACS updates a few times a day; history barely changes

  // Inside "use cache", the current date is frozen into the cached result,
  // which is fine: it refreshes with the cache every hour or so.
  const today = new Date();
  const twoYearsAgo = new Date(today);
  twoYearsAgo.setFullYear(today.getFullYear() - 2);
  const day = (d: Date) => d.toISOString().slice(0, 10);

  const url =
    "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH" +
    `?country=Nepal&fromdate=${day(twoYearsAgo)}&todate=${day(today)}` +
    "&alertlevel=Green;Orange;Red";

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GDACS request failed with status ${response.status}`);
  }
  const data = (await response.json()) as { features?: GdacsFeature[] };
  return newestUnique((data.features ?? []).map(toDisaster), limit);
}
