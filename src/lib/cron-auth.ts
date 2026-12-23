// Shared check for the cron routes: the caller must send
// "Authorization: Bearer <CRON_SECRET>". Constant-time compare so the
// secret can't be guessed byte by byte from response timing.
import { timingSafeEqual } from "node:crypto";

export function isCronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
