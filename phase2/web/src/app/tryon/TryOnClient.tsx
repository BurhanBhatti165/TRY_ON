"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Loader2,
  Trash2,
  ShoppingBag,
  Zap,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import ParticleField from "@/components/ParticleField";
import { productImageUrl, type Product } from "@/lib/types";

interface TryOnJob {
  id: string;
  product_id: string;
  status: string;
  output_image_url: string | null;
  created_at: string;
  error_message: string | null;
}

interface JobWithProduct extends TryOnJob {
  product?: Product;
}

const PAGE_SIZE = 20;

export default function TryOnClient({
  history,
  initialProduct,
}: {
  history: TryOnJob[];
  initialProduct?: Product;
}) {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentJob, setCurrentJob] = useState<JobWithProduct | null>(null);
  const [jobHistory, setJobHistory] = useState<JobWithProduct[]>(history);
  const [pollingJob, setPollingJob] = useState<string | null>(null);
  const [jobLoading, setJobLoading] = useState(false);

  // Fetch products with pagination
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const offset = (currentPage - 1) * PAGE_SIZE;

        // Get total count
        const { count } = await supabase
          .from("products")
          .select("id", { count: "exact", head: true });
        setTotalCount(count || 0);

        // Get paginated products
        const { data } = await supabase
          .from("products")
          .select("id, name, image_path, category, sub_category")
          .range(offset, offset + PAGE_SIZE - 1);
        setProducts(data || []);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [supabase, currentPage]);

  // Enrich history with product data
  useEffect(() => {
    const enrichHistory = async () => {
      const enriched = await Promise.all(
        jobHistory.map(async (job) => {
          if (!job.product_id) return job;
          const { data: product } = await supabase
            .from("products")
            .select("id, name, image_path, category, sub_category")
            .eq("id", job.product_id)
            .maybeSingle();
          return { ...job, product: product || undefined };
        })
      );
      setJobHistory(enriched);
    };

    if (jobHistory.length > 0) {
      enrichHistory();
    }
  }, [supabase]);

  // Start try-on
  const startTryOn = async (product: Product) => {
    setSelectedProduct(product);
    setCurrentJob(null);
    setJobLoading(true);

    try {
      const res = await fetch("/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          bodyPhotoSlot: "body_photo_1",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to start try-on");
      }

      const { jobId } = await res.json();
      setCurrentJob({
        id: jobId,
        product_id: product.id,
        status: "pending",
        output_image_url: null,
        created_at: new Date().toISOString(),
        error_message: null,
        product,
      });
      setPollingJob(jobId);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Try-on failed";
      setCurrentJob({
        id: "",
        product_id: product.id,
        status: "failed",
        output_image_url: null,
        created_at: new Date().toISOString(),
        error_message: msg,
        product,
      });
      setJobLoading(false);
    }
  };

  // Auto-run the garment a product card sent us here with. Ref-guarded so
  // React's development double-mount doesn't queue the job twice.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!initialProduct || autoStarted.current) return;
    autoStarted.current = true;
    startTryOn(initialProduct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProduct]);

  // Poll job status
  useEffect(() => {
    if (!pollingJob) return;

    let elapsed = 0;
    const POLL_MS = 2000;
    const TIMEOUT_MS = 300000;
    // A tick awaits the fetch, so the next one can fire while it is still in
    // flight. Without this, two ticks both observe "completed" and both append
    // the job to the history.
    let settled = false;

    const interval = setInterval(async () => {
      if (settled) return;

      elapsed += POLL_MS;
      if (elapsed >= TIMEOUT_MS) {
        settled = true;
        clearInterval(interval);
        setPollingJob(null);
        setJobLoading(false);
        setCurrentJob((prev) =>
          prev
            ? {
                ...prev,
                status: "failed",
                error_message: "Timed out waiting for the try-on service.",
              }
            : null
        );
        return;
      }

      try {
        const res = await fetch(`/api/tryon/${pollingJob}`);
        if (!res.ok) {
          console.error("Failed to poll job");
          return;
        }

        const { status, outputUrl, errorMessage } = await res.json();
        setCurrentJob((prev) =>
          prev
            ? {
                ...prev,
                status,
                output_image_url: outputUrl,
                error_message: errorMessage,
              }
            : null
        );

        if (status === "completed" || status === "failed") {
          if (settled) return;
          settled = true;
          clearInterval(interval);
          setPollingJob(null);
          setJobLoading(false);

          if (status === "completed") {
            setJobHistory((prev) =>
              prev.some((j) => j.id === pollingJob)
                ? prev
                : [
                    {
                      id: pollingJob,
                      product_id: selectedProduct?.id || "",
                      status,
                      output_image_url: outputUrl,
                      created_at: new Date().toISOString(),
                      error_message: null,
                      product: selectedProduct || undefined,
                    },
                    ...prev,
                  ]
            );
          }
        }
      } catch (error) {
        console.error("Polling error:", error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [pollingJob, selectedProduct]);

  // Delete try-on
  const deleteJob = async (jobId: string) => {
    try {
      await fetch(`/api/tryon/${jobId}`, { method: "DELETE" });
      setJobHistory((prev) => prev.filter((j) => j.id !== jobId));
    } catch (error) {
      console.error("Failed to delete job:", error);
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <main className="relative min-h-screen bg-[var(--hero-bg)] text-white overflow-hidden">
      <ParticleField count={40} />
      <div
        className="absolute inset-0 opacity-30 animate-aurora mix-blend-screen pointer-events-none"
        style={{
          background: "linear-gradient(120deg, #1e0b3b, #4c1d95, #9d174d)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-4xl font-bold flex items-center gap-3">
            <Zap className="h-8 w-8 text-[var(--accent)]" aria-hidden />
            Virtual Try-On
          </h1>
          <p className="mt-2 text-white/60">
            Pick a garment and see how it looks on you instantly.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Catalog */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-dark rounded-3xl p-6 h-full flex flex-col"
            >
              <h2 className="font-display text-xl font-bold mb-4">Catalog</h2>

              {/* Search */}
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] mb-4"
              />

              {/* Product grid with images */}
              <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto mb-4">
                {loading ? (
                  <div className="col-span-2 flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" aria-hidden />
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <p className="col-span-2 text-sm text-white/40 text-center py-8">
                    No products found
                  </p>
                ) : (
                  filteredProducts.map((product, i) => (
                    <motion.button
                      key={product.id}
                      onClick={() => startTryOn(product)}
                      disabled={jobLoading}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`relative aspect-[3/4] rounded-lg overflow-hidden border-2 transition ${
                        selectedProduct?.id === product.id
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/50"
                          : "border-white/10 hover:border-[var(--primary)]"
                      } disabled:opacity-50`}
                    >
                      <Image
                        src={productImageUrl(product.image_path)}
                        alt={product.name}
                        fill
                        sizes="(max-width: 1024px) 40vw, 160px"
                        priority={i < 4}
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition flex items-center justify-center">
                        <span className="text-xs font-bold text-white">Try On</span>
                      </div>
                    </motion.button>
                  ))
                )}
              </div>

              {/* Pagination */}
              {!loading && (
                <div className="flex items-center justify-between text-xs text-white/60 pt-4 border-t border-white/10">
                  <span>
                    Page {currentPage} of {totalPages} ({totalCount} total)
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      onClick={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Center: Result */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-dark rounded-3xl p-6 min-h-[500px] flex flex-col"
            >
              <h2 className="font-display text-xl font-bold mb-4">Result</h2>

              {!selectedProduct && !currentJob && (
                <div className="flex-1 flex items-center justify-center text-center">
                  <div>
                    <ShoppingBag className="h-12 w-12 text-white/20 mx-auto mb-3" aria-hidden />
                    <p className="text-sm text-white/50">Select a product to start</p>
                  </div>
                </div>
              )}

              {currentJob && (
                <div className="flex-1 flex flex-col">
                  {currentJob.status === "pending" && (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <Loader2 className="h-10 w-10 text-[var(--accent)] animate-spin mx-auto mb-3" aria-hidden />
                        <p className="text-sm text-white/60">Generating try-on...</p>
                        <p className="text-xs text-white/40 mt-2">
                          This takes 30-60 seconds
                        </p>
                      </div>
                    </div>
                  )}

                  {currentJob.status === "completed" &&
                    currentJob.output_image_url && (
                      <div className="flex-1 flex flex-col">
                        <div className="relative w-full flex-1 mb-4 bg-black/30 rounded-xl overflow-hidden">
                          <Image
                            src={currentJob.output_image_url}
                            alt="Try-on result"
                            fill
                            sizes="(max-width: 1024px) 100vw, 400px"
                            unoptimized
                            className="object-contain"
                          />
                        </div>
                        <button
                          onClick={() => deleteJob(currentJob.id)}
                          className="w-full px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-sm font-semibold hover:bg-red-500/30 transition"
                        >
                          <Trash2 className="h-4 w-4 inline mr-2" aria-hidden />
                          Remove
                        </button>
                      </div>
                    )}

                  {currentJob.status === "failed" && (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" aria-hidden />
                        <p className="text-sm text-red-300">
                          {currentJob.error_message || "Try-on failed"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* Right: History */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-dark rounded-3xl p-6 h-full flex flex-col"
            >
              <h2 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-[var(--accent)]" aria-hidden />
                History
              </h2>

              <div className="flex-1 space-y-3 overflow-y-auto">
                {jobHistory.length === 0 ? (
                  <p className="text-sm text-white/40">No try-ons yet</p>
                ) : (
                  jobHistory.map((job) => (
                    <motion.div
                      key={job.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group relative p-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
                    >
                      {job.product?.image_path && (
                        <div className="relative w-full h-24 mb-2 bg-black/30 rounded-lg overflow-hidden">
                          <Image
                            src={productImageUrl(job.product.image_path)}
                            alt={job.product.name}
                            fill
                            sizes="(max-width: 1024px) 100vw, 300px"
                            className="object-cover"
                          />
                        </div>
                      )}

                      <p className="text-xs font-semibold text-white/80 truncate">
                        {job.product?.name || "Product"}
                      </p>
                      <p className="text-xs text-white/40 mt-1">
                        {new Date(job.created_at).toLocaleDateString()}
                      </p>

                      {job.status === "completed" && job.output_image_url && (
                        <button
                          onClick={() => setCurrentJob(job)}
                          className="mt-2 w-full text-xs py-1 rounded-lg bg-[var(--primary)]/20 border border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/30 transition"
                        >
                          View Result
                        </button>
                      )}

                      <button
                        onClick={() => deleteJob(job.id)}
                        className="absolute top-2 right-2 p-1 rounded-lg bg-red-500/20 text-red-400 opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </main>
  );
}
