"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, Shirt, LayoutGrid, LogIn, LogOut, UserCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/catalog", label: "Catalog", icon: LayoutGrid },
  { href: "/search", label: "AI Search", icon: Search },
  { href: "/tryon", label: "Try On", icon: Shirt },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  // If on home, header is dark over the hero until scrolled
  const headerClass = isHome && !scrolled
    ? "bg-transparent text-white border-transparent" 
    : "glass-header shadow-sm";

  const linkClass = (active: boolean) => 
    isHome && !scrolled
      ? (active ? "text-white" : "text-white/60 hover:text-white")
      : (active ? "text-[var(--primary)]" : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]");

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${headerClass}`}>
      <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="font-display font-bold text-xl tracking-tight cursor-pointer flex items-center gap-1 group"
        >
          <span className={isHome && !scrolled ? "text-white" : "text-[var(--foreground)]"}>Try</span>
          <span className={isHome && !scrolled ? "gradient-text-aurora" : "text-[var(--primary)]"}>ON</span>
          <motion.div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 relative">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-ring z-10 ${linkClass(active)}`}
              >
                {active && (
                  <motion.div
                    layoutId="header-active-pill"
                    className={`absolute inset-0 rounded-full -z-10 ${isHome && !scrolled ? 'bg-white/10' : 'bg-[var(--primary)]/10'}`}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">{l.label}</span>
              </Link>
            );
          })}

          <div className="w-px h-6 bg-[var(--border)] mx-1" aria-hidden />
          
          <ThemeToggle isTransparent={isHome && !scrolled} />

          {email ? (
            <div className="ml-2 flex items-center gap-2">
              <Link
                href="/account"
                className={`flex items-center gap-1.5 text-xs transition-colors ${isHome && !scrolled ? 'text-white/60 hover:text-white' : 'text-[var(--foreground)]/60 hover:text-[var(--foreground)]'}`}
                title={email}
              >
                <UserCircle2 className="h-5 w-5" aria-hidden />
                <span className="hidden md:inline max-w-[120px] truncate">{email}</span>
              </Link>
              <button
                onClick={signOut}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  isHome && !scrolled 
                    ? 'border-white/20 text-white hover:bg-white/10' 
                    : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]'
                }`}
              >
                <LogOut className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={`ml-2 flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-ring ${
                isHome && !scrolled 
                  ? 'bg-white text-[var(--hero-bg)] hover:scale-105'
                  : 'bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 shadow-md shadow-[var(--primary-glow)] hover:shadow-lg'
              }`}
            >
              <LogIn className="h-4 w-4" aria-hidden />
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
