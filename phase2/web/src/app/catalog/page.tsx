import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";
import Link from "next/link";
import { Filter, X, ChevronLeft, ChevronRight } from "lucide-react";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;

  const activeCategory = typeof params.category === "string" ? params.category : null;
  const activeGender = typeof params.gender === "string" ? params.gender : null;
  const activeColor = typeof params.color === "string" ? params.color : null;
  const activeSeason = typeof params.season === "string" ? params.season : null;
  const currentPage = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1", 10));

  const PAGE_SIZE = 20;
  const offset = (currentPage - 1) * PAGE_SIZE;

  // Build base query with filters
  let countQuery = supabase.from("products").select("id", { count: "exact", head: true });
  let dataQuery = supabase.from("products").select("*");

  if (activeCategory) {
    countQuery = countQuery.eq("sub_category", activeCategory);
    dataQuery = dataQuery.eq("sub_category", activeCategory);
  }
  if (activeGender) {
    countQuery = countQuery.eq("gender", activeGender);
    dataQuery = dataQuery.eq("gender", activeGender);
  }
  if (activeColor) {
    countQuery = countQuery.eq("color", activeColor);
    dataQuery = dataQuery.eq("color", activeColor);
  }
  if (activeSeason) {
    countQuery = countQuery.eq("season", activeSeason);
    dataQuery = dataQuery.eq("season", activeSeason);
  }

  // Get total count and paginated data
  const [countResult, { data: products }] = await Promise.all([
    countQuery,
    dataQuery.range(offset, offset + PAGE_SIZE - 1),
  ]);

  const totalCount = countResult.count || 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-12 w-full flex flex-col md:flex-row gap-8">
      {/* Sidebar Filters */}
      <aside className="w-full md:w-64 flex-shrink-0 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Catalog</h1>
          <p className="text-sm text-[var(--foreground)]/60">
            Over 3,000 digital garments ready for virtual try-on.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2 text-sm">
              <Filter className="h-4 w-4" /> Filters
            </h2>
            {(activeCategory || activeGender || activeColor || activeSeason) && (
              <Link href="/catalog" className="text-xs text-[var(--destructive)] hover:underline flex items-center">
                <X className="h-3 w-3 mr-0.5" /> Clear
              </Link>
            )}
          </div>

          <FilterGroup
            title="Gender"
            paramName="gender"
            options={["Men", "Women", "Unisex", "Boys", "Girls"]}
            activeValue={activeGender}
            currentParams={params}
          />

          <FilterGroup
            title="Category"
            paramName="category"
            options={["Topwear", "Bottomwear", "Dress", "Shoes", "Bags", "Watches"]}
            activeValue={activeCategory}
            currentParams={params}
          />

          <FilterGroup
            title="Color"
            paramName="color"
            options={["Black", "White", "Blue", "Red", "Green", "Pink", "Yellow"]}
            activeValue={activeColor}
            currentParams={params}
          />

          <FilterGroup
            title="Season"
            paramName="season"
            options={["Summer", "Winter", "Fall", "Spring"]}
            activeValue={activeSeason}
            currentParams={params}
          />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-[var(--foreground)]/60">
            Showing <span className="font-semibold text-[var(--foreground)]">{products?.length || 0}</span> of <span className="font-semibold text-[var(--foreground)]">{totalCount}</span> results
            {totalCount > 0 && <span className="ml-2">• Page {currentPage} of {totalPages}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {(products as Product[] | null)?.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>

        {/* Pagination Controls */}
        {totalCount > 0 && (
          <div className="flex items-center justify-center gap-4 mt-8 pt-8 border-t border-[var(--border)]">
            {currentPage > 1 ? (
              <Link
                href={buildPaginationUrl(params, currentPage - 1)}
                className="p-2 rounded-lg transition hover:bg-[var(--primary)]/10"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-5 w-5" />
              </Link>
            ) : (
              <span className="p-2 rounded-lg opacity-30" aria-hidden>
                <ChevronLeft className="h-5 w-5" />
              </span>
            )}

            <div className="text-sm text-[var(--foreground)]/70">
              Page {currentPage} of {totalPages}
            </div>

            {currentPage < totalPages ? (
              <Link
                href={buildPaginationUrl(params, currentPage + 1)}
                className="p-2 rounded-lg transition hover:bg-[var(--primary)]/10"
                aria-label="Next page"
              >
                <ChevronRight className="h-5 w-5" />
              </Link>
            ) : (
              <span className="p-2 rounded-lg opacity-30" aria-hidden>
                <ChevronRight className="h-5 w-5" />
              </span>
            )}
          </div>
        )}

        {(!products || products.length === 0) && (
          <div className="py-24 text-center glass rounded-3xl mt-4">
            <p className="text-[var(--foreground)]/50 text-lg">No items match your filters.</p>
            <Link href="/catalog" className="mt-4 inline-block text-[var(--primary)] hover:underline font-medium">
              Clear all filters
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

function buildPaginationUrl(params: any, newPage: number): string {
  const newParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && typeof v === "string" && k !== "page") {
      newParams.set(k, v);
    }
  });
  if (newPage > 1) {
    newParams.set("page", newPage.toString());
  }
  return `/catalog${newParams.toString() ? `?${newParams.toString()}` : ""}`;
}

function FilterGroup({
  title,
  paramName,
  options,
  activeValue,
  currentParams
}: {
  title: string,
  paramName: string,
  options: string[],
  activeValue: string | null,
  currentParams: any
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-bold text-[var(--foreground)]/50 uppercase tracking-wider">{title}</h3>
      <div className="flex flex-col gap-2">
        {options.map(opt => {
          const isActive = activeValue === opt;

          // Build new search params string
          const newParams = new URLSearchParams();
          Object.entries(currentParams).forEach(([k, v]) => {
            if (v && typeof v === "string") newParams.set(k, v);
          });

          if (isActive) {
            newParams.delete(paramName);
          } else {
            newParams.set(paramName, opt);
          }

          const href = `/catalog${newParams.toString() ? `?${newParams.toString()}` : ''}`;

          return (
            <Link
              key={opt}
              href={href}
              className={`flex items-center gap-2 text-sm group ${isActive ? 'text-[var(--primary)] font-semibold' : 'text-[var(--foreground)]/70 hover:text-[var(--foreground)]'}`}
            >
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isActive ? 'bg-[var(--primary)] border-[var(--primary)] text-white' : 'border-[var(--border)] group-hover:border-[var(--primary)]/50'}`}>
                {isActive && <span className="text-[10px]">✓</span>}
              </div>
              {opt}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
