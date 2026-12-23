// =====================================================================
// Sending one push message. Server-only: uses the VAPID PRIVATE key.
// VAPID = the keypair that proves to the browser's push service
// (Google, Apple, Mozilla) that a message really comes from us.
// =====================================================================

import { sendNotification, WebPushError, type PushSubscription } from "web-push";

export type PushResult = "sent" | "gone" | "failed";

export async function sendPush(
  subscription: PushSubscription,
  payload: { title: string; body: string; url?: string },
): Promise<PushResult> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("VAPID keys are not configured");

  try {
    await sendNotification(subscription, JSON.stringify(payload), {
      vapidDetails: { subject: "https://nepal-disaster-alert.vercel.app", publicKey, privateKey },
      TTL: 60 * 60, // drop it if the phone is offline for over an hour: old alerts aren't useful
      urgency: "high",
    });
    return "sent";
  } catch (error) {
    // 404/410 = the user unsubscribed or the browser threw the
    // subscription away. Tell the caller so it can delete it.
    if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
      return "gone";
    }
    console.error("Push failed", error);
    return "failed";
  }
}
