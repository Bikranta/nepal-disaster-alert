// =====================================================================
// SERVER ACTIONS: functions the browser can call directly. Next.js turns
// each export into a hidden POST endpoint, so treat every argument as
// UNTRUSTED input from the internet and validate it.
// =====================================================================
"use server";

import { removeSubscriber, saveSubscriber } from "@/lib/subscriptions";

type Result = { ok: true } | { ok: false; error: string };

type SubscribeInput = {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  lat: number;
  lon: number;
  label: string;
};

const isShortString = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;

function isHttpsUrl(value: unknown): value is string {
  if (!isShortString(value, 1000)) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function subscribeToAlerts(input: SubscribeInput): Promise<Result> {
  const { subscription, lat, lon, label } = input ?? {};
  if (
    !isHttpsUrl(subscription?.endpoint) ||
    !isShortString(subscription?.keys?.p256dh, 200) ||
    !isShortString(subscription?.keys?.auth, 100) ||
    typeof lat !== "number" || Math.abs(lat) > 90 ||
    typeof lon !== "number" || Math.abs(lon) > 180 ||
    !isShortString(label, 100)
  ) {
    return { ok: false, error: "Invalid subscription" };
  }

  try {
    // Copy only the fields we expect, so nothing extra gets stored.
    await saveSubscriber({
      subscription: { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
      lat,
      lon,
      label,
    });
    return { ok: true };
  } catch (error) {
    console.error("subscribeToAlerts failed", error);
    return { ok: false, error: "Couldn't save your alert settings. Please try again later." };
  }
}

export async function unsubscribeFromAlerts(endpoint: string): Promise<Result> {
  if (!isHttpsUrl(endpoint)) return { ok: false, error: "Invalid subscription" };
  try {
    await removeSubscriber(endpoint);
    return { ok: true };
  } catch (error) {
    console.error("unsubscribeFromAlerts failed", error);
    return { ok: false, error: "Couldn't turn off alerts. Please try again later." };
  }
}
