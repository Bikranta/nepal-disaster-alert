import { describe, expect, it } from "vitest";
import { cleanName, dedupePlaces, preferExactMatches, type Place } from "@/lib/geocode";

// A TEST HELPER: builds a fake Place so each test only spells out the
// fields it cares about. `...overrides` replaces any default you pass in.
function makePlace(overrides: Partial<Place>): Place {
  return { id: 1, name: "Bandipur", details: "Tanahun District", lat: 27.9, lon: 84.4, ...overrides };
}

describe("cleanName", () => {
  it("strips stray accent marks", () => {
    expect(cleanName("Bandi̇̄pur")).toBe("Bandipur");
  });

  it("leaves normal names alone", () => {
    expect(cleanName("Pokhara")).toBe("Pokhara");
  });
});

describe("dedupePlaces", () => {
  it("removes places that would look identical to the user", () => {
    const places = [
      makePlace({ id: 1, details: "Sindhuli District" }),
      makePlace({ id: 2, details: "Sindhuli District" }), // same label, different id
      makePlace({ id: 3, details: "Tanahun District" }),
    ];
    // .map(p => p.id) lets us compare just the ids: easier to read when it fails.
    expect(dedupePlaces(places).map((p) => p.id)).toEqual([1, 3]);
  });

  it("keeps the first of each duplicate (the best-ranked one)", () => {
    const places = [makePlace({ id: 7 }), makePlace({ id: 8 })];
    expect(dedupePlaces(places)[0].id).toBe(7);
  });

  it("returns an empty list for an empty list", () => {
    expect(dedupePlaces([])).toEqual([]);
  });
});

describe("preferExactMatches", () => {
  // Shared by all 3 tests below, so it lives OUTSIDE any single test.
  const places = [
    makePlace({ id: 1, name: "Dharan" }),
    makePlace({ id: 2, name: "Dharane" }),
    makePlace({ id: 3, name: "Dharandi" }),
  ];

  it("keeps only exact matches when there are some", () => {
    expect(preferExactMatches(places, "Dharan").map((p) => p.id)).toEqual([1]);
  });

  it("uppercase/lowercase doesn't matter", () => {
    const result = preferExactMatches(places, "dharan");
    expect(result.map((p) => p.id)).toEqual([1]);
  });

  it("no exact matches → return all", () => {
    const result = preferExactMatches(places, "Dhar");
    expect(result.map((p) => p.id)).toEqual([1, 2, 3]);
  });
});
