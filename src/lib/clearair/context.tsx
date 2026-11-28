import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import type { UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { getAir } from "./air.functions";
import { demoAir, pollutionNotices, type AirData } from "./data";
import { toast } from "sonner";
export type ActionRecord = { id: string; action: string; co2_kg: number; created_at: string };
export type Thread = { id: string; title: string; messages: UIMessage[] };
const initialAlerts = { aqi: true, pm25: true, weather: true, routine: true };
type AppContextValue = {
  air: AirData;
  user: User | null;
  loading: boolean;
  occupation: string;
  setOccupation: (s: string) => void;
  changeCity: (s: string) => Promise<void>;
  refresh: () => Promise<void>;
  alerts: typeof initialAlerts;
  setAlerts: (a: typeof initialAlerts) => void;
  savePreferences: () => Promise<void>;
  actions: ActionRecord[];
  logAction: (action: string, co2: number) => Promise<void>;
  household: { id: string; category: string }[];
  addMember: (category: string) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  threads: Thread[];
  setThreads: React.Dispatch<React.SetStateAction<Thread[]>>;
  dark: boolean;
  setDark: (d: boolean) => void;
};
const AppContext = createContext<AppContextValue | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  const [air, setAir] = useState(demoAir());
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [occupation, setOccupation] = useState("Office worker");
  const [alerts, setAlerts] = useState(initialAlerts);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [household, setHousehold] = useState<{ id: string; category: string }[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [dark, setDark] = useState(false);
  const fetchAir = useServerFn(getAir);
  const latest = useRef({ air, alerts });
  useEffect(() => {
    latest.current = { air, alerts };
  }, [air, alerts]);
  const changeCity = useCallback(
    async (city: string) => {
      setLoading(true);
      try {
        const result = await fetchAir({ data: { city } });
        pollutionNotices(result, latest.current.air, latest.current.alerts).forEach((notice) =>
          toast.info(notice),
        );
        setAir(result);
        if (result.demo) toast.info(result.source);
      } catch {
        toast.error("Unable to update your location. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [fetchAir],
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
        setUser(session?.user ?? null);
        if (event === "SIGNED_OUT") setThreads([]);
      }
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
    if (!user) {
      setActions([]);
      setHousehold([]);
      return;
    }
    async function load() {
      if (!user) return;
      const [p, a, h] = await Promise.all([
        supabase.from("air_preferences").select("*").eq("user_id", user.id).maybeSingle(),
        supabase
          .from("air_actions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase.from("air_household").select("*").eq("user_id", user.id),
      ]);
      if (!active) return;
      if (p.error || a.error || h.error) toast.error("Could not load all saved account data.");
      if (p.data) {
        setOccupation(p.data.occupation);
        const parsed = p.data.alerts;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
          setAlerts({
            aqi: parsed["aqi"] !== false,
            pm25: parsed["pm25"] !== false,
            weather: parsed["weather"] !== false,
            routine: parsed["routine"] !== false,
          });
        void changeCity(p.data.city);
      }
      setActions((a.data ?? []).map((r) => ({ ...r, co2_kg: Number(r.co2_kg) })));
      setHousehold(h.data ?? []);
    }
    void load();
    return () => {
      active = false;
    };
  }, [user, changeCity]);
  async function savePreferences() {
    if (!user) {
      toast.info("Sign in to save your preferences.");
      return;
    }
    const { error } = await supabase
      .from("air_preferences")
      .upsert({ user_id: user.id, city: air.city, occupation, alerts });
    if (error) toast.error("Preferences were not saved. Please try again.");
    else toast.success("Preferences saved to your account.");
  }
  async function logAction(action: string, co2: number) {
    if (!user) {
      toast.info("Sign in to track your sustainable actions.");
      return;
    }
    const { data, error } = await supabase
      .from("air_actions")
      .insert({ user_id: user.id, action, co2_kg: co2 })
      .select()
      .single();
    if (error) toast.error("Your action could not be saved.");
    else if (data) {
      setActions((prev) => [{ ...data, co2_kg: Number(data.co2_kg) }, ...prev]);
      toast.success("Action recorded. Every choice counts.");
    }
  }
  async function addMember(category: string) {
    if (!user) {
      toast.info("Sign in to add household members privately.");
      return;
    }
    const { data, error } = await supabase
      .from("air_household")
      .insert({ user_id: user.id, category })
      .select()
      .single();
    if (error) toast.error("Member could not be added.");
    else if (data) setHousehold((prev) => [...prev, data]);
  }
  async function removeMember(id: string) {
    const { error } = await supabase.from("air_household").delete().eq("id", id);
    if (error) toast.error("Member could not be removed.");
    else setHousehold((prev) => prev.filter((h) => h.id !== id));
  }
  return (
    <AppContext.Provider
      value={{
        air,
        user,
        loading,
        occupation,
        setOccupation,
        changeCity,
        refresh: () => changeCity(air.city),
        alerts,
        setAlerts,
        savePreferences,
        actions,
        logAction,
        household,
        addMember,
        removeMember,
        threads,
        setThreads,
        dark,
        setDark,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
export function useAir() {
  const value = useContext(AppContext);
  if (!value) throw new Error("ClearAir context missing");
  return value;
}
