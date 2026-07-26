"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useMotionValue, useTransform } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { productImageUrl } from "@/lib/types";
import ParticleField from "./ParticleField";

type HeroProduct = { id: string; name: string; image_path: string };

export default function Hero({ products }: { products: HeroProduct[] }) {
  const collage = products.slice(0, 5);
  
  // Parallax setup for collage
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  
  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(x);
    mouseY.set(y);
  };

  // Maps 0..1 to rotation degrees
  const rotateX = useTransform(mouseY, [0, 1], [6, -6]);
  const rotateY = useTransform(mouseX, [0, 1], [-6, 6]);
  // Slight shifting for depth
  const shiftX1 = useTransform(mouseX, [0, 1], [-12, 12]);
  const shiftY1 = useTransform(mouseY, [0, 1], [-12, 12]);
  const shiftX2 = useTransform(mouseX, [0, 1], [15, -15]);
  const shiftY2 = useTransform(mouseY, [0, 1], [15, -15]);

  return (
    <section 
      className="relative overflow-hidden bg-[var(--hero-bg)] text-white pt-32 pb-16 md:pt-40 md:pb-24 border-b border-[var(--border)] -mt-16"
      onMouseMove={handleMouseMove}
    >
      {/* Animated Aurora */}
      <div 
        aria-hidden
        className="absolute inset-0 opacity-40 animate-aurora mix-blend-screen"
        style={{ background: "linear-gradient(120deg, #1e0b3b 0%, #4c1d95 30%, #9d174d 70%, #1e0b3b 100%)" }}
      />
      
      {/* Particle Field */}
      <ParticleField count={45} />
      
      {/* Ambient glows */}
      <div aria-hidden className="absolute -z-10 w-[40rem] h-[40rem] rounded-full bg-violet-600/20 blur-[100px] -top-20 -left-20" />
      <div aria-hidden className="absolute -z-10 w-[30rem] h-[30rem] rounded-full bg-fuchsia-600/20 blur-[100px] top-40 right-10" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
        {/* Copy */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-fuchsia-300 shadow-[0_0_20px_rgba(232,121,249,0.15)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            AI-powered fashion discovery
          </motion.div>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ staggerChildren: 0.1, delayChildren: 0.1 }}
            className="mt-8 font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight"
          >
            <motion.span initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }} className="block">See it on</motion.span>
            <motion.span initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }} className="block gradient-text-aurora">you.</motion.span>
            <motion.span initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }} className="block">Before you buy.</motion.span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-6 text-lg text-white/70 max-w-md leading-relaxed"
          >
            Search fashion in plain words or with a screenshot, then preview any
            garment on your own digital clone — not a model.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-10 flex flex-wrap gap-4"
          >
            <Link
              href="/catalog"
              className="btn-glow group inline-flex items-center gap-2 rounded-full bg-white text-[var(--hero-bg)] px-7 py-3.5 font-bold transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
            >
              Browse the catalog
              <ArrowRight
                className="h-4 w-4 group-hover:translate-x-0.5 transition-transform duration-200"
                aria-hidden
              />
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 backdrop-blur-md px-7 py-3.5 font-semibold text-white hover:bg-white/10 hover:border-white/30 transition-all duration-200 cursor-pointer"
            >
              Try AI search
            </Link>
          </motion.div>
        </div>

        {/* Collage with 3D Parallax */}
        {collage.length >= 5 && (
          <motion.div 
            style={{ perspective: 1000 }}
            className="relative h-[500px] lg:h-[600px] w-full mt-10 lg:mt-0 flex items-center justify-center"
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="relative w-full max-w-[480px] aspect-[4/5] transform-style-3d"
            >
              {/* Center large item */}
              <motion.div 
                className="absolute inset-0 m-auto w-[65%] h-[75%] rounded-3xl glass-dark shadow-2xl overflow-hidden animate-float z-20"
                style={{ x: shiftX1, y: shiftY1 }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent z-10 pointer-events-none" />
                <Image src={productImageUrl(collage[0].image_path)} alt={collage[0].name} fill sizes="50vw" className="object-cover" />
              </motion.div>

              {/* Top Left */}
              <motion.div 
                className="absolute top-[5%] left-0 w-[40%] h-[40%] rounded-2xl glass-dark shadow-xl overflow-hidden animate-float-slow z-10"
                style={{ x: shiftX2, y: shiftY2 }}
              >
                <Image src={productImageUrl(collage[1].image_path)} alt={collage[1].name} fill sizes="30vw" className="object-cover opacity-90" />
              </motion.div>

              {/* Bottom Right */}
              <motion.div 
                className="absolute bottom-[5%] right-0 w-[45%] h-[45%] rounded-2xl glass-dark shadow-xl overflow-hidden animate-float z-30"
                style={{ x: shiftX2, y: shiftY2, animationDelay: "-2s" }}
              >
                <Image src={productImageUrl(collage[2].image_path)} alt={collage[2].name} fill sizes="30vw" className="object-cover" />
              </motion.div>

              {/* Bottom Left */}
              <motion.div 
                className="absolute bottom-[2%] left-[5%] w-[30%] h-[35%] rounded-2xl glass-dark shadow-lg overflow-hidden animate-float-slow z-10"
                style={{ x: shiftX1, y: shiftY1, animationDelay: "-4s" }}
              >
                <Image src={productImageUrl(collage[3].image_path)} alt={collage[3].name} fill sizes="25vw" className="object-cover opacity-80" />
              </motion.div>

              {/* Top Right */}
              <motion.div 
                className="absolute top-[10%] right-[2%] w-[35%] h-[35%] rounded-2xl glass-dark shadow-lg overflow-hidden animate-float z-10"
                style={{ x: shiftX1, y: shiftY1, animationDelay: "-1s" }}
              >
                <Image src={productImageUrl(collage[4].image_path)} alt={collage[4].name} fill sizes="25vw" className="object-cover opacity-80" />
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* Marquee Strip */}
      <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 bg-white/5 backdrop-blur-lg overflow-hidden py-3">
        <div className="flex w-fit animate-marquee whitespace-nowrap">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center gap-12 px-6">
              {["AI Virtual Try-On", "Digital Clone Technology", "CLIP-based Visual Search", "Personalized Recommendations", "Next-Gen Fashion Discovery"].map((text) => (
                <span key={text} className="flex items-center gap-3 text-xs font-semibold tracking-wider text-white/50 uppercase">
                  <Sparkles className="h-3 w-3 text-fuchsia-400" />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
