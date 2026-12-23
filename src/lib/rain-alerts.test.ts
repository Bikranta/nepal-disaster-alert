import { describe, expect, it } from "vitest";
import { gridKey, heavyRainDay, rainAlertMessage } from "@/lib/rain-alerts";

const day = (date: string, rainMm: number) => ({ date, rainMm });

describe("heavyRainDay", () => {
  it("returns today when today is heavy, even if tomorrow is heavier", () => {
    expect(heavyRainDay([day("2026-07-01", 60), day("2026-07-02", 90)])).toEqual({ day: day("2026-07-01", 60), when: "today" });
  });

  it("returns tomorrow when only tomorrow is heavy", () => {
    expect(heavyRainDay([day("2026-07-01", 10), day("2026-07-02", 50)])).toEqual({ day: day("2026-07-02", 50), when: "tomorrow" });
  });

  it("ignores the day after tomorrow", () => {
    expect(heavyRainDay([day("2026-07-01", 0), day("2026-07-02", 0), day("2026-07-03", 200)])).toBeNull();
  });

  it("returns null just under the threshold and for empty input", () => {
    expect(heavyRainDay([day("2026-07-01", 49.9)])).toBeNull();
    expect(heavyRainDay([])).toBeNull();
  });
});

describe("rainAlertMessage", () => {
  it("rounds the rainfall", () => {
    expect(rainAlertMessage("Dharan", 72.4, "tomorrow").title).toBe("Heavy rain tomorrow in Dharan: 72 mm forecast");
  });
});

describe("gridKey", () => {
  it("puts nearby points in the same cell", () => {
    expect(gridKey(26.812, 87.283)).toBe(gridKey(26.798, 87.25));
    expect(gridKey(26.812, 87.283)).not.toBe(gridKey(27.7, 85.3));
  });
});
