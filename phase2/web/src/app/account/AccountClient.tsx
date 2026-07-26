"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Trash2,
  UserCircle2,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ParticleField from "@/components/ParticleField";

export default function AccountClient({
  userId,
  email,
  onboarded,
  createdAt,
}: {
  userId: string;
  email: string;
  onboarded: boolean;
  createdAt?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const memberSince = createdAt
    ? new Date(createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  async function deleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      const supabase = createClient();

      // Photos first, via the Storage API — SQL functions are not allowed
      // to touch storage.objects rows directly anymore.
      const { data: files } = await supabase.storage
        .from("user-photos")
        .list(userId);
      if (files && files.length > 0) {
        const { error: rmErr } = await supabase.storage
          .from("user-photos")
          .remove(files.map((f) => `${userId}/${f.name}`));
        if (rmErr) throw rmErr;
      }

      const { error: rpcErr } = await supabase.rpc("delete_account");
      if (rpcErr) throw rpcErr;
      await supabase.auth.signOut();
      router.push("/?deleted=1");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not delete account";
      setError(
        /function .*delete_account.* does not exist|404/i.test(msg)
          ? "Server function missing — run delete_account.sql in the Supabase SQL Editor first."
          : msg
      );
      setDeleting(false);
    }
  }

  return (
    <main className="relative flex-1 bg-[var(--hero-bg)] text-white overflow-hidden py-14 px-4">
      <ParticleField count={30} />
      <div
        className="absolute inset-0 opacity-30 animate-aurora mix-blend-screen pointer-events-none"
        style={{
          background: "linear-gradient(120deg, #1e0b3b, #4c1d95, #9d174d)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-dark rounded-3xl p-8"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <UserCircle2 className="h-8 w-8 text-white/70" aria-hidden />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold">Your account</h1>
              <p className="flex items-center gap-1.5 text-sm text-white/60 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="truncate">{email}</span>
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3 text-sm">
            {memberSince && (
              <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                <span className="text-white/60">Member since</span>
                <span className="font-medium">{memberSince}</span>
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
              <span className="text-white/60">Digital clone</span>
              {onboarded ? (
                <span className="flex items-center gap-1.5 font-medium text-[var(--accent)]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> Ready
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-medium text-white/70">
                  <XCircle className="h-4 w-4" aria-hidden /> Not set up
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link
              href="/onboarding"
              className="btn-glow flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[var(--hero-bg)] text-sm font-bold px-5 py-3 hover:scale-[1.02] transition-transform"
            >
              <Camera className="h-4 w-4" aria-hidden />
              {onboarded ? "Manage clone photos" : "Create your clone"}
            </Link>
            <button
              onClick={signOut}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 text-sm font-semibold px-5 py-3 text-white/80 hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </div>
        </motion.div>

        {/* Danger zone */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 rounded-3xl border border-red-500/25 bg-red-500/5 p-8"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-red-300">
            <AlertTriangle className="h-5 w-5" aria-hidden />
            Danger zone
          </h2>
          <p className="mt-2 text-sm text-white/60">
            Deleting your account permanently removes your profile, all clone
            photos, and try-on history. This cannot be undone.
          </p>

          {error && (
            <p className="mt-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm px-4 py-2.5">
              {error}
            </p>
          )}

          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-500/40 text-red-300 text-sm font-semibold px-5 py-3 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Delete my account
            </button>
          ) : (
            <div className="mt-5 space-y-3">
              <label className="block text-xs font-semibold text-white/70">
                Type <span className="text-red-300 font-mono">DELETE</span> to
                confirm
              </label>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-red-400 focus:ring-1 focus:ring-red-400 transition-all"
              />
              <div className="flex gap-3">
                <button
                  onClick={deleteAccount}
                  disabled={confirmText !== "DELETE" || deleting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 text-white text-sm font-bold px-5 py-3 hover:bg-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden />
                  )}
                  {deleting ? "Deleting…" : "Permanently delete"}
                </button>
                <button
                  onClick={() => {
                    setConfirming(false);
                    setConfirmText("");
                    setError(null);
                  }}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-white/15 text-sm font-semibold px-5 py-3 text-white/80 hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
