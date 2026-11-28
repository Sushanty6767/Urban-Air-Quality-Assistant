import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Wind,
  LayoutDashboard,
  MessageCircle,
  CalendarDays,
  House,
  Leaf,
  ChartNoAxesCombined,
  Users,
  Bell,
  Settings,
  MapPin,
  ChevronDown,
  Moon,
  Sun,
  Menu,
  X,
  ArrowUpRight,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAir } from "@/lib/clearair/context";
export const navigation = [
  { path: "/", title: "Dashboard", icon: LayoutDashboard },
  { path: "/assistant", title: "AI Assistant", icon: MessageCircle },
  { path: "/routine", title: "Daily Routine", icon: CalendarDays },
  { path: "/indoor", title: "Indoor Air Quality", icon: House },
  { path: "/sustainable", title: "Sustainable Living", icon: Leaf },
  { path: "/impact", title: "Impact Tracker", icon: ChartNoAxesCombined },
  { path: "/family", title: "Family & Community", icon: Users },
  { path: "/alerts", title: "Alerts", icon: Bell },
  { path: "/settings", title: "Settings", icon: Settings },
] as const;
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Wind size={24} />
      </span>
      ClearAir<span className="text-xs font-semibold text-muted-foreground -ml-1 mt-2">AI</span>
    </div>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  const { air, user, loading, changeCity, dark, setDark } = useAir();
  const path = useLocation({ select: (l) => l.pathname });
  const [menu, setMenu] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [city, setCity] = useState("");
  const title = navigation.find((n) => n.path === path)?.title ?? "AI Assistant";
  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menu ? "open" : ""}`}>
        <div className="flex items-center justify-between">
          <Link to="/" onClick={() => setMenu(false)}>
            <Brand />
          </Link>
          {menu && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              onClick={() => setMenu(false)}
            >
              <X />
            </Button>
          )}
        </div>
        <div className="text-[10px] text-muted-foreground ml-11 mt-1">
          A little clarity. A healthier day.
        </div>
        <p className="nav-label">YOUR CLEAN-AIR COMPANION</p>
        <nav>
          {navigation.map((n) => (
            <Link
              key={n.path}
              to={n.path}
              className={`nav-item ${path === n.path || (n.path === "/assistant" && path.startsWith("/chat/")) ? "active" : ""}`}
              onClick={() => setMenu(false)}
            >
              <n.icon size={18} />
              {n.title}
              {n.path === "/assistant" && (
                <span className="ml-auto text-[9px] text-primary bg-card px-1.5 py-0.5 rounded">
                  AI
                </span>
              )}
              {n.path === "/alerts" && air.aqi > 200 && (
                <span className="ml-auto size-1.5 bg-poor rounded-full" />
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="soft-green rounded-md p-4 mb-5">
            <Leaf className="text-primary mb-2" size={21} />
            <p className="font-semibold text-xs">Small steps. Cleaner air.</p>
            <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
              Your everyday choices make a difference.
            </p>
            <Button variant="link" size="sm" asChild className="px-0 mt-2 h-6">
              <Link to="/sustainable">
                Make an impact <ArrowUpRight size={14} />
              </Link>
            </Button>
          </div>
          <Link to="/auth" className="flex items-center gap-3 border-t border-border pt-4 px-2">
            <span className="size-9 rounded-full bg-accent flex items-center justify-center text-primary text-sm font-semibold">
              {user?.email?.slice(0, 1).toUpperCase() ?? "G"}
            </span>
            <span>
              <span className="block text-xs font-semibold">
                {user?.email?.split("@")[0] ?? "Guest explorer"}
              </span>
              <span className="block text-[10px] text-muted-foreground mt-1">
                {user ? "Personal account" : "Sign in to personalize"}
              </span>
            </span>
            <ChevronDown size={14} className="ml-auto" />
          </Link>
        </div>
      </aside>
      <main className="min-w-0">
        <header className="app-topbar">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </Button>
            <span className="text-sm font-semibold topbar-label">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCity(air.city);
                setLocationOpen(true);
              }}
            >
              <MapPin size={15} className="text-primary" />
              <span className="max-w-32 truncate">{air.city}, India</span>
              {loading ? <LoaderCircle className="animate-spin" /> : <ChevronDown size={13} />}
            </Button>
            <span className="h-5 w-px bg-border" />
            <Button
              variant="ghost"
              size="icon"
              title={dark ? "Light mode" : "Dark mode"}
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Pollution alerts" asChild>
              <Link to="/alerts">
                <Bell />
              </Link>
            </Button>
            <Link
              to="/auth"
              className="size-8 rounded-full bg-accent flex items-center justify-center text-primary text-xs font-bold"
            >
              {user?.email?.slice(0, 1).toUpperCase() ?? "G"}
            </Link>
          </div>
        </header>
        <div className="page-content">
          {children}
          <footer className="flex flex-wrap justify-between gap-2 text-[10px] text-muted-foreground mt-7 pt-4 border-t border-border">
            <span>© 2026 ClearAir AI · Breathe informed. Live better.</span>
            <span className="flex items-center gap-1">
              <ShieldCheck size={12} /> Environmental guidance, not medical advice
            </span>
          </footer>
        </div>
      </main>
      <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your location</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await changeCity(city);
              setLocationOpen(false);
            }}
            className="space-y-4"
          >
            <label className="text-sm" htmlFor="city">
              City or Indian PIN code
            </label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
              minLength={2}
              placeholder="e.g. New Delhi or 110001"
            />
            <div className="flex flex-wrap gap-2">
              {["New Delhi", "Mumbai", "Bengaluru", "Lucknow"].map((c) => (
                <Button
                  key={c}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCity(c)}
                >
                  {c}
                </Button>
              ))}
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating…" : "Update location"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
