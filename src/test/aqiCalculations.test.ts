import { describe, expect, it } from "vitest";
import { particulateIndex, severity } from "@/lib/clearair/data";

describe("indicative particulate AQI calculations", () => {
  it.each([
    ["PM2.5", "pm25", [0, 30, 60, 90, 120, 250, 500]],
    ["PM10", "pm10", [0, 50, 100, 250, 350, 430, 600]],
  ] as const)("maps %s breakpoints to the expected index", (_name, pollutant, bounds) => {
    const expected = [0, 50, 100, 200, 300, 400, 500];

    bounds.forEach((value, index) => {
      expect(particulateIndex(value, pollutant)).toBe(expected[index]);
    });
  });

  it.each([
    ["pm25", [0, 30.6, 60.3, 90.3, 121, 500]],
    ["pm10", [0, 50.6, 101, 251, 351, 600]],
  ] as const)("categorizes %s readings across all Indian AQI bands", (pollutant, values) => {
    expect(values.map((value) => severity(particulateIndex(value, pollutant)))).toEqual([
      "Good",
      "Satisfactory",
      "Moderate",
      "Poor",
      "Very Poor",
      "Severe",
    ]);
  });

  it.each(["pm25", "pm10"] as const)("returns zero for a zero %s concentration", (pollutant) => {
    expect(particulateIndex(0, pollutant)).toBe(0);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "rejects invalid pollutant concentrations (%s)",
    (value) => {
      expect(() => particulateIndex(value, "pm25")).toThrow(RangeError);
      expect(() => particulateIndex(value, "pm10")).toThrow(RangeError);
    },
  );

  it.each([null, undefined])("rejects a missing pollutant concentration (%s)", (value) => {
    expect(() => particulateIndex(value, "pm25")).toThrow(TypeError);
    expect(() => particulateIndex(value, "pm10")).toThrow(TypeError);
  });
});
