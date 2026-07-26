"use client";

import { useState } from "react";
import { Search, Loader2, Image as ImageIcon, Sparkles, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

const SUGGESTIONS = [
  "A floral summer dress for a beach wedding",
  "Classic black leather motorcycle jacket",
  "Minimalist white sneakers",
  "Navy blue tailored suit for office",
];

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  async function handleSearch(e?: React.FormEvent, directQuery?: string) {
    if (e) e.preventDefault();
    const q = directQuery ?? query;
    if (!q.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setQuery(q);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      setResults(data.products || []);
    } catch (err) {
      console.error(err);
      alert("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:py-20 flex-1 flex flex-col w-full">
      <div className="mx-auto max-w-2xl w-full text-center">
        <motion.h1 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-4xl font-bold tracking-tight mb-3"
        >
          AI Visual Search
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-[var(--foreground)]/60 text-lg mb-8"
        >
          Describe what you're looking for, or paste an image link.
        </motion.p>

        {/* Search Bar */}
        <motion.form 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          onSubmit={handleSearch} 
          className="relative group"
        >
          {/* Animated glow border */}
          <div className={`absolute -inset-1 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--primary)] rounded-3xl opacity-0 blur-md transition-opacity duration-500 ${isFocused ? 'opacity-40 animate-pulse' : 'group-hover:opacity-20'}`} />
          
          <div className="relative flex items-center bg-[var(--surface)] border border-[var(--border)] rounded-full shadow-lg shadow-black/5 overflow-hidden transition-all duration-300">
            <div className="pl-6 pr-3 text-[var(--primary)]">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="e.g. A red floral summer dress..."
              className="flex-1 bg-transparent py-4 outline-none text-[var(--foreground)] placeholder:text-[var(--foreground)]/40 text-lg"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="p-2 text-[var(--foreground)]/40 hover:text-[var(--foreground)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <div className="pr-2 pl-1 flex items-center gap-1">
              <button
                type="button"
                className="p-3 text-[var(--foreground)]/40 hover:text-[var(--primary)] hover:bg-[var(--primary)]/10 rounded-full transition-colors tooltip"
                title="Search by image (coming soon)"
              >
                <ImageIcon className="h-5 w-5" />
              </button>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="btn-glow bg-[var(--primary)] text-white p-3 rounded-full hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all cursor-pointer"
              >
                <Search className="h-5 w-5" />
              </button>
            </div>
          </div>
        </motion.form>

        {/* Suggestions */}
        {!hasSearched && !loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-8 flex flex-wrap justify-center gap-2"
          >
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => handleSearch(undefined, s)}
                className="px-4 py-2 text-sm rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--foreground)]/70 hover:bg-[var(--muted)] hover:border-[var(--primary)]/30 hover:text-[var(--primary)] transition-all cursor-pointer"
              >
                {s}
              </button>
            ))}
          </motion.div>
        )}
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="mt-16 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 w-full">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="aspect-[3/4] skeleton rounded-2xl" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      )}

      {/* Results Grid */}
      {!loading && hasSearched && (
        <div className="mt-12 md:mt-16 w-full">
          <div className="flex items-center justify-between mb-8 border-b border-[var(--border)] pb-4">
            <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
              Search Results
              <span className="text-sm font-normal text-[var(--foreground)]/50 bg-[var(--surface-2)] px-2 py-0.5 rounded-full">
                {results.length}
              </span>
            </h2>
            <div className="text-sm text-[var(--foreground)]/50">
              Ranked by AI similarity
            </div>
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
              <AnimatePresence>
                {results.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="text-center py-24 glass rounded-3xl">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] mb-4 border border-[var(--border)]">
                <Search className="h-8 w-8 text-[var(--foreground)]/30" />
              </div>
              <h3 className="text-xl font-display font-semibold">No matches found</h3>
              <p className="mt-2 text-[var(--foreground)]/60 max-w-md mx-auto">
                We couldn't find any products matching "{query}". Try adjusting your description or using broader terms.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
