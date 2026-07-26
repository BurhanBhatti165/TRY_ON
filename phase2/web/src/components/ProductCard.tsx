"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValue, useTransform } from "motion/react";
import { Sparkles, Shirt } from "lucide-react";
import { Product, productImageUrl } from "@/lib/types";

export default function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  
  // 3D Parallax on hover
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useTransform(y, [0, 1], [8, -8]);
  const rotateY = useTransform(x, [0, 1], [-8, 8]);
  const shineX = useTransform(x, [0, 1], ["0%", "100%"]);
  const shineY = useTransform(y, [0, 1], ["0%", "100%"]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: (index % 6) * 0.08, ease: "easeOut" }}
      style={{ perspective: 1200 }}
      className="group cursor-pointer block h-full"
    >
    <Link href={`/tryon?product=${encodeURIComponent(product.id)}`} className="block h-full">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX: isHovered ? rotateX : 0, rotateY: isHovered ? rotateY : 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="relative h-full flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-[var(--primary)] hover:shadow-[0_12px_40px_rgba(124,58,237,0.15)] transform-style-3d"
      >
        {/* Dynamic shine overlay */}
        {isHovered && (
          <motion.div
            className="absolute inset-0 z-20 pointer-events-none opacity-40 mix-blend-overlay"
            style={{
              background: `radial-gradient(circle at ${shineX} ${shineY}, rgba(255,255,255,0.8) 0%, transparent 60%)`
            }}
          />
        )}

        <div className="relative aspect-[3/4] bg-[var(--surface-2)] overflow-hidden">
          {/* Shimmer skeleton */}
          {!imageLoaded && (
            <div className="absolute inset-0 skeleton" />
          )}
          
          <Image
            src={productImageUrl(product.image_path)}
            alt={product.name}
            fill
            quality={75}
            priority={index < 6}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-contain p-4 group-hover:scale-110 transition-all duration-500 ease-out ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            onLoad={() => setImageLoaded(true)}
          />
          
          {/* Similarity badge */}
          {product.similarity !== undefined && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-[var(--primary)] text-white text-xs font-semibold px-2 py-1 shadow-lg shadow-[var(--primary-glow)] z-10"
            >
              <Sparkles className="h-3 w-3" aria-hidden />
              {(product.similarity * 100).toFixed(0)}%
            </motion.div>
          )}

          {/* Try On Hover CTA */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
            className="absolute inset-x-0 bottom-4 flex justify-center z-10 pointer-events-none"
          >
            <div className="glass text-[var(--foreground)] font-semibold text-xs px-4 py-2 rounded-full flex items-center gap-1.5 shadow-lg">
              <Shirt className="h-3.5 w-3.5 text-[var(--primary)]" />
              Try it on
            </div>
          </motion.div>
        </div>

        <div className="p-3.5 flex flex-col flex-1 bg-[var(--surface)]">
          <p className="text-sm font-semibold text-[var(--foreground)] line-clamp-2 leading-snug">
            {product.name}
          </p>
          <p className="mt-auto pt-2 text-[11px] font-medium text-[var(--foreground)]/50 uppercase tracking-wider">
            {[product.category, product.color, product.gender]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </motion.div>
    </Link>
    </motion.div>
  );
}
