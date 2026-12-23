// =====================================================================
// POST /api/cron/check-quakes
// Called every 10 minutes by a scheduled GitHub Action. Looks for new
// quakes and pushes an alert to every subscriber close enough to one.
//
// Protected by a shared secret (CRON_SECRET), otherwise anyone could
// call it. Constant-time compare so the secret can't be guessed byte by
// byte from response timing.
// =====================================================================

import { timingSafeEqual } from "node:crypto";
import { alertMessage, alertRadiusKm, MAX_ALERT_RADIUS_KM } from "@/lib/alerts";
import { getRecentQuakesNearNepal } from "@/lib/earthquakes";
import { sendPush } from "@/lib/push";
import { markQuakeNotified, removeSubscriber, subscribersNear } from "@/lib/subscriptions";

// Look back further than the 10-minute schedule: GitHub's scheduler can
// run late, and USGS sometimes publishes a quake many minutes after it
// happened. Re-seeing a quake is harmless: markQuakeNotified dedupes.
const LOOKBACK_MS = 2 * 60 * 60 * 1000;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const since = new Date(Date.now() - LOOKBACK_MS);
  // Any point in Nepal is within ~500 km of its centre, and a quake can
  // alert people up to MAX_ALERT_RADIUS_KM away, so search that far.
  const quakes = await getRecentQuakesNearNepal(since, 500 + MAX_ALERT_RADIUS_KM);

  const summary = { checked: quakes.length, alerted: 0, sent: 0, removed: 0, failed: 0 };

  for (const quake of quakes) {
    const radius = alertRadiusKm(quake.magnitude);
    if (radius === 0) continue;
    // Claim the quake BEFORE sending. If sending then crashes, we skip it
    // next run rather than risk spamming everyone twice. For alerts,
    // "at most once" beats "at least once".
    if (!(await markQuakeNotified(quake.id))) continue;
    summary.alerted++;

    const nearby = await subscribersNear(quake.lat, quake.lon, radius);
    const results = await Promise.all(
      nearby.map(async ({ subscriber, distanceKm }) => {
        const message = alertMessage(quake, distanceKm, subscriber.label);
        const result = await sendPush(subscriber.subscription, { ...message, url: quake.url });
        if (result === "gone") await removeSubscriber(subscriber.subscription.endpoint);
        return result;
      }),
    );
    for (const result of results) {
      if (result === "sent") summary.sent++;
      else if (result === "gone") summary.removed++;
      else summary.failed++;
    }
  }

  return Response.json(summary);
}
