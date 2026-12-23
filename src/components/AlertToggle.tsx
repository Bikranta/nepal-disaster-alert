"use client";
// =====================================================================
// "Alert me about earthquakes near <place>" button.
//
// Flow: register the service worker → ask permission → get a push
// subscription from the browser's push service → send it, plus the
// place, to the server (subscribeToAlerts) to store.
// One subscription per browser: subscribing again for a different
// place replaces the old place.
// =====================================================================

import { useEffect, useState } from "react";
import { sendTestAlert, subscribeToAlerts, unsubscribeFromAlerts } from "@/app/actions";

type Props = { lat: number; lon: number; label: string };

type Status =
  | { kind: "loading" }
  | { kind: "unsupported"; reason: string }
  | { kind: "ready"; subscription: PushSubscription | null }
  | { kind: "busy" };

// The VAPID public key is base64url text; the browser wants raw bytes.
function base64UrlToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

const STORAGE_KEY = "alertPlace"; // remembers which place this browser subscribed for

export default function AlertToggle({ lat, lon, label }: Props) {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [subscribedLabel, setSubscribedLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        setStatus({
          kind: "unsupported",
          reason: isIOS
            ? "On iPhone, add this site to your Home Screen (Share → Add to Home Screen), then open it from there to turn on alerts."
            : "This browser doesn't support notifications.",
        });
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      const subscription = await registration.pushManager.getSubscription();
      setSubscribedLabel(subscription ? localStorage.getItem(STORAGE_KEY) : null);
      setStatus({ kind: "ready", subscription });
    }
    init().catch(() => setStatus({ kind: "unsupported", reason: "Notifications couldn't start in this browser." }));
  }, []);

  async function subscribe() {
    setError(null);
    setStatus({ kind: "busy" });
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setError("Notifications are blocked. Allow them in your browser settings to get alerts.");
        setStatus({ kind: "ready", subscription: null });
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true, // required: every push must show a notification
          applicationServerKey: base64UrlToBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        }));
      // toJSON() gives plain data { endpoint, keys }, safe to send to the server.
      const json = subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const result = await subscribeToAlerts({ subscription: json, lat, lon, label });
      if (!result.ok) throw new Error(result.error);
      localStorage.setItem(STORAGE_KEY, label);
      setSubscribedLabel(label);
      setStatus({ kind: "ready", subscription });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      const registration = await navigator.serviceWorker.ready;
      setStatus({ kind: "ready", subscription: await registration.pushManager.getSubscription() });
    }
  }

  async function sendTest(subscription: PushSubscription) {
    setError(null);
    setNotice(null);
    setStatus({ kind: "busy" });
    const result = await sendTestAlert(subscription.endpoint);
    if (result.ok) setNotice("Test alert sent. It should appear in a few seconds.");
    else setError(result.error);
    setStatus({ kind: "ready", subscription });
  }

  async function unsubscribe(subscription: PushSubscription) {
    setError(null);
    setNotice(null);
    setStatus({ kind: "busy" });
    // Tell the server first: if this fails, we keep the subscription and
    // the user can retry, instead of leaving a dead entry on the server.
    const result = await unsubscribeFromAlerts(subscription.endpoint);
    if (!result.ok) {
      setError(result.error);
      setStatus({ kind: "ready", subscription });
      return;
    }
    await subscription.unsubscribe();
    localStorage.removeItem(STORAGE_KEY);
    setSubscribedLabel(null);
    setStatus({ kind: "ready", subscription: null });
  }

  if (status.kind === "loading") return null;
  if (status.kind === "unsupported") {
    return <p className="text-sm text-zinc-600 dark:text-zinc-400">{status.reason}</p>;
  }

  const button = "rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50";
  const busy = status.kind === "busy";
  const subscription = status.kind === "ready" ? status.subscription : null;
  const subscribedHere = subscription !== null && subscribedLabel === label;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      {subscribedHere ? (
        <p className="text-sm">🔔 You&apos;ll get earthquake and heavy-rain alerts for {label}.</p>
      ) : subscription && subscribedLabel ? (
        <p className="text-sm">🔔 Alerts are on for {subscribedLabel}.</p>
      ) : (
        <p className="text-sm">Get a notification when a strong earthquake (magnitude 4.5+) hits or heavy rain (50 mm+) is forecast near {label}.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {!subscribedHere && (
          <button onClick={subscribe} disabled={busy} className={`${button} bg-red-600 text-white hover:bg-red-700`}>
            {subscription && subscribedLabel ? `Switch alerts to ${label}` : `Alert me about ${label}`}
          </button>
        )}
        {subscription && (
          <button
            onClick={() => sendTest(subscription)}
            disabled={busy}
            className={`${button} border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900`}
          >
            Send test alert
          </button>
        )}
        {subscription && (
          <button
            onClick={() => unsubscribe(subscription)}
            disabled={busy}
            className={`${button} border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900`}
          >
            Turn off alerts
          </button>
        )}
      </div>
      {notice && <p className="text-sm text-green-700 dark:text-green-500">{notice}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
