import { describe, expect, it } from "vitest";
import { alertMessage, alertRadiusKm, MAX_ALERT_RADIUS_KM, shouldAlert } from "@/lib/alerts";

describe("alertRadiusKm", () => {
  it("never alerts below magnitude 4.5", () => {
    expect(alertRadiusKm(4.4)).toBe(0);
    expect(alertRadiusKm(0)).toBe(0);
  });

  it("grows with magnitude, including at the exact boundaries", () => {
    expect(alertRadiusKm(4.5)).toBe(75);
    expect(alertRadiusKm(5)).toBe(150);
    expect(alertRadiusKm(5.5)).toBe(250);
    expect(alertRadiusKm(6)).toBe(400);
    expect(alertRadiusKm(7.8)).toBe(600); // Gorkha 2015
  });

  it("MAX_ALERT_RADIUS_KM is the biggest radius", () => {
    expect(MAX_ALERT_RADIUS_KM).toBe(600);
  });
});

describe("shouldAlert", () => {
  it("alerts inside the radius and at its edge", () => {
    expect(shouldAlert(5, 100)).toBe(true);
    expect(shouldAlert(5, 150)).toBe(true);
  });

  it("does not alert outside the radius", () => {
    expect(shouldAlert(5, 151)).toBe(false);
    expect(shouldAlert(4.2, 1)).toBe(false);
  });
});

describe("alertMessage", () => {
  it("formats magnitude to one decimal", () => {
    expect(alertMessage({ magnitude: 5, place: "10 km N of Lamjung" }, 42, "Pokhara")).toEqual({
      title: "M5.0 earthquake 42 km from Pokhara",
      body: "10 km N of Lamjung",
    });
  });
});
