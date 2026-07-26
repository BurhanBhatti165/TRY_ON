"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, LogIn, Mail, Lock, UserPlus, CheckCircle2, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ParticleField from "@/components/ParticleField";

type Mode = "signin" | "signup";

export default function LoginClient() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/";

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          setNeedsConfirm(true);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
      // First stop for anyone without a digital clone: the onboarding page
      const { data: userData } = await supabase.auth.getUser();
      let dest = next;
      if (userData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarded")
          .eq("id", userData.user.id)
          .maybeSingle();
        if (!profile?.onboarded) dest = "/onboarding";
      }
      router.push(dest);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      setError(
        /invalid login credentials/i.test(msg)
          ? "Wrong email or password."
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  if (needsConfirm) {
    return (
      <main className="relative flex-1 flex flex-col items-center justify-center bg-[var(--hero-bg)] text-white overflow-hidden py-16">
        <ParticleField count={30} />
        <div className="absolute inset-0 opacity-30 animate-aurora mix-blend-screen pointer-events-none" style={{ background: "linear-gradient(120deg, #1e0b3b, #4c1d95, #9d174d)" }} />

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 mx-auto max-w-sm w-full px-6 py-12 text-center glass-dark rounded-3xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
          >
            <CheckCircle2 className="mx-auto h-16 w-16 text-[var(--accent)]" aria-hidden />
          </motion.div>
          <h1 className="mt-6 font-display text-2xl font-bold">Check your email</h1>
          <p className="mt-3 text-sm text-white/70">
            We sent a confirmation link to <strong className="text-white">{email}</strong>. Click it, then come back and sign in.
          </p>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="relative flex-1 flex flex-col items-center justify-center bg-[var(--hero-bg)] text-white overflow-hidden py-12 px-4">
      {/* Background Effects */}
      <ParticleField count={40} />
      <div className="absolute inset-0 opacity-40 animate-aurora mix-blend-screen pointer-events-none" style={{ background: "linear-gradient(120deg, #1e0b3b 0%, #4c1d95 50%, #9d174d 100%)" }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-fuchsia-600/20 blur-[120px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="glass-dark rounded-3xl p-8 sm:p-10 shadow-2xl shadow-purple-900/20">
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold">
              {mode === "signin" ? "Welcome back" : "Create account"}
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {mode === "signin"
                ? "Sign in to access your digital wardrobe."
                : "Your digital clone and try-ons, saved privately."}
            </p>
          </div>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/70 px-1">Email</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-white/40 group-focus-within:text-[var(--primary)] transition-colors" aria-hidden />
                </div>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/70 px-1">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-white/40 group-focus-within:text-[var(--primary)] transition-colors" aria-hidden />
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] transition-all"
                />
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <p className="rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-2.5">
                    {error}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="btn-glow relative w-full group overflow-hidden rounded-xl bg-white text-[var(--hero-bg)] text-sm font-bold py-3.5 mt-2 transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-70 disabled:hover:scale-100"
            >
              <div className="flex items-center justify-center gap-2 relative z-10">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : mode === "signin" ? (
                  <LogIn className="h-4 w-4" aria-hidden />
                ) : (
                  <UserPlus className="h-4 w-4" aria-hidden />
                )}
                {mode === "signin" ? "Sign in" : "Create account"}
              </div>
            </button>
          </form>

          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
            }}
            className="mt-6 w-full text-center text-sm text-white/50 hover:text-white transition-colors flex items-center justify-center gap-1.5 group"
          >
            {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
            <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
          </button>
        </div>
      </motion.div>
    </main>
  );
}
