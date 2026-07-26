import Link from "next/link";
import {
  UserRound,
  MessageSquareText,
  Shirt,
  ScanSearch,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Product } from "@/lib/types";
import Hero from "@/components/Hero";
import ProductCard from "@/components/ProductCard";
import FashionCarousel from "@/components/FashionCarousel";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id,name,category,sub_category,gender,color,season,usage,image_path")
    .limit(17);
  const products = (data ?? []) as Product[];

  return (
    <div className="flex flex-col">
      <Hero products={products.slice(0, 5)} />

      {/* Stats Bar 
      <section className="border-b border-[var(--border)] bg-[var(--surface-2)]">
        <div className="mx-auto max-w-7xl px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 divide-x divide-[var(--border)]">
          {[
            { label: "Products", value: "3,000+" },
            { label: "Search Speed", value: "<500ms" },
            { label: "Match Accuracy", value: "98%" },
            { label: "AI Models", value: "2" },
          ].map((stat, i) => (
            <div key={i} className="text-center px-4">
              <div className="font-display text-3xl font-bold gradient-text">{stat.value}</div>
              <div className="mt-1 text-xs font-semibold text-[var(--foreground)]/50 uppercase tracking-wider">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>
      */}
      {/* How it works + Live Carousel */}
      <section className="bg-[var(--background)]">
        <div className="mx-auto max-w-7xl px-4 py-24 grid lg:grid-cols-2 gap-16 items-center">

          {/* Text & Steps */}
          <div>
            <h2 className="font-display text-4xl font-bold text-[var(--foreground)] leading-tight">
              A personal dressing room in your pocket.
            </h2>
            <p className="mt-4 text-lg text-[var(--foreground)]/60">
              The entire process from discovery to try-on happens in seconds, powered by multiple AI models working in harmony.
            </p>

            <div className="mt-12 relative">
              {/* Connector line */}
              <div className="absolute top-0 bottom-0 left-6 w-px bg-gradient-to-b from-[var(--primary)] via-[var(--accent)] to-transparent opacity-30" />

              <div className="space-y-8">
                {[
                  {
                    icon: UserRound,
                    title: "Create your clone",
                    body: "Upload a couple of photos once — that's your digital twin for every try-on.",
                  },
                  {
                    icon: MessageSquareText,
                    title: "Just describe it",
                    body: "\"Something elegant for a summer wedding\" — our AI understands what you mean.",
                  },
                  {
                    icon: ScanSearch,
                    title: "Or screenshot it",
                    body: "Saw it on Instagram? Drop the screenshot and we find the closest matches.",
                  },
                  {
                    icon: Shirt,
                    title: "Try before you buy",
                    body: "See the garment on your body, not a model's, before you spend anything.",
                  },
                ].map((f, i) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.title}
                      className="relative pl-16 animate-rise"
                      style={{ animationDelay: `${i * 150}ms` }}
                    >
                      <div className="absolute left-0 top-0 h-12 w-12 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] shadow-sm shadow-[var(--primary-glow)] flex items-center justify-center">
                        <Icon className="h-5 w-5" aria-hidden />
                      </div>
                      <h3 className="font-display font-bold text-xl text-[var(--foreground)]">
                        {f.title}
                      </h3>
                      <p className="mt-2 text-[var(--foreground)]/65 leading-relaxed">
                        {f.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Animated Video/Carousel Demo */}
          <div className="animate-rise" style={{ animationDelay: "300ms" }}>
            <FashionCarousel />
          </div>

        </div>
      </section>

      {/* Fresh from the catalog */}
      {products.length > 5 && (
        <section className="bg-[var(--surface-2)] border-t border-[var(--border)]">
          <div className="mx-auto max-w-7xl px-4 py-24">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-3xl md:text-4xl font-bold flex items-center gap-3">
                Fresh from the catalog
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[var(--accent)]"></span>
                </span>
              </h2>
              <Link
                href="/catalog"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:text-[var(--accent)] transition-colors duration-200 cursor-pointer"
              >
                View all 3,000
                <ArrowRight
                  className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-200"
                  aria-hidden
                />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
              {products.slice(5, 17).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
