"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

/* ── Slide 1: Virtual Try-On Animation ─────────────────────── */
function TryOnSlide() {
  const garments = [
    { color: "#7c3aed", label: "Violet Blazer",  path: "M50,40 Q60,35 70,40 L75,80 Q60,85 50,80 Q40,85 35,80 L40,40 Q50,35 50,40Z" },
    { color: "#0891b2", label: "Ocean Shirt",    path: "M48,42 Q60,36 72,42 L77,82 Q60,88 52,82 Q42,88 33,82 L38,42 Q48,36 48,42Z" },
    { color: "#e879f9", label: "Fuchsia Dress",  path: "M46,38 Q60,32 74,38 L80,90 Q65,98 55,90 Q44,98 30,90 L36,38 Q46,32 46,38Z" },
    { color: "#059669", label: "Emerald Jacket", path: "M50,40 Q60,33 70,40 L76,84 Q60,90 50,84 Q40,90 34,84 L40,40 Q50,33 50,40Z" },
  ];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % garments.length), 2200);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const g = garments[idx];

  return (
    <div className="relative flex flex-col items-center justify-center h-full w-full select-none">
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-950 via-indigo-950 to-black" />
      <div
        className="absolute inset-0 opacity-20 animate-aurora"
        style={{ background: "linear-gradient(135deg,#4f46e5,#7c3aed,#c026d3,#4f46e5)" }}
      />

      {/* Body silhouette */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <svg width="120" height="160" viewBox="0 0 120 160">
          {/* Head */}
          <circle cx="60" cy="22" r="16" fill="rgba(255,255,255,0.12)" stroke="rgba(167,139,250,0.4)" strokeWidth="1.5" />
          {/* Garment (animated swap) */}
          <AnimatePresence mode="wait">
            <motion.path
              key={idx}
              d={g.path}
              fill={g.color}
              fillOpacity="0.9"
              initial={{ opacity: 0, scale: 0.85, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />
          </AnimatePresence>
          {/* Legs */}
          <rect x="48" y="90" width="10" height="55" rx="4" fill="rgba(255,255,255,0.1)" stroke="rgba(167,139,250,0.3)" strokeWidth="1" />
          <rect x="62" y="90" width="10" height="55" rx="4" fill="rgba(255,255,255,0.1)" stroke="rgba(167,139,250,0.3)" strokeWidth="1" />
          {/* Arms */}
          <rect x="28" y="42" width="9" height="38" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(167,139,250,0.3)" strokeWidth="1" />
          <rect x="83" y="42" width="9" height="38" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(167,139,250,0.3)" strokeWidth="1" />
          {/* Scan line */}
          <motion.line
            x1="20" x2="100"
            stroke="rgba(167,139,250,0.7)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            animate={{ y1: [30, 145, 30], y2: [30, 145, 30] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
        </svg>

        {/* Garment label */}
        <AnimatePresence mode="wait">
          <motion.div
            key={g.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="glass text-white text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ borderColor: `${g.color}40` }}
          >
            ✓ {g.label}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Title overlay */}
      <div className="absolute bottom-5 left-5 right-5">
        <p className="text-white/90 text-sm font-semibold">🪄 Virtual Try-On</p>
        <p className="text-white/50 text-xs mt-0.5">See every garment on your body</p>
      </div>
    </div>
  );
}

/* ── Slide 2: AI Visual Search Animation ───────────────────── */
function SearchSlide() {
  const [phase, setPhase] = useState<"idle"|"searching"|"results">("idle");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("searching"), 600);
    const t2 = setTimeout(() => setPhase("results"), 2000);
    const t3 = setTimeout(() => setPhase("idle"), 4500);
    const reset = setInterval(() => {
      setPhase("idle");
      setTimeout(() => setPhase("searching"), 300);
      setTimeout(() => setPhase("results"), 1700);
    }, 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearInterval(reset); };
  }, []);

  const resultColors = ["#7c3aed","#e879f9","#0891b2","#059669","#f59e0b","#ef4444"];

  return (
    <div className="relative flex items-center justify-center h-full w-full">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 to-black" />

      <div className="relative z-10 w-full px-8 flex flex-col items-center gap-5">
        {/* Search query pill */}
        <motion.div
          className="glass text-white/90 text-xs font-mono px-4 py-2 rounded-xl flex items-center gap-2"
          animate={{ opacity: phase !== "idle" ? 1 : 0, y: phase !== "idle" ? 0 : 10 }}
          transition={{ duration: 0.4 }}
        >
          <span className="text-purple-400">🔍</span>
          <span>&quot;red floral summer dress&quot;</span>
          {phase === "searching" && (
            <motion.span
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="text-purple-400 ml-1"
            >▌</motion.span>
          )}
        </motion.div>

        {/* Connection lines → results */}
        {phase === "searching" && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 5 }}>
            {[...Array(6)].map((_, i) => {
              const angle = (i / 6) * Math.PI - Math.PI / 2;
              const x2 = 50 + 38 * Math.cos(angle);
              const y2 = 60 + 28 * Math.sin(angle);
              return (
                <motion.line
                  key={i}
                  x1="50%" y1="40%"
                  x2={`${x2}%`} y2={`${y2}%`}
                  stroke="rgba(167,139,250,0.5)"
                  strokeWidth="1"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.8, delay: i * 0.1 }}
                />
              );
            })}
          </svg>
        )}

        {/* Result cards */}
        <AnimatePresence>
          {phase === "results" && (
            <motion.div className="grid grid-cols-3 gap-2 w-full">
              {resultColors.map((color, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.6, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.4, ease: "backOut" }}
                  className="rounded-xl overflow-hidden aspect-square"
                  style={{ background: `linear-gradient(135deg, ${color}22, ${color}55)`, border: `1px solid ${color}44` }}
                >
                  <div className="w-full h-full flex items-center justify-center text-2xl">👗</div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {phase === "idle" && (
          <div className="text-white/30 text-xs text-center">Drop an image or type a query…</div>
        )}
      </div>

      <div className="absolute bottom-5 left-5">
        <p className="text-white/90 text-sm font-semibold">🔍 AI Visual Search</p>
        <p className="text-white/50 text-xs mt-0.5">CLIP-powered, 3,000+ items</p>
      </div>
    </div>
  );
}

/* ── Slide 3: Digital Clone Animation ──────────────────────── */
function CloneSlide() {
  return (
    <div className="relative flex items-center justify-center h-full w-full overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-950 via-purple-950 to-black" />

      {/* Orbiting ring */}
      <div
        className="absolute w-48 h-48 rounded-full border border-fuchsia-500/20 animate-rotate-slow"
        style={{ animationDuration: "12s" }}
      />
      <div
        className="absolute w-32 h-32 rounded-full border border-purple-500/30 animate-rotate-slow"
        style={{ animationDuration: "8s", animationDirection: "reverse" }}
      />

      {/* Face placeholder with scan */}
      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="relative w-24 h-24 rounded-full overflow-hidden"
             style={{ border: "1.5px solid rgba(167,139,250,0.5)", background: "rgba(167,139,250,0.07)" }}>
          {/* Face icon */}
          <div className="absolute inset-0 flex items-center justify-center text-5xl">🧑</div>
          {/* Scanning overlay */}
          <motion.div
            className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent"
            animate={{ top: ["0%", "100%", "0%"] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
          />
        </div>

        {/* Biometric dots */}
        <div className="flex gap-1.5">
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-purple-400"
              animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.5, delay: i * 0.18, repeat: Infinity }}
            />
          ))}
        </div>

        <div className="glass text-white/80 text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
          <motion.span
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-green-400 inline-block"
          />
          Building digital clone…
        </div>
      </div>

      <div className="absolute bottom-5 left-5">
        <p className="text-white/90 text-sm font-semibold">🪞 Digital Clone</p>
        <p className="text-white/50 text-xs mt-0.5">Your face + body, once — reused forever</p>
      </div>
    </div>
  );
}

