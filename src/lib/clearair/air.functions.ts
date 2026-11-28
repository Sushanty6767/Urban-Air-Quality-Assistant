import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { demoAir, particulateIndex, type AirData } from "./data";
const coordinates = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country_code: z.string().optional(),
      }),
    )
    .optional(),
});
const airSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: z.array(z.number().nullable()),
    pm10: z.array(z.number().nullable()),
  }),
});
const weatherSchema = z.object({
  current: z.object({ temperature_2m: z.number(), relative_humidity_2m: z.number() }),
});
export const getAir = createServerFn({ method: "POST" })
  .validator(z.object({ city: z.string().trim().min(2).max(100) }))
  .handler(async ({ data }): Promise<AirData> => {
    let city = data.city;
    try {
      if (/^\d{6}$/.test(city)) {
        const r = await fetch(`https://api.postalpincode.in/pincode/${city}`);
        const postal = z
          .array(z.object({ PostOffice: z.array(z.object({ District: z.string() })).nullable() }))
          .parse(await r.json());
        city = postal[0]?.PostOffice?.[0]?.District ?? city;
      }
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=8&language=en&format=json`,
      );
      if (!geo.ok) throw new Error("Location provider unavailable");
      const places = coordinates.parse(await geo.json()).results;
      const place = places?.find((p) => p.country_code === "IN") ?? places?.[0];
      if (!place) throw new Error("Location not found. Try a city name.");
      const params = `latitude=${place.latitude}&longitude=${place.longitude}&timezone=Asia%2FKolkata`;
      const [a, w] = await Promise.all([
        fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?${params}&hourly=pm2_5,pm10&past_days=1&forecast_days=2`,
        ),
        fetch(
          `https://api.open-meteo.com/v1/forecast?${params}&current=temperature_2m,relative_humidity_2m`,
        ),
      ]);
      if (!a.ok || !w.ok) throw new Error("Air quality provider unavailable");
      const hourly = airSchema.parse(await a.json()).hourly;
      const weather = weatherSchema.parse(await w.json()).current;
      const now = Date.now() + 330 * 60000;
      let ix = 0;
      hourly.time.forEach((t, i) => {
        if (Date.parse(t + "Z") <= now) ix = i;
      });
      const pm25 = hourly.pm2_5[ix],
        pm10 = hourly.pm10[ix];
      if (pm25 == null || pm10 == null) throw new Error("Missing pollutant data");
      // Indicative PM-based index, not official station AQI: official Indian AQI uses 24-hour means and all available pollutants.
      const points = hourly.time.map((t, index) => {
        const p = hourly.pm2_5[index];
        const q = hourly.pm10[index];
        if (p == null || q == null) return null;
        return {
          time: t.slice(11),
          pm25: p,
          pm10: q,
          aqi: Math.max(particulateIndex(p, "pm25"), particulateIndex(q, "pm10")),
        };
      });
      return {
        city: place.name,
        pm25: Math.round(pm25),
        pm10: Math.round(pm10),
        aqi: Math.max(particulateIndex(pm25, "pm25"), particulateIndex(pm10, "pm10")),
        temperature: Math.round(weather.temperature_2m),
        humidity: weather.relative_humidity_2m,
        source: "Open-Meteo / CAMS · modelled PM-based India index, not official AQI",
        demo: false,
        updated: new Date().toISOString(),
        trend: points.slice(Math.max(0, ix - 23), ix + 1).filter((p) => p !== null),
        forecast: points
          .slice(ix + 1, ix + 13)
          .filter((p) => p !== null)
          .filter((_, i) => i % 3 === 0),
      };
    } catch (error) {
      const demo = demoAir(city);
      return {
        ...demo,
        source: `Demo data · ${error instanceof Error ? error.message : "Live provider unavailable"}`,
      };
    }
  });
