// =====================================================================
// STORAGE for push subscriptions, in Redis (Upstash, via Vercel).
//
// Two keys:
//   sub:geo   a Redis GEO index: member id → (lon, lat). Lets us ask
//             "who lives within X km of this quake?" in one query,
//             instead of looping over every subscriber.
//   sub:data  a hash: member id → the subscription + place label.
// Plus one short-lived key per quake we've already alerted on, so a
// quake that shows up in several cron runs is only sent once.
// =====================================================================

import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import type { PushSubscription } from "web-push";

const GEO_KEY = "sub:geo";
const DATA_KEY = "sub:data";
const NOTIFIED_TTL_SECONDS = 3 * 24 * 60 * 60;

export type Subscriber = {
  subscription: PushSubscription;
  lat: number;
  lon: number;
  label: string;
};

// Created on first use, not at import time, so `next build` works
// even when the Redis env vars aren't set (e.g. in CI).
let client: Redis | null = null;
function redis(): Redis {
  if (client === null) {
    // The Vercel Marketplace integration names them KV_*; Upstash's
    // own dashboard names them UPSTASH_*. Accept either.
    const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) throw new Error("Redis is not configured (missing KV_REST_API_URL / KV_REST_API_TOKEN)");
    client = new Redis({ url, token });
  }
  return client;
}

// The endpoint URL is long and unique per browser. Hash it into a short
// id. The "s_" prefix keeps Upstash from turning an all-digit id into a number.
function idFor(endpoint: string): string {
  return "s_" + createHash("sha256").update(endpoint).digest("hex").slice(0, 32);
}

export async function saveSubscriber(sub: Subscriber): Promise<void> {
  const id = idFor(sub.subscription.endpoint);
  // A pipeline sends both commands in one HTTP request.
  await redis()
    .pipeline()
    .geoadd(GEO_KEY, { longitude: sub.lon, latitude: sub.lat, member: id })
    .hset(DATA_KEY, { [id]: sub })
    .exec();
}

export async function removeSubscriber(endpoint: string): Promise<void> {
  const id = idFor(endpoint);
  // A GEO index is a sorted set under the hood, so ZREM removes from it.
  await redis().pipeline().zrem(GEO_KEY, id).hdel(DATA_KEY, id).exec();
}

// Everyone within `radiusKm` of a point, nearest first, with distance.
export async function subscribersNear(
  lat: number,
  lon: number,
  radiusKm: number,
): Promise<{ subscriber: Subscriber; distanceKm: number }[]> {
  const hits = await redis().geosearch<string>(
    GEO_KEY,
    { type: "FROMLONLAT", coordinate: { lon, lat } },
    { type: "BYRADIUS", radius: radiusKm, radiusType: "KM" },
    "ASC",
    { withDist: true },
  );
  if (hits.length === 0) return [];

  const records = await redis().hmget<Record<string, Subscriber>>(DATA_KEY, ...hits.map((h) => h.member));
  return hits.flatMap((hit) => {
    const subscriber = records?.[hit.member];
    return subscriber ? [{ subscriber, distanceKm: Math.round(Number(hit.dist)) }] : [];
  });
}

// Returns true the FIRST time it's called for a quake id, false after.
// SET ... NX is atomic, so two overlapping cron runs can't both win.
export async function markQuakeNotified(quakeId: string): Promise<boolean> {
  const result = await redis().set(`notified:${quakeId}`, 1, { nx: true, ex: NOTIFIED_TTL_SECONDS });
  return result === "OK";
}

export async function getSubscriber(endpoint: string): Promise<Subscriber | null> {
  return (await redis().hget<Subscriber>(DATA_KEY, idFor(endpoint))) ?? null;
}

// Simple rate limit: true at most once per `seconds` per subscription.
// Stops someone from spamming the test button (or the action behind it).
export async function allowTestAlert(endpoint: string, seconds = 60): Promise<boolean> {
  const result = await redis().set(`test:${idFor(endpoint)}`, 1, { nx: true, ex: seconds });
  return result === "OK";
}

// Every subscriber. Fine for hundreds; at real scale, switch to HSCAN
// (reads in pages) so one huge reply doesn't blow the memory limit.
export async function allSubscribers(): Promise<Subscriber[]> {
  const all = await redis().hgetall<Record<string, Subscriber>>(DATA_KEY);
  return all ? Object.values(all) : [];
}

// At most one rain alert per subscriber per forecast date, even though
// the job runs twice a day.
export async function markRainAlerted(endpoint: string, date: string): Promise<boolean> {
  const result = await redis().set(`rain:${idFor(endpoint)}:${date}`, 1, { nx: true, ex: NOTIFIED_TTL_SECONDS });
  return result === "OK";
}
