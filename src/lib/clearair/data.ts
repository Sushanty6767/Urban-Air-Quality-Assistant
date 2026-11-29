export type AirPoint = { time: string; aqi: number; pm25: number; pm10: number };
export type AirData = {
  city: string;
  aqi: number;
  pm25: number;
  pm10: number;
  temperature: number;
  humidity: number;
  source: string;
  demo: boolean;
  updated: string;
  trend: AirPoint[];
  forecast: AirPoint[];
};
export const categories = [
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
] as const;
export function severity(aqi: number) {
  return (
    categories[
      aqi <= 50 ? 0 : aqi <= 100 ? 1 : aqi <= 200 ? 2 : aqi <= 300 ? 3 : aqi <= 400 ? 4 : 5
    ] ?? "Severe"
  );
}
export function particulateIndex(value: number | null | undefined, pollutant: "pm25" | "pm10") {
  if (value == null) throw new TypeError("Pollutant concentration is required.");
  if (!Number.isFinite(value) || value < 0)
    throw new RangeError("Pollutant concentration must be a finite non-negative number.");
  const bounds =
    pollutant === "pm25" ? [0, 30, 60, 90, 120, 250, 500] : [0, 50, 100, 250, 350, 430, 600];
  const indices = [0, 50, 100, 200, 300, 400, 500];
  for (let i = 1; i < bounds.length; i++) {
    const upper = bounds[i];
    const lower = bounds[i - 1];
    const hi = indices[i];
    const lo = indices[i - 1];
    if (
      upper !== undefined &&
      lower !== undefined &&
      hi !== undefined &&
      lo !== undefined &&
      value <= upper
    )
      return Math.round(lo + ((Math.max(0, value) - lower) / (upper - lower)) * (hi - lo));
  }
  return 500;
}
export function assistantContext(air: AirData, occupation: string) {
  return {
    city: air.city,
    aqi: air.aqi,
    pm25: air.pm25,
    pm10: air.pm10,
    source: air.source,
    occupation,
  };
}
export function demoAir(city = "New Delhi"): AirData {
  const base = city.toLowerCase().includes("mumbai")
    ? 142
    : city.toLowerCase().includes("bengaluru")
      ? 82
      : 286;
  const values = [base + 32, base + 20, base + 8, base - 18, base - 43, base - 35, base - 10, base];
  return {
    city,
    aqi: base,
    pm25: Math.round(base * 0.38),
    pm10: Math.round(base * 0.72),
    temperature: 18,
    humidity: 64,
    source: "Illustrative demo · not current measurements",
    demo: true,
    updated: "Demo snapshot",
    forecast: [],
    trend: values.map((aqi, i) => ({
      time: ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"][i] ?? "",
      aqi,
      pm25: Math.round(aqi * 0.38),
      pm10: Math.round(aqi * 0.72),
    })),
  };
}
export type AlertPreferences = { aqi: boolean; pm25: boolean; weather: boolean; routine: boolean };
export function pollutionNotices(
  current: AirData,
  previous: AirData,
  preferences: AlertPreferences,
): string[] {
  if (current.demo) return [];
  const notices: string[] = [];
  if (preferences.aqi && current.aqi > 200)
    notices.push(`Elevated modelled pollution in ${current.city}. Limit outdoor exertion.`);
  const comparable = !previous.demo && current.city === previous.city;
  if (
    preferences.pm25 &&
    comparable &&
    current.pm25 - previous.pm25 >= 10 &&
    current.pm25 >= previous.pm25 * 1.25
  )
    notices.push(
      "Modelled PM2.5 has risen since your last check. Reduce unnecessary outdoor exposure.",
    );
  if (preferences.weather && current.humidity >= 80 && current.aqi > 200)
    notices.push(
      "High outdoor humidity accompanies elevated pollution. Check local smog advisories.",
    );
  if (preferences.routine && comparable && severity(current.aqi) !== severity(previous.aqi))
    notices.push("Your modelled pollution category changed. Review your daily routine.");
  return notices;
}
export const sustainableActions = [
  {
    id: "transit",
    title: "Choose public transport",
    description: "Replace a 5 km solo petrol-car journey with the metro or bus.",
    co2: 0.7,
    assumption: "5 km × (0.17 kg car − 0.03 kg public transport) per passenger-km",
    icon: "train",
  },
  {
    id: "carpool",
    title: "Share your commute",
    description: "Share a 5 km car journey with one other person.",
    co2: 0.425,
    assumption: "5 km × 0.17 kg/km ÷ 2 occupants saved versus solo driving",
    icon: "car",
  },
  {
    id: "energy",
    title: "Switch off idle appliances",
    description: "Avoid 0.5 kWh of unnecessary electricity today.",
    co2: 0.35,
    assumption: "0.5 kWh × illustrative grid factor of 0.7 kg CO₂/kWh",
    icon: "energy",
  },
  {
    id: "walk",
    title: "Take a low-emission trip",
    description: "Replace a 2 km car trip with walking, only when air quality permits.",
    co2: 0.34,
    assumption: "2 km × 0.17 kg CO₂/km petrol-car estimate",
    icon: "walk",
  },
];
export const indoorTips = [
  {
    title: "Damp-dust, don’t dry-sweep",
    cost: "Free",
    benefit: "A damp cloth traps settled dust instead of stirring it back into the air.",
    limit: "Does not remove gases or fine particles already suspended indoors.",
  },
  {
    title: "Keep smoke out of your home",
    cost: "Free",
    benefit: "Avoid incense, candles, tobacco smoke and open waste burning nearby.",
    limit: "Outdoor pollution can still enter through gaps and doors.",
  },
  {
    title: "Use your kitchen exhaust",
    cost: "Low cost",
    benefit:
      "An externally vented hood reduces cooking particles. Use lids and avoid charring food.",
    limit: "Recirculating hoods remove fewer particles; ventilation can draw in outdoor pollution.",
  },
  {
    title: "Manage moisture",
    cost: "Low cost",
    benefit: "Aim for roughly 40–60% relative humidity to discourage mould and dust mites.",
    limit: "A room hygrometer is needed; outdoor humidity is not your indoor humidity.",
  },
  {
    title: "Choose a correctly sized HEPA purifier",
    cost: "Advanced",
    benefit: "True HEPA filtration captures fine airborne particles. Match CADR to room volume.",
    limit: "Does not remove CO₂; gas removal needs suitable activated carbon. Replace filters.",
  },
  {
    title: "Improve filtration and sealing",
    cost: "Advanced",
    benefit: "Seal unnecessary gaps and use compatible high-efficiency HVAC filters.",
    limit: "Maintain safe fresh-air ventilation and never block combustion-appliance vents.",
  },
];
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | ClearAir AI` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | ClearAir AI` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
