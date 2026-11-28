import { describe, it, expect } from "vitest";
import {
  severity,
  particulateIndex,
  demoAir,
  sustainableActions,
  pollutionNotices,
} from "@/lib/clearair/data";
describe("Indian pollution categories", () => {
  it("uses Green Good, Yellow Satisfactory, Orange Moderate, Red Poor, Purple Very Poor, Maroon Severe categories", () => {
    expect([50, 100, 200, 300, 400, 500].map(severity)).toEqual([
      "Good",
      "Satisfactory",
      "Moderate",
      "Poor",
      "Very Poor",
      "Severe",
    ]);
    expect([51, 101, 201, 301, 401].map(severity)).toEqual([
      "Satisfactory",
      "Moderate",
      "Poor",
      "Very Poor",
      "Severe",
    ]);
  });
  it("labels fallback readings as demo rather than actual retrieved readings", () => {
    expect(demoAir("Mumbai").demo).toBe(true);
    expect(demoAir("Mumbai").source).toContain("not current measurements");
    expect(demoAir("Mumbai").aqi).toBe(142);
  });
  it("does not send pollution notifications from demo data", () => {
    expect(
      pollutionNotices(demoAir(), demoAir(), {
        aqi: true,
        pm25: true,
        weather: true,
        routine: true,
      }),
    ).toEqual([]);
  });
  it("respects disabled alert preferences when real modelled data arrives", () => {
    const air = { ...demoAir(), demo: false, aqi: 450, humidity: 85 };
    expect(
      pollutionNotices(
        air,
        { ...air, aqi: 180, pm25: 20 },
        { aqi: false, pm25: false, weather: false, routine: false },
      ),
    ).toEqual([]);
  });
  it("notifies about PM2.5 increases only for comparable readings", () => {
    const before = { ...demoAir(), demo: false, pm25: 40 };
    const preferences = { aqi: false, pm25: true, weather: false, routine: false };
    expect(pollutionNotices({ ...before, pm25: 50 }, before, preferences)).toHaveLength(1);
    expect(pollutionNotices({ ...before, pm25: 49 }, before, preferences)).toHaveLength(0);
    expect(
      pollutionNotices({ ...before, city: "Mumbai", pm25: 100 }, before, preferences),
    ).toHaveLength(0);
  });
  it("uses CPCB PM2.5 breakpoints for an indicative index", () => {
    expect(particulateIndex(60, "pm25")).toBe(100);
    expect(particulateIndex(120, "pm25")).toBe(300);
  });
  it("uses CPCB PM10 breakpoints for an indicative index", () => {
    expect(particulateIndex(100, "pm10")).toBe(100);
    expect(particulateIndex(350, "pm10")).toBe(300);
  });
  it("labels estimated carbon savings with assumptions", () => {
    expect(sustainableActions.every((a) => a.assumption.length > 10)).toBe(true);
    expect(sustainableActions.find((a) => a.id === "transit")?.co2).toBe(0.7);
  });
});
