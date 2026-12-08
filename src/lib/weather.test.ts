import { describe, expect, it } from "vitest";
import { weatherLabel } from "@/lib/weather";

describe("weatherLabel", () => {
  it("labels code 0 as Clear", () => {
    expect(weatherLabel(0).text).toBe("Clear");
  });
  

  it("labels code 3 as Partly cloudy", () => {
    expect(weatherLabel(3).text).toBe("Partly cloudy");
  });

  it("labels code 45 as Fog", () => {
    expect(weatherLabel(45).text).toBe("Fog");
  });

  it("labels code 99 as Thunderstorm", () => {
    expect(weatherLabel(99).text).toBe("Thunderstorm");
  });

});
