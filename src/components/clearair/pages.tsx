import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  House,
  Leaf,
  Wind,
  Sun,
  RefreshCw,
  Save,
  TrainFront,
  Car,
  Zap,
  Footprints,
  Plus,
  Trash2,
  Users,
  ShieldCheck,
  Info,
  Bell,
  CloudSun,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MessageResponse } from "@/components/ai-elements/message";
import { PageHeading } from "./shell";
import { TrendChart } from "./dashboard";
import { useAir } from "@/lib/clearair/context";
import { indoorTips, sustainableActions } from "@/lib/clearair/data";
import { generateRoutine } from "@/lib/clearair/ai.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
export function OccupationSelect() {
  const { occupation, setOccupation } = useAir();
  return (
    <Select value={occupation} onValueChange={setOccupation}>
      <SelectTrigger className="w-full" aria-label="Your lifestyle">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {["Office worker", "Student", "Parent", "Older adult"].map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function RoutinePage() {
  const { air, user, occupation } = useAir();
  const generate = useServerFn(generateRoutine);
  const [notes, setNotes] = useState("");
  const [routine, setRoutine] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<{ id: string; content: string; created_at: string }[]>([]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase
      .from("air_routines")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) toast.error("Saved routines could not be loaded.");
        else setSaved(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [user]);
  async function build() {
    if (!user) {
      toast.info("Sign in to generate your personalized AI routine.");
      return;
    }
    setBusy(true);
    try {
      setRoutine(
        await generate({
          data: { city: air.city, aqi: air.aqi, demo: air.demo, occupation, notes },
        }),
      );
    } catch {
      toast.error("Your routine could not be generated. Please try again when ready.");
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!user || !routine) return;
    const { data, error } = await supabase
      .from("air_routines")
      .insert({ user_id: user.id, content: routine })
      .select()
      .single();
    if (error) toast.error("Routine could not be saved.");
    else if (data) {
      setSaved((prev) => [data, ...prev]);
      toast.success("Routine saved.");
    }
  }
  return (
    <>
      <PageHeading
        title="A healthier rhythm for your day."
        description="Thoughtful routines that fit your life and the air around you."
      />
      <div className="two-columns">
        <section>
          <h2 className="font-semibold text-lg mb-5">Personalize your routine</h2>
          <div className="space-y-5">
            <div>
              <label className="text-xs font-semibold block mb-2">Your lifestyle</label>
              <OccupationSelect />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-2" htmlFor="routine-notes">
                Activities & preferences
              </label>
              <Textarea
                id="routine-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. School drop-off at 8 AM, a 30-minute commute, indoor evening exercise"
                maxLength={1500}
              />
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <Info size={15} />
              {air.city} · AQI {air.aqi} · {air.demo ? "Demo data" : "Modelled data"}
            </p>
            <Button onClick={() => void build()} disabled={busy}>
              <RefreshCw className={busy ? "animate-spin" : ""} />
              {busy
                ? "Creating your routine…"
                : routine
                  ? "Regenerate routine"
                  : "Generate my routine"}
            </Button>
            {!user && (
              <Button variant="link" asChild>
                <Link to="/auth">Sign in to generate</Link>
              </Button>
            )}
          </div>
          <h2 className="font-semibold text-lg mt-10 mb-4">Saved routines</h2>
          {saved.length === 0 ? (
            <p className="text-sm text-muted-foreground">No saved routines yet.</p>
          ) : (
            saved.map((r) => (
              <Button
                key={r.id}
                variant="outline"
                className="w-full justify-between mb-2"
                onClick={() => setRoutine(r.content)}
              >
                Routine · {new Date(r.created_at).toLocaleDateString("en-IN")}
                <ArrowUpRight />
              </Button>
            ))
          )}
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>{routine ? "Your AI-generated routine" : "Your everyday foundations"}</h2>
            {routine && (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}>
                  {editing ? "Done" : "Customize"}
                </Button>
                <Button size="sm" onClick={() => void save()}>
                  <Save />
                  Save
                </Button>
              </div>
            )}
          </div>
          {routine ? (
            editing ? (
              <Textarea
                className="min-h-96"
                value={routine}
                onChange={(e) => setRoutine(e.target.value)}
              />
            ) : (
              <MessageResponse>{routine}</MessageResponse>
            )
          ) : (
            <div>
              {[
                {
                  title: "Morning",
                  icon: Sun,
                  body: "Check verified AQI before leaving. On polluted days, keep exercise indoors and use a well-fitted N95 for essential outdoor trips.",
                },
                {
                  title: "Afternoon",
                  icon: TrainFront,
                  body: "Reduce time near busy roads. Prefer public transport or carpooling. Avoid unnecessary outdoor exertion.",
                },
                {
                  title: "Evening",
                  icon: House,
                  body: "Damp-dust surfaces, avoid incense and smoke, and ventilate only when outdoor conditions improve.",
                },
              ].map((p) => (
                <div className="action-row" key={p.title}>
                  <span className="icon-tile">
                    <p.icon size={18} />
                  </span>
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.body}</p>
                  </div>
                </div>
              ))}
              <p className="text-[10px] text-muted-foreground mt-5">
                General guidance · not an AI-generated or medical plan
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
export function IndoorPage() {
  const { air } = useAir();
  const [category, setCategory] = useState("low");
  return (
    <>
      <PageHeading
        title="Make home your clean-air haven."
        description="Practical ways to reduce indoor pollution, whatever your budget."
      />
      <div className="notice mb-6">
        <House size={19} className="text-primary shrink-0" />
        <div>
          <strong>Window-opening guidance</strong>
          <p className="text-muted-foreground mt-1">
            {air.aqi > 100
              ? "Outdoor pollution is elevated. Keep windows closed during peaks, and use kitchen exhaust for cooking."
              : "Check local outdoor readings before ventilating briefly."}{" "}
            Never seal rooms with unvented combustion appliances. Indoor CO₂ and pollutant levels
            are not measured here.
          </p>
        </div>
      </div>
      <div className="flex gap-2 mb-6">
        <Button
          variant={category === "low" ? "default" : "outline"}
          onClick={() => setCategory("low")}
        >
          Free & low-cost
        </Button>
        <Button
          variant={category === "advanced" ? "default" : "outline"}
          onClick={() => setCategory("advanced")}
        >
          Advanced solutions
        </Button>
      </div>
      <div className="two-columns">
        {indoorTips
          .filter((t) => (category === "advanced" ? t.cost === "Advanced" : t.cost !== "Advanced"))
          .map((t) => (
            <article key={t.title} className="panel">
              <div className="flex justify-between">
                <span className="icon-tile">
                  <Wind size={18} />
                </span>
                <span className="text-xs text-primary">{t.cost}</span>
              </div>
              <h2 className="text-lg font-semibold mt-4">{t.title}</h2>
              <p className="text-sm leading-relaxed mt-3">{t.benefit}</p>
              <div className="border-t border-border mt-5 pt-4">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">
                  What to keep in mind
                </span>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{t.limit}</p>
              </div>
            </article>
          ))}
      </div>
    </>
  );
}
const actionIcons = { train: TrainFront, car: Car, energy: Zap, walk: Footprints };
export function SustainablePage() {
  const { logAction, actions, air } = useAir();
  return (
    <>
      <PageHeading
        title="Small choices. A lighter footprint."
        description="Make low-emission habits part of your day, and see your potential impact."
      />
      <div className="notice mb-6">
        <Info size={18} className="shrink-0 text-primary" />
        <p>
          CO₂ savings are illustrative estimates, not verified offsets. Actual impact varies by
          vehicle, occupancy and local electricity mix. Avoid cycling or walking for exercise in
          polluted air.
        </p>
      </div>
      <div className="two-columns">
        {sustainableActions.map((a) => {
          const Icon = actionIcons[a.icon as keyof typeof actionIcons];
          return (
            <article className="panel" key={a.id}>
              <div className="flex items-center justify-between">
                <span className="icon-tile">
                  <Icon size={20} />
                </span>
                <span className="text-primary font-semibold text-sm">
                  ~{a.co2.toFixed(2)} kg CO₂ saved
                </span>
              </div>
              <h2 className="font-semibold text-lg mt-4">{a.title}</h2>
              <p className="text-sm text-muted-foreground mt-2 min-h-10">{a.description}</p>
              <p className="text-[10px] text-muted-foreground my-4 leading-relaxed">
                Estimate: {a.assumption}
              </p>
              <Button
                variant="outline"
                className="w-full"
                disabled={a.id === "walk" && air.aqi > 200}
                onClick={() => void logAction(a.title, a.co2)}
              >
                <Check />
                {a.id === "walk" && air.aqi > 200
                  ? "Choose an indoor alternative today"
                  : "I did this today"}
              </Button>
            </article>
          );
        })}
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-semibold mb-3">More ways to help</h2>
        <p className="text-sm text-muted-foreground leading-7">
          Choose efficient appliances when replacing old ones. Reduce waste, reuse what you have and
          never burn waste outdoors. Electric mobility can reduce local exhaust emissions, though
          total emissions depend on electricity generation.
        </p>
        <p className="text-xs text-primary mt-4">{actions.length} sustainable actions recorded</p>
      </section>
    </>
  );
}
export function ImpactPage() {
  const { actions } = useAir();
  const [period, setPeriod] = useState(7);
  const cutoff = Date.now() - period * 86400000;
  const selected = actions.filter((a) => Date.parse(a.created_at) >= cutoff);
  const grouped = Array.from({ length: period }, (_, i) => {
    const date = new Date(Date.now() - (period - 1 - i) * 86400000).toISOString().slice(0, 10);
    return {
      day: date.slice(5),
      co2: selected.filter((a) => a.created_at.startsWith(date)).reduce((s, a) => s + a.co2_kg, 0),
    };
  });
  return (
    <>
      <PageHeading
        title="Every good choice adds up."
        description="Your air-quality picture and personal sustainability progress."
        action={
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={period === 7 ? "default" : "outline"}
              onClick={() => setPeriod(7)}
            >
              Week
            </Button>
            <Button
              size="sm"
              variant={period === 30 ? "default" : "outline"}
              onClick={() => setPeriod(30)}
            >
              Month
            </Button>
          </div>
        }
      />
      <div className="metric-grid">
        <div className="panel">
          <p className="metric-label">Estimated CO₂ savings</p>
          <div className="metric-value">
            {selected.reduce((s, a) => s + a.co2_kg, 0).toFixed(2)}{" "}
            <span className="text-sm">kg</span>
          </div>
        </div>
        <div className="panel">
          <p className="metric-label">Sustainable actions</p>
          <div className="metric-value">{selected.length}</div>
        </div>
        <div className="panel">
          <p className="metric-label">Active days</p>
          <div className="metric-value">
            {new Set(selected.map((a) => a.created_at.slice(0, 10))).size}
          </div>
        </div>
        <div className="panel">
          <p className="metric-label">Period</p>
          <div className="metric-value">
            {period}
            <span className="text-sm"> days</span>
          </div>
        </div>
      </div>
      <div className="two-columns">
        <section className="panel">
          <div className="panel-title">
            <h2>Air quality trend</h2>
            <span className="text-[10px] text-muted-foreground">Today</span>
          </div>
          <TrendChart />
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>Estimated carbon savings</h2>
            <Leaf size={18} />
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={grouped}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }}
                />
                <Bar
                  dataKey="co2"
                  name="Estimated kg CO₂"
                  fill="var(--primary)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <h2 className="font-semibold text-lg mt-8 mb-4">Your recent actions</h2>
      {selected.length === 0 ? (
        <div className="text-center border-y border-border py-10">
          <Leaf className="mx-auto text-primary mb-3" />
          <p className="text-sm text-muted-foreground">
            Your first sustainable action is a great place to start.
          </p>
          <Button variant="link" asChild className="mt-3">
            <Link to="/sustainable">
              Choose an action <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ) : (
        selected.map((a) => (
          <div className="action-row" key={a.id}>
            <span className="icon-tile">
              <Check size={16} />
            </span>
            <div className="flex-1">
              <h3>{a.action}</h3>
              <p>{new Date(a.created_at).toLocaleDateString("en-IN")}</p>
            </div>
            <span className="text-primary text-xs">~{a.co2_kg.toFixed(2)} kg CO₂</span>
          </div>
        ))
      )}
    </>
  );
}
export function FamilyPage() {
  const { user, household, addMember, removeMember } = useAir();
  const [category, setCategory] = useState("Children");
  const [posts, setPosts] = useState<{ id: string; action: string; created_at: string }[]>([]);
  const [sharing, setSharing] = useState(false);
  useEffect(() => {
    void supabase
      .from("air_community")
      .select("id,action,created_at")
      .eq("is_shared", true)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (error) toast.error("Community actions could not be loaded.");
        else setPosts(data ?? []);
      });
  }, []);
  const advice: Record<string, string> = {
    Children:
      "Keep strenuous play indoors when pollution is high. Minimize time near busy roads. Masks must fit properly and are not appropriate for children under 2.",
    Adults:
      "Limit prolonged outdoor exertion on polluted days. For necessary trips, consider a well-fitted N95.",
    "Older adults":
      "Reduce outdoor exposure and keep prescribed care plans. Seek medical advice for new or worsening symptoms.",
    "Respiratory sensitivities":
      "Follow your clinician’s personalized plan. Keep prescribed medicines accessible; avoid smoke and other triggers.",
  };
  async function share() {
    if (!user) {
      toast.info("Sign in to share an environmental action.");
      return;
    }
    setSharing(true);
    const { data, error } = await supabase
      .from("air_community")
      .insert({
        user_id: user.id,
        action: "I joined the clean-air challenge by avoiding open waste burning.",
        is_shared: true,
      })
      .select("id,action,created_at")
      .single();
    if (error) toast.error("Action could not be shared.");
    else if (data) {
      setPosts((prev) => [data, ...prev]);
      toast.success("Your clean-air action was shared.");
    }
    setSharing(false);
  }
  return (
    <>
      <PageHeading
        title="Better air, together."
        description="Look after the people at home, and make a difference beyond your doorstep."
      />
      <div className="two-columns">
        <section>
          <h2 className="text-lg font-semibold mb-2">Your household</h2>
          <p className="text-xs text-muted-foreground mb-5 flex gap-2">
            <ShieldCheck size={15} />
            These general categories stay private to your account.
          </p>
          <div className="flex gap-2 mb-5">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(advice).map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => void addMember(category)}>
              <Plus />
              Add
            </Button>
          </div>
          {household.length === 0 ? (
            <p className="text-sm text-muted-foreground py-5">No household members added yet.</p>
          ) : (
            household.map((h) => (
              <article className="panel mb-3" key={h.id}>
                <div className="panel-title">
                  <h2 className="flex items-center gap-2">
                    <Users size={17} />
                    {h.category}
                  </h2>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${h.category}`}
                    onClick={() => void removeMember(h.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {advice[h.category]}
                </p>
              </article>
            ))
          )}
        </section>
        <section>
          <h2 className="text-lg font-semibold mb-5">Community clean-air challenge</h2>
          <div className="panel soft-green">
            <Leaf className="text-primary mb-4" />
            <h3 className="text-lg font-semibold">A neighbourhood without burning</h3>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
              Choose safe waste disposal, and encourage your neighbourhood to avoid open waste
              burning.
            </p>
            <Button className="mt-5" disabled={sharing} onClick={() => void share()}>
              <Plus />
              {sharing ? "Sharing…" : "Join & share my action"}
            </Button>
            <p className="text-[10px] text-muted-foreground mt-3">
              Only the environmental action is shared. No names or household categories.
            </p>
          </div>
          <h3 className="font-semibold mt-7 mb-3">Community actions</h3>
          {posts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Be the first to share a clean-air action.
            </p>
          ) : (
            posts.map((p) => (
              <div className="action-row" key={p.id}>
                <span className="icon-tile">
                  <Leaf size={16} />
                </span>
                <div>
                  <h3>Community member</h3>
                  <p>{p.action}</p>
                  <p>{new Date(p.created_at).toLocaleDateString("en-IN")}</p>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}
export function AlertsPage() {
  const { air, alerts, setAlerts, savePreferences } = useAir();
  return (
    <>
      <PageHeading
        title="A heads-up when your air changes."
        description="Choose the alerts that matter to you and your household."
        action={
          <Button onClick={() => void savePreferences()}>
            <Save />
            Save preferences
          </Button>
        }
      />
      <div className="two-columns">
        <section>
          <h2 className="font-semibold text-lg mb-4">Current air-quality notice</h2>
          <div className="panel">
            <span className="status-tag">{air.demo ? "Demo notice" : "Modelled air notice"}</span>
            <h3 className="font-semibold text-lg mt-4">
              {air.aqi > 200
                ? "Elevated pollution in your area"
                : "Stay informed about local conditions"}
            </h3>
            <p className="text-sm text-muted-foreground mt-3">
              {air.city} · indicative AQI {air.aqi}.{" "}
              {air.aqi > 200
                ? "Limit outdoor exertion and protect sensitive family members."
                : "Check verified readings before extended outdoor activity."}
            </p>
            <p className="text-[10px] text-muted-foreground mt-4">{air.source}</p>
          </div>
          <div className="notice mt-5">
            <Info size={18} className="shrink-0" />
            <p>
              Preferences are saved to your account. Alerts currently appear in-app when you refresh
              air data; background push and email delivery are not enabled.
            </p>
          </div>
        </section>
        <section className="panel">
          <h2 className="font-semibold mb-3">Alert preferences</h2>
          {[
            {
              key: "aqi",
              title: "Unhealthy air quality",
              desc: "AQI notices when pollution is elevated.",
              icon: Wind,
            },
            {
              key: "pm25",
              title: "Fine-particle changes",
              desc: "Stay mindful of PM2.5 exposure.",
              icon: Bell,
            },
            {
              key: "weather",
              title: "Weather & smog conditions",
              desc: "Weather conditions that may worsen air quality.",
              icon: CloudSun,
            },
            {
              key: "routine",
              title: "Routine adjustments",
              desc: "Reminders to adapt your daily plans.",
              icon: Sun,
            },
          ].map((a) => (
            <div className="action-row" key={a.key}>
              <span className="icon-tile">
                <a.icon size={17} />
              </span>
              <div className="flex-1">
                <h3>{a.title}</h3>
                <p>{a.desc}</p>
              </div>
              <Switch
                aria-label={a.title}
                checked={alerts[a.key as keyof typeof alerts]}
                onCheckedChange={(v) => setAlerts({ ...alerts, [a.key]: v })}
              />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
export function SettingsPage() {
  const { air, user, savePreferences, dark, setDark } = useAir();
  return (
    <>
      <PageHeading
        title="Your air. Your preferences."
        description="Make ClearAir feel a little more like you."
      />
      <div className="max-w-2xl space-y-7">
        <section className="border-b border-border pb-6">
          <h2 className="font-semibold text-lg mb-5">Lifestyle & location</h2>
          <label className="text-xs font-semibold block mb-2">Daily lifestyle</label>
          <OccupationSelect />
          <p className="text-sm text-muted-foreground mt-4">
            Current location: {air.city}. Change it using the location selector above.
          </p>
        </section>
        <section className="flex justify-between border-b border-border pb-6">
          <div>
            <h2 className="font-semibold">Dark appearance</h2>
            <p className="text-xs text-muted-foreground mt-2">A softer view for the evening.</p>
          </div>
          <Switch aria-label="Dark appearance" checked={dark} onCheckedChange={setDark} />
        </section>
        <section>
          <h2 className="font-semibold mb-3">Your account</h2>
          <p className="text-sm text-muted-foreground">
            {user?.email ?? "You’re exploring as a guest."}
          </p>
          <div className="flex gap-3 mt-5">
            <Button onClick={() => void savePreferences()}>
              <Save />
              Save preferences
            </Button>
            {user ? (
              <Button
                variant="outline"
                onClick={async () => {
                  await supabase.auth.signOut();
                  toast.success("Signed out.");
                }}
              >
                Sign out
              </Button>
            ) : (
              <Button variant="outline" asChild>
                <Link to="/auth">Sign in</Link>
              </Button>
            )}
          </div>
        </section>
        <section className="notice">
          <Info size={18} className="shrink-0" />
          <p>
            Assistant conversations stay in this session only and disappear on reload. Saved
            routines, household categories and action history belong to your private account.
          </p>
        </section>
      </div>
    </>
  );
}
