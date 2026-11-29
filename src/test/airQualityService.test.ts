import { afterEach, describe, expect, it, vi } from "vitest";
import { assistantContext, demoAir } from "@/lib/clearair/data";
import { fetchAirData } from "@/lib/clearair/air.functions";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function geocodingResponse(name = "Mumbai") {
  return jsonResponse({
    results: [{ name, latitude: 19.076, longitude: 72.878, country_code: "IN" }],
  });
}

function airResponse(
  pm25: (number | null)[] = [4, 35.6, 80],
  pm10: (number | null)[] = [9, 75.2, 110],
) {
  return jsonResponse({
    hourly: {
      time: ["2026-03-01T09:00", "2026-03-01T10:00", "2026-03-01T11:00"],
      pm2_5: pm25,
      pm10,
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Open-Meteo air quality service", () => {
  it("looks up the city and parses air quality and current weather", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-01T04:30:00.000Z"));
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(geocodingResponse())
      .mockResolvedValueOnce(airResponse())
      .mockResolvedValueOnce(
        jsonResponse({ current: { temperature_2m: 22.6, relative_humidity_2m: 72 } }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const air = await fetchAirData("Mumbai");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("name=Mumbai");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("hourly=pm2_5,pm10");
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("current=temperature_2m");
    expect(air).toMatchObject({
      city: "Mumbai",
      pm25: 36,
      pm10: 75,
      aqi: 75,
      temperature: 23,
      humidity: 72,
      demo: false,
    });
    expect(air.source).toContain("modelled PM-based India index");
    expect(air.trend).toHaveLength(2);
    expect(air.forecast).toHaveLength(1);
  });

  it("returns the same labeled demo fallback when the provider request fails", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 503));
    vi.stubGlobal("fetch", fetchMock);

    const first = await fetchAirData("Mumbai");
    const second = await fetchAirData("Mumbai");

    expect(first).toMatchObject({
      ...demoAir("Mumbai"),
      source: expect.stringContaining("Location provider unavailable"),
    });
    expect(second).toMatchObject({
      city: first.city,
      aqi: first.aqi,
      pm25: first.pm25,
      pm10: first.pm10,
      demo: true,
      updated: "Demo snapshot",
    });
  });

  it("falls back to deterministic demo readings when the provider times out", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new Error("Request timed out")));

    const air = await fetchAirData("Bengaluru");

    expect(air).toMatchObject({
      ...demoAir("Bengaluru"),
      source: expect.stringContaining("Request timed out"),
    });
  });

  it("falls back when provider data is malformed or missing pollutant values", async () => {
    const malformedFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(geocodingResponse("Bengaluru"))
      .mockResolvedValueOnce(jsonResponse({ hourly: { pm2_5: [] } }))
      .mockResolvedValueOnce(
        jsonResponse({ current: { temperature_2m: 24, relative_humidity_2m: 60 } }),
      );
    vi.stubGlobal("fetch", malformedFetch);

    const malformed = await fetchAirData("Bengaluru");
    expect(malformed.demo).toBe(true);
    expect(malformed.source).toContain("Demo data");

    const missingFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(geocodingResponse("Mumbai"))
      .mockResolvedValueOnce(airResponse([4, 35.6, null]))
      .mockResolvedValueOnce(
        jsonResponse({ current: { temperature_2m: 24, relative_humidity_2m: 60 } }),
      );
    vi.stubGlobal("fetch", missingFetch);

    const missing = await fetchAirData("Mumbai");
    expect(missing.demo).toBe(true);
    expect(missing.source).toContain("Missing pollutant data");
    expect(missing.aqi).toBe(demoAir("Mumbai").aqi);
  });

  it("formats city, indicative AQI, both pollutants, and lifestyle in assistant context", () => {
    expect(assistantContext(demoAir("Mumbai"), "Student")).toEqual({
      city: "Mumbai",
      aqi: 142,
      pm25: 54,
      pm10: 102,
      source: "Illustrative demo · not current measurements",
      occupation: "Student",
    });
  });
});
