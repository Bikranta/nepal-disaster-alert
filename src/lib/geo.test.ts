// =====================================================================
// UNIT TESTS for geo.ts. Run them with:   npm test
//
// Vitest finds every file ending in ".test.ts" and runs it.
//   describe("name", ...)  → a GROUP of related tests
//   it("does X", ...)      → ONE test: a sentence describing behavior
//   expect(actual).toBe(expected) → the check. If it's wrong, the test FAILS.
//
// Each test follows the same 3 steps, called ARRANGE / ACT / ASSERT:
//   prepare the input → call the function → check the result.
// =====================================================================

import { describe, expect, it } from "vitest";
import { distanceKm, parseCoordinate } from "@/lib/geo";

describe("distanceKm", () => {
  it("is 0 between a place and itself", () => {
    expect(distanceKm(27.7, 85.3, 27.7, 85.3)).toBe(0);
  });

  it("measures Kathmandu to Pokhara as about 140 km", () => {
    const km = distanceKm(27.7172, 85.324, 28.2096, 83.9856);
    // Decimals are never exact in computers (0.1 + 0.2 = 0.30000000000000004!),
    // so for real-world numbers we check a RANGE, not one exact value.
    expect(km).toBeGreaterThan(135);
    expect(km).toBeLessThan(150);
  });

  it("gives the same distance in both directions", () => {
    const there = distanceKm(26.8, 87.3, 28.2, 83.9);
    const back = distanceKm(28.2, 83.9, 26.8, 87.3);
    expect(there).toBeCloseTo(back);
  });
});

describe("parseCoordinate", () => {
  // The HAPPY PATH: normal, valid input.
  it("turns valid text into a number", () => {
    expect(parseCoordinate("26.8", 90)).toBe(26.8);
    expect(parseCoordinate("-74.0", 180)).toBe(-74);
  });

  // EDGE CASES: the boundaries, where bugs love to hide.
  it("accepts 0 (a real coordinate, even though 0 counts as 'false')", () => {
    expect(parseCoordinate("0", 90)).toBe(0);
  });

  it("accepts the exact limit but nothing beyond it", () => {
    expect(parseCoordinate("90", 90)).toBe(90);
    expect(parseCoordinate("90.1", 90)).toBeNull();
    expect(parseCoordinate("-181", 180)).toBeNull();
  });

  // BAD INPUT: everything someone could type into the URL.
  it("rejects text that isn't a number", () => {
    expect(parseCoordinate("banana", 90)).toBeNull();
    expect(parseCoordinate("Infinity", 90)).toBeNull();
  });

  it("rejects missing values and repeated params", () => {
    expect(parseCoordinate(undefined, 90)).toBeNull();
    expect(parseCoordinate(["26.8", "27.0"], 90)).toBeNull(); // /?lat=26.8&lat=27.0
  });
});
