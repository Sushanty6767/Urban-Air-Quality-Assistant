import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Wind, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useAir } from "@/lib/clearair/context";
export function AuthPage() {
  const { user } = useAir();
  const [mode, setMode] = useState<"login" | "signup" | "reset" | "new-password">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setMode("new-password");
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result =
        mode === "signup"
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: window.location.origin + "/auth" },
            })
          : mode === "reset"
            ? await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + "/auth",
              })
            : mode === "new-password"
              ? await supabase.auth.updateUser({ password })
              : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) setMessage(result.error.message);
      else
        setMessage(
          mode === "signup"
            ? "Check your email to confirm your account."
            : mode === "reset"
              ? "Check your email for a password-reset link."
              : mode === "new-password"
                ? "Password updated."
                : "You’re signed in. Your account is ready.",
        );
    } catch {
      setMessage("Unable to reach the account service. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin + "/auth",
      });
      if (result.error) setMessage(result.error.message);
    } catch {
      setMessage("Sign-in could not be started.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-md mx-auto py-8">
      <Link to="/" className="text-xs text-muted-foreground flex gap-2 items-center mb-9">
        <ArrowLeft size={14} />
        Back to dashboard
      </Link>
      <div className="brand-mark !size-12 mb-6">
        <Wind size={29} />
      </div>
      <h1 className="text-3xl font-bold mb-3">
        {user && mode !== "new-password"
          ? "A healthier day awaits."
          : mode === "signup"
            ? "Start your clearer-air journey."
            : mode === "reset"
              ? "Let’s get you back in."
              : mode === "new-password"
                ? "Choose a new password."
                : "Welcome to ClearAir AI."}
      </h1>
      <p className="text-sm text-muted-foreground mb-8">
        {user ? user.email : "Your preferences, routines, and everyday impact, together."}
      </p>
      {user && mode !== "new-password" ? (
        <div className="flex gap-3">
          <Button asChild>
            <Link to="/">Go to dashboard</Link>
          </Button>
          <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </Button>
        </div>
      ) : (
        <>
          <form onSubmit={(e) => void submit(e)} className="space-y-4">
            {mode !== "new-password" && (
              <div>
                <label htmlFor="email" className="text-xs font-medium mb-2 block">
                  Email address
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            )}
            {mode !== "reset" && (
              <div>
                <label htmlFor="password" className="text-xs font-medium mb-2 block">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "reset"
                    ? "Send reset link"
                    : mode === "new-password"
                      ? "Update password"
                      : "Sign in"}
            </Button>
          </form>
          {mode === "login" && (
            <Button
              variant="link"
              size="sm"
              className="px-0 my-2"
              onClick={() => {
                setMode("reset");
                setMessage("");
              }}
            >
              Forgot password?
            </Button>
          )}
          {(mode === "login" || mode === "signup") && (
            <>
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground my-6">
                <span className="h-px flex-1 bg-border" />
                OR CONTINUE WITH
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button
                variant="outline"
                className="google-signin w-full mb-3"
                disabled={busy}
                onClick={() => void social("google")}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => void social("lovable")}
              >
                <LovableMark />
                Continue with Lovable
              </Button>
            </>
          )}
          <p className="text-xs text-muted-foreground mt-6">
            {mode === "signup"
              ? "Already have an account?"
              : mode === "login"
                ? "New to ClearAir?"
                : "Remember your password?"}
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setMessage("");
              }}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </Button>
          </p>
        </>
      )}
      {message && (
        <p role="status" className="text-sm mt-5 leading-relaxed">
          {message}
        </p>
      )}
    </div>
  );
}
