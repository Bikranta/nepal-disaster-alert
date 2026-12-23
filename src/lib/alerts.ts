// =====================================================================
// ALERT RULES: pure functions (no network, no database), so they're
// easy to unit test. Decides "is this quake worth waking someone up?"
// =====================================================================

// How far away a quake can be and still be worth an alert.
// Bigger quakes are felt much further away, so the radius grows with
// magnitude. Below 4.5 we never alert: those are rarely felt strongly
// and alerting on them would train people to ignore notifications.
export function alertRadiusKm(magnitude: number): number {
  if (magnitude >= 6.5) return 600;
  if (magnitude >= 6) return 400;
  if (magnitude >= 5.5) return 250;
  if (magnitude >= 5) return 150;
  if (magnitude >= 4.5) return 75;
  return 0;
}

// The largest radius any quake can have. Used to fetch candidate quakes
// once, before checking each subscriber.
export const MAX_ALERT_RADIUS_KM = alertRadiusKm(10);

export function shouldAlert(magnitude: number, distanceKm: number): boolean {
  return distanceKm <= alertRadiusKm(magnitude);
}

export function alertMessage(quake: { magnitude: number; place: string }, distanceKm: number, label: string) {
  return {
    title: `M${quake.magnitude.toFixed(1)} earthquake ${distanceKm} km from ${label}`,
    body: quake.place,
  };
}
