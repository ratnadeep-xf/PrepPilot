"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

type Mode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) {
          throw signUpError;
        }
        // With email confirmation disabled, session is created immediately.
        // If confirmation is still on, show a hint.
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setInfo(
            "Account created. If email confirmation is enabled, check your inbox, then log in."
          );
          setMode("login");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          throw signInError;
        }
      }

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell relative flex flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#ccfbf1_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_right,_#e2e8f0_0%,_transparent_45%)]"
        aria-hidden
      />

      <div className="relative w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-3xl font-semibold tracking-tight text-slate-900">
            Prep<span className="text-primary">Pilot</span>
          </p>
          <p className="mt-1 text-sm text-muted">AI Study & Interview Coach</p>
          <p className="mt-3 text-sm text-slate-700">
            {mode === "login" ? "Log in to continue" : "Create an account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="app-card space-y-4">
          <div>
            <label htmlFor="email" className="app-label mb-1.5 block">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              disabled={loading}
              onChange={(e) => setEmail(e.target.value)}
              className="app-input"
            />
          </div>

          <div>
            <label htmlFor="password" className="app-label mb-1.5 block">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              disabled={loading}
              onChange={(e) => setPassword(e.target.value)}
              className="app-input"
            />
          </div>

          {error ? (
            <p className="rounded-lg border border-rose-200 bg-danger-soft px-3 py-2 text-sm text-rose-900">
              {error}
            </p>
          ) : null}

          {info ? (
            <p className="rounded-lg border border-teal-200 bg-primary-soft px-3 py-2 text-sm text-teal-900">
              {info}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="app-btn-primary w-full"
          >
            {loading ? (
              <>
                <Spinner label="Please wait" />
                Please wait…
              </>
            ) : mode === "login" ? (
              "Log In"
            ) : (
              "Sign Up"
            )}
          </button>
        </form>

        <p className="text-center text-sm text-muted">
          {mode === "login" ? (
            <>
              No account?{" "}
              <button
                type="button"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setInfo(null);
                }}
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setInfo(null);
                }}
              >
                Log In
              </button>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
