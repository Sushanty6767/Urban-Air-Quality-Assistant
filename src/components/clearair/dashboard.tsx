import { Link } from "@tanstack/react-router";
import {
  Wind,
  Droplets,
  Thermometer,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  TriangleAlert,
  House,
  Sun,
  Leaf,
  Check,
  RefreshCw,
  Info,
  CloudSun,
  MessageCircle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAir } from "@/lib/clearair/context";
import { severity } from "@/lib/clearair/data";
import { Button } from "@/components/ui/button";
import { PageHeading } from "./shell";
import garden from "@/assets/lodhi-gardens.jpg";
import { useState } from "react";
export function TrendChart({ metric = "aqi" }: { metric?: "aqi" | "pm25" | "pm10" }) {
  const { air } = useAir();
  return (
    <div className="h-52 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={air.trend} margin={{ top: 12, right: 8, bottom: 0, left: -23 }}>
          <defs>
            <linearGradient id={`air-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.14} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="time"
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey={metric}
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill={`url(#air-${metric})`}
            name={
              metric === "aqi" ? "Indicative AQI" : `${metric === "pm25" ? "PM2.5" : "PM10"} µg/m³`
            }
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Dashboard() {
  const { air, refresh, loading, actions } = useAir();
  const category = severity(air.aqi);
  const [metric, setMetric] = useState<"aqi" | "pm25" | "pm10">("aqi");
  const savings = actions.reduce((s, a) => s + a.co2_kg, 0);
  const [done, setDone] = useState<string[]>([]);
  return (
    <>
      <PageHeading
        title="A clearer picture of your day."
        description="Know your air. Protect your people. Make every breath count."
        action={
          <div className="page-date text-xs text-muted-foreground flex items-center gap-2">
            <CalendarIcon />
            {new Date().toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </div>
        }
      />
      <div className="notice">
        <TriangleAlert size={18} className="text-moderate shrink-0 mt-0.5" />
        <div className="flex-1">
          <span className="font-semibold">
            {air.aqi > 200
              ? "A little extra care goes a long way today."
              : "Stay aware of the air around you."}
          </span>
          <span className="text-muted-foreground ml-1">
            {air.aqi > 200
              ? "Limit outdoor exertion and take extra precautions for sensitive family members."
              : "Check local conditions before planning outdoor activities."}
          </span>
        </div>
        <Button variant="link" size="sm" asChild className="h-auto p-0">
          <Link to="/routine">
            View my routine <ArrowRight size={13} />
          </Link>
        </Button>
      </div>
      <div className="metric-grid">
        {[
          {
            label: "Fine particles · PM2.5",
            value: air.pm25,
            unit: "µg/m³",
            icon: Wind,
            sub: "Fine particles can reach deep into lungs",
            tone: "text-poor",
          },
          {
            label: "Coarse particles · PM10",
            value: air.pm10,
            unit: "µg/m³",
            icon: Wind,
            sub: "Dust and other airborne particles",
            tone: "text-moderate",
          },
          {
            label: "Temperature",
            value: air.temperature,
            unit: "°C",
            icon: Thermometer,
            sub: air.demo ? "Illustrative winter conditions" : "Current modelled weather",
            tone: "text-sky",
          },
          {
            label: "Relative humidity",
            value: air.humidity,
            unit: "%",
            icon: Droplets,
            sub: "Outdoor humidity · not indoor readings",
            tone: "text-primary",
          },
        ].map((m) => (
          <div className="panel" key={m.label}>
            <div className="flex items-center justify-between">
              <span className="metric-label">{m.label}</span>
              <m.icon size={17} className={m.tone} />
            </div>
            <div className="metric-value">
              {m.value}
              <span className="text-sm font-normal text-muted-foreground ml-2">{m.unit}</span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">{m.sub}</p>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-title">
              <h2>Air quality around you</h2>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-moderate" />
                {air.demo ? "DEMO DATA" : "MODELLED DATA"}
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label="Refresh air quality"
                  disabled={loading}
                  onClick={() => void refresh()}
                >
                  <RefreshCw className={loading ? "animate-spin" : ""} size={12} />
                </Button>
              </span>
            </div>
            <div className="aqi-layout">
              <div className={`aqi-ring severity-${category.toLowerCase().replaceAll(" ", "-")}`}>
                <span className="text-[10px] text-muted-foreground mb-1">AIR QUALITY INDEX</span>
                <strong className={`severity-${category.toLowerCase().replaceAll(" ", "-")}`}>
                  {air.aqi}
                </strong>
                <span className="text-xs text-muted-foreground mt-2">{category}</span>
              </div>
              <div>
                <span
                  className={`status-tag severity-${category.toLowerCase().replaceAll(" ", "-")}`}
                >
                  {category}
                </span>
                <h3 className="text-lg font-semibold mt-3">
                  {air.aqi > 200 ? "Make indoors your happy place." : "Plan your day with care."}
                </h3>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed max-w-xs">
                  {air.aqi > 200
                    ? "Air pollution may affect everyone, especially children, older adults and people with respiratory sensitivities."
                    : "Local air conditions may change. Check verified station readings before extended outdoor activity."}
                </p>
                <Button variant="link" size="sm" asChild className="px-0 mt-2">
                  <Link to="/assistant">
                    Ask ClearAir Assistant <ArrowUpRight size={13} />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="aqi-scale">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="flex justify-between text-[8px] text-muted-foreground mt-2">
              <span>Good</span>
              <span>Satisfactory</span>
              <span>Moderate</span>
              <span>Poor</span>
              <span>Very poor</span>
              <span>Severe</span>
            </div>
            <div className="flex items-start gap-1.5 text-[9px] text-muted-foreground border-t border-border mt-4 pt-3">
              <Info size={12} className="shrink-0" />
              {air.source}
            </div>
          </section>
          <section className="panel">
            <div className="panel-title">
              <div>
                <h2>Today’s air quality trend</h2>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {air.demo
                    ? "Illustrative day · not a measured trend"
                    : "Last 24 hours · modelled concentrations"}
                </p>
              </div>
              <div className="flex bg-muted rounded p-0.5">
                {(["aqi", "pm25", "pm10"] as const).map((m) => (
                  <Button
                    key={m}
                    variant={metric === m ? "outline" : "ghost"}
                    size="sm"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => setMetric(m)}
                  >
                    {m === "aqi" ? "AQI" : m === "pm25" ? "PM2.5" : "PM10"}
                  </Button>
                ))}
              </div>
            </div>
            <TrendChart metric={metric} />
            <div className="flex items-center gap-2 text-[10px] mt-3 text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" />
              {metric === "aqi" ? "Indicative PM-based AQI" : "Concentration in µg/m³"}
              <span className="ml-auto">{air.demo ? "Demo snapshot" : "Open-Meteo / CAMS"}</span>
            </div>
          </section>
          <div className="nature-strip">
            <img
              src={garden}
              alt="Green lawns and historic architecture in Lodhi Gardens, New Delhi"
              width={1536}
              height={768}
            />
            <div className="nature-copy">
              <p className="text-[9px] uppercase font-semibold !mt-0">FOR A HEALTHIER TOMORROW</p>
              <h2 className="mt-2">Cleaner air starts with small choices.</h2>
              <Button variant="secondary" size="sm" asChild className="mt-3 h-7 text-[10px]">
                <Link to="/sustainable">
                  Explore sustainable living <ArrowUpRight size={12} />
                </Link>
              </Button>
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <section className="panel soft-green">
            <div className="panel-title">
              <h2 className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-primary" />
                Your daily care checklist
              </h2>
              <Info size={14} className="text-muted-foreground" />
            </div>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-bold text-primary">
                {Math.round((done.length / 3) * 100)}
              </span>
              <span className="text-sm text-muted-foreground mb-1">/ 100</span>
              <span className="text-[10px] text-primary ml-auto mb-1">Care progress</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 mb-4">
              Self-reported habits, not a medical safety score.
            </p>
            <div className="progress-track">
              <progress value={done.length} max={3} />
            </div>
            <p className="text-[10px] text-muted-foreground mt-3">
              {done.length} of 3 protective actions completed
            </p>
          </section>
          <section className="panel">
            <div className="panel-title">
              <h2>Little actions for today</h2>
              <Sun size={17} className="text-moderate" />
            </div>
            {[
              {
                id: "mask",
                icon: ShieldCheck,
                title: "Wear a well-fitted N95 outdoors",
                desc: "Reduce particle exposure during essential trips.",
              },
              {
                id: "windows",
                icon: House,
                title: "Keep outdoor pollution outside",
                desc: "Close windows during pollution peaks; ventilate when readings improve.",
              },
              {
                id: "exercise",
                icon: Sun,
                title: "Bring your workout indoors",
                desc: "Avoid strenuous outdoor exercise when pollution is high.",
              },
            ].map((a) => (
              <div className="action-row" key={a.id}>
                <span className="icon-tile">
                  <a.icon size={17} />
                </span>
                <div className="flex-1">
                  <h3>{a.title}</h3>
                  <p>{a.desc}</p>
                </div>
                <Button
                  size="icon"
                  variant={done.includes(a.id) ? "secondary" : "ghost"}
                  className="size-6"
                  aria-label={`Mark ${a.title} ${done.includes(a.id) ? "incomplete" : "complete"}`}
                  onClick={() =>
                    setDone((prev) =>
                      prev.includes(a.id) ? prev.filter((d) => d !== a.id) : [...prev, a.id],
                    )
                  }
                >
                  <Check size={13} />
                </Button>
              </div>
            ))}
            <Button variant="link" size="sm" asChild className="px-0 text-xs mt-2">
              <Link to="/routine">
                See your daily routine <ArrowRight size={13} />
              </Link>
            </Button>
          </section>
          <section className="panel soft-blue">
            <div className="panel-title">
              <h2 className="flex items-center gap-2">
                <Wind size={18} className="text-primary" />A little guidance, just for you
              </h2>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              “How can I protect my family from today’s pollution?”
            </p>
            <Button variant="default" size="sm" asChild className="w-full mt-4">
              <Link to="/assistant">
                <MessageCircle size={15} />
                Talk to ClearAir Assistant <ArrowUpRight size={13} />
              </Link>
            </Button>
          </section>
          <section className="panel">
            <div className="panel-title">
              <h2>Your greener footprint</h2>
              <Leaf size={18} className="text-primary" />
            </div>
            <span className="text-3xl font-bold">
              {savings.toFixed(1)}
              <span className="text-xs font-normal text-muted-foreground ml-2">kg CO₂</span>
            </span>
            <p className="text-[10px] text-muted-foreground mt-2">
              Estimated savings from {actions.length} recorded actions
            </p>
            <Button variant="link" size="sm" asChild className="px-0 mt-3">
              <Link to="/impact">
                View your impact <ArrowUpRight size={13} />
              </Link>
            </Button>
          </section>
          <div className="text-[11px] text-muted-foreground flex items-start gap-2 px-1">
            <CloudSun size={18} className="shrink-0 text-sky" />
            <div>
              <strong className="text-foreground">The next 12 hours</strong>
              {air.forecast.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mt-3 mb-2">
                  {air.forecast.map((p) => (
                    <div key={p.time}>
                      <span className="text-[9px] block">{p.time}</span>
                      <strong
                        className={`severity-${severity(p.aqi).toLowerCase().replaceAll(" ", "-")}`}
                      >
                        {p.aqi}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-1 leading-relaxed">
                {air.forecast.length > 0
                  ? "Modelled PM-based forecast, not official AQI. Safe outdoor windows cannot be confirmed."
                  : "No verified local forecast available. Safe outdoor windows cannot be confirmed."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
function CalendarIcon() {
  return <Sun size={14} />;
}
