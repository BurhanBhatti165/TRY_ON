import type { Metadata } from "next";
import { Syne, Manrope } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import NoiseOverlay from "@/components/NoiseOverlay";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TryON - See It On You. Before You Buy.",
  description: "AI-powered fashion search and virtual try-on.",
};

// Inline script to prevent theme flash
const themeScript = `
  (function() {
    try {
      var stored = localStorage.getItem('tryon-theme');
      var dark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
      if (dark) document.documentElement.setAttribute('data-theme', 'dark');
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${syne.variable} ${manrope.variable} antialiased selection:bg-purple-500/30 min-h-screen flex flex-col`}
      >
        <NoiseOverlay />
        <Header />
        <main className="flex-1 flex flex-col">{children}</main>
        
        {/* Dark Footer */}
        <footer className="relative border-t border-[var(--border)] overflow-hidden bg-[var(--hero-bg)] text-white/70 py-12 md:py-16">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_bottom_center,_var(--tw-gradient-stops))] from-fuchsia-900 via-purple-900 to-transparent pointer-events-none" />
          
          <div className="mx-auto max-w-7xl px-4 relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <div className="font-display font-bold text-2xl tracking-tight flex items-center gap-1">
                <span className="text-white">Try</span>
                <span className="gradient-text-aurora">ON</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              </div>
              <p className="mt-2 text-sm text-white/50 max-w-xs">
                The next generation of fashion discovery. Try before you buy with AI.
              </p>
            </div>
            
            <div className="flex gap-8 text-sm font-medium">
              <a href="#" className="hover:text-white transition-colors">Catalog</a>
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
