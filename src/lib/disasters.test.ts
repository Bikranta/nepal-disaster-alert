import { describe, expect, it } from "vitest";
import { newestUnique, toDisaster, type Disaster, type GdacsFeature } from "@/lib/disasters";

const feature = (overrides: Partial<GdacsFeature["properties"]> = {}): GdacsFeature => ({
  properties: {
    eventtype: "EQ",
    eventid: 1,
    episodeid: 1,
    name: "Earthquake in Nepal",
    alertlevel: "Green",
    fromdate: "2026-11-24T03:12:00",
    todate: "2026-11-24T03:12:00",
    severitydata: { severitytext: "Magnitude 5.3M, Depth:10km" },
    url: { report: "https://www.gdacs.org/report.aspx?eventid=1" },
    ...overrides,
  },
});

describe("toDisaster", () => {
  it("maps an earthquake", () => {
    expect(toDisaster(feature())).toEqual({
      id: "EQ-1-1",
      type: "Earthquake",
      icon: "🌍",
      title: "Earthquake in Nepal",
      alertLevel: "Green",
      from: "2026-11-24",
      to: "2026-11-24",
      severity: "Magnitude 5.3M, Depth:10km",
      url: "https://www.gdacs.org/report.aspx?eventid=1",
    });
  });

  it("hides GDACS's meaningless 'Magnitude 0' for floods", () => {
    const flood = toDisaster(feature({ eventtype: "FL", severitydata: { severitytext: "Magnitude 0 " } }));
    expect(flood.type).toBe("Flood");
    expect(flood.severity).toBeNull();
  });

  it("falls back safely for unknown types and alert levels", () => {
    const d = toDisaster(feature({ eventtype: "XX", alertlevel: "Purple", severitydata: undefined }));
    expect(d.type).toBe("Disaster");
    expect(d.alertLevel).toBe("Green");
    expect(d.severity).toBeNull();
  });
});

describe("newestUnique", () => {
  const d = (id: string, from: string, to = from) => ({ ...toDisaster(feature()), id, from, to }) as Disaster;

  it("sorts newest first and applies the limit", () => {
    const result = newestUnique([d("EQ-1-1", "2025-01-01"), d("FL-2-1", "2026-08-26"), d("WF-3-1", "2026-03-01")], 2);
    expect(result.map((x) => x.id)).toEqual(["FL-2-1", "WF-3-1"]);
  });

  it("keeps only the latest episode of the same event", () => {
    const result = newestUnique([d("FL-2-1", "2026-08-26", "2026-08-28"), d("FL-2-2", "2026-08-26", "2026-09-01")], 10);
    expect(result.map((x) => x.id)).toEqual(["FL-2-2"]);
  });
});
