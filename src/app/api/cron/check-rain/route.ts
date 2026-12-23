// =====================================================================
// POST /api/cron/check-rain
// Called twice a day (6 am and 6 pm Nepal time) by a GitHub Action.
// Fetches today + tomorrow's rain for every subscriber's place and
// alerts anyone facing 50 mm+ (flood/landslide risk).
// =====================================================================

import { isCronAuthorized } from "@/lib/cron-auth";
import { sendPush } from "@/lib/push";
import { gridKey, heavyRainDay, rainAlertMessage } from "@/lib/rain-alerts";
import { allSubscribers, markRainAlerted, removeSubscriber, type Subscriber } from "@/lib/subscriptions";
import { getRainForecasts } from "@/lib/weather";

export async function POST(request: Request) {
  if (!isCronAuthorized(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const subscribers = await allSubscribers();

  // Group subscribers by ~11 km grid cell: one forecast per cell.
  const cells = new Map<string, { lat: number; lon: number; subscribers: Subscriber[] }>();
  for (const sub of subscribers) {
    const key = gridKey(sub.lat, sub.lon);
    const cell = cells.get(key) ?? { lat: Number(sub.lat.toFixed(1)), lon: Number(sub.lon.toFixed(1)), subscribers: [] };
    cell.subscribers.push(sub);
    cells.set(key, cell);
  }
  const cellList = [...cells.values()];
  const forecasts = await getRainForecasts(cellList);

  const summary = { subscribers: subscribers.length, forecasts: cellList.length, alerted: 0, sent: 0, removed: 0, failed: 0 };

  await Promise.all(
    cellList.map(async (cell, i) => {
      const heavy = heavyRainDay(forecasts[i] ?? []);
      if (heavy === null) return;
      for (const sub of cell.subscribers) {
        if (!(await markRainAlerted(sub.subscription.endpoint, heavy.day.date))) continue;
        summary.alerted++;
        const message = rainAlertMessage(sub.label, heavy.day.rainMm, heavy.when);
        const result = await sendPush(sub.subscription, { ...message, url: `/?place=${encodeURIComponent(sub.label)}` });
        if (result === "sent") summary.sent++;
        else if (result === "gone") {
          summary.removed++;
          await removeSubscriber(sub.subscription.endpoint);
        } else summary.failed++;
      }
    }),
  );

  return Response.json(summary);
}
