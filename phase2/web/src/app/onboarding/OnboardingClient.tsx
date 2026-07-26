"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  ScanFace,
  PersonStanding,
  Shirt,
  UploadCloud,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ParticleField from "@/components/ParticleField";

const SLOTS = [
  {
    key: "face_photo_1",
    title: "Face — front",
    hint: "Look straight at the camera, good light",
    icon: ScanFace,
  },
  {
    key: "face_photo_2",
    title: "Face — angled",
    hint: "Turn your head slightly (~45°)",
    icon: ScanFace,
  },
  {
    key: "body_photo_1",
    title: "Body — front",
    hint: "Full body, arms relaxed, plain background",
    icon: PersonStanding,
  },
  {
    key: "body_photo_2",
    title: "Body — side",
    hint: "Full body from the side",
    icon: PersonStanding,
  },
] as const;

type SlotKey = (typeof SLOTS)[number]["key"];

/** Downscale to max 1280px JPEG so uploads are fast and storage stays small. */
async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("could not process image"))),
      "image/jpeg",
      0.86
    )
  );
}

export default function OnboardingClient({
  userId,
  initialUrls,
  initiallyOnboarded,
}: {
  userId: string;
  initialUrls: Record<string, string | null>;
  initiallyOnboarded: boolean;
}) {
  const [urls, setUrls] = useState<Record<string, string | null>>(initialUrls);
  const [busy, setBusy] = useState<SlotKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  const doneCount = useMemo(
    () => SLOTS.filter((s) => urls[s.key]).length,
    [urls]
  );
  const complete = doneCount === SLOTS.length;

  async function onPick(slot: SlotKey, file: File) {
    setBusy(slot);
    setError(null);
    try {
      const supabase = createClient();
      const blob = await compressImage(file);
      const path = `${userId}/${slot}.jpg`;

      const { error: upErr } = await supabase.storage
        .from("user-photos")
        .upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (upErr) throw upErr;

      // Remember the path on the profile; mark onboarded when all 4 exist
      const nextUrls = { ...urls, [slot]: URL.createObjectURL(blob) };
      const onboarded = SLOTS.every((s) => nextUrls[s.key]);
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ [slot]: path, onboarded })
        .eq("id", userId);
      if (dbErr) throw dbErr;

      setUrls(nextUrls);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      setError(
        /bucket not found/i.test(msg)
          ? "Storage bucket missing — run storage_user_photos.sql in Supabase first."
          : msg
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="relative flex-1 bg-[var(--hero-bg)] text-white overflow-hidden py-14 px-4">
      <ParticleField count={35} />
      <div
        className="absolute inset-0 opacity-30 animate-aurora mix-blend-screen pointer-events-none"
        style={{
          background: "linear-gradient(120deg, #1e0b3b, #4c1d95, #9d174d)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-2xl mx-auto"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 text-white/90 text-xs font-semibold px-3 py-1">
            <Camera className="h-3.5 w-3.5" aria-hidden />
            Step {Math.min(doneCount + 1, 4)} of 4
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold">
            Create your digital clone
          </h1>
          <p className="mt-3 text-white/60">
            Four photos — two of your face, two of your body. They stay in
            private storage only you can access, and power every try-on.
          </p>

          {/* Progress bar */}
          <div className="mt-6 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]"
              animate={{ width: `${(doneCount / 4) * 100}%` }}
              transition={{ type: "spring", stiffness: 80 }}
            />
          </div>
        </motion.div>

        {error && (
          <div className="mt-6 mx-auto max-w-md rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm px-4 py-3 flex items-start gap-2">
            <X className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
            {error}
          </div>
        )}

        {/* Slots */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {SLOTS.map((slot, i) => {
            const Icon = slot.icon;
            const url = urls[slot.key];
            const isBusy = busy === slot.key;
            return (
              <motion.label
                key={slot.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={`group relative block aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer border transition ${
                  url
                    ? "border-[var(--accent)]/50"
                    : "border-dashed border-white/20 hover:border-[var(--primary)] glass-dark"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={isBusy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPick(slot.key, f);
                    e.target.value = "";
                  }}
                />

                {url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={slot.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                    <Icon className="h-8 w-8 text-white/30 group-hover:text-[var(--primary)] transition" aria-hidden />
                    <p className="mt-3 text-sm font-semibold text-white/80">
                      {slot.title}
                    </p>
                    <p className="mt-1 text-xs text-white/40">{slot.hint}</p>
                  </div>
                )}

                {/* Status overlay */}
                <div className="absolute inset-x-0 bottom-0 p-2 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent">
                  <span className="text-xs font-medium text-white/80 pl-1">
                    {url ? slot.title : ""}
                  </span>
                  {isBusy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" aria-hidden />
                  ) : url ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" aria-hidden />
                  ) : (
                    <UploadCloud className="h-5 w-5 text-white/40" aria-hidden />
                  )}
                </div>
              </motion.label>
            );
          })}
        </div>

        {/* Completion */}
        {(complete || initiallyOnboarded) && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 mx-auto max-w-md text-center glass-dark rounded-3xl p-8"
          >
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--accent)]" aria-hidden />
            <h2 className="mt-4 font-display text-2xl font-bold">
              Your clone is ready
            </h2>
            <p className="mt-2 text-sm text-white/60">
              You can retake any photo above at any time. Now pick something to
              wear.
            </p>
            <Link
              href="/tryon"
              className="btn-glow mt-6 inline-flex items-center gap-2 rounded-xl bg-white text-[var(--hero-bg)] text-sm font-bold px-6 py-3 hover:scale-[1.02] transition-transform"
            >
              <Shirt className="h-4 w-4" aria-hidden />
              Go to Try On
            </Link>
          </motion.div>
        )}
      </div>
    </main>
  );
}