/* ── Main Carousel ──────────────────────────────────────────── */
const SLIDES = [
  { id: "tryon",  component: TryOnSlide,  label: "Try-On" },
  { id: "search", component: SearchSlide, label: "AI Search" },
  { id: "clone",  component: CloneSlide,  label: "Clone" },
];

export default function FashionCarousel() {
  const [active, setActive] = useState(0);
  const next = useCallback(() => setActive(a => (a + 1) % SLIDES.length), []);
  const prev = useCallback(() => setActive(a => (a - 1 + SLIDES.length) % SLIDES.length), []);

  // Auto-advance
  useEffect(() => {
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [next]);

  const Slide = SLIDES[active].component;

  return (
    <div className="relative w-full max-w-2xl mx-auto select-none">
      {/* Main slide */}
      <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-purple-900/40"
           style={{ aspectRatio: "16/9" }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.97, x: 30 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.96, x: -30 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            <Slide />
          </motion.div>
        </AnimatePresence>

        {/* Prev / Next buttons */}
        <button
          onClick={prev}
          aria-label="Previous"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 glass text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-white/10 transition"
        >‹</button>
        <button
          onClick={next}
          aria-label="Next"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 glass text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-white/10 transition"
        >›</button>
      </div>

      {/* Dot indicators */}
      <div className="mt-4 flex justify-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setActive(i)}
            aria-label={s.label}
            className="transition-all duration-300"
          >
            <motion.div
              animate={{ width: i === active ? 28 : 8 }}
              className="h-2 rounded-full"
              style={{ background: i === active ? "var(--primary)" : "var(--border)" }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
