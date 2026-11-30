import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Shell } from "@/components/shell";
import { bootScript } from "@/lib/boot-script";
import { SettingsEffects } from "@/lib/store/settings";
import "./globals.css";

// Self-hosted from @fontsource-variable so builds need no network and Next can size the fallback font.
const atkinson = localFont({
  src: [
    { path: "../../node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2", weight: "200 800", style: "normal" },
    { path: "../../node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2", weight: "200 800", style: "normal" },
  ],
  variable: "--font-atkinson",
  display: "swap",
});

// Big Shoulders Stencil (SIL OFL), self-hosted: the stencil caps for short labels and page names.
const stencil = localFont({
  src: [
    { path: "../../assets/fonts/big-shoulders-stencil-latin.woff2", weight: "100 900", style: "normal" },
    { path: "../../assets/fonts/big-shoulders-stencil-latin-ext.woff2", weight: "100 900", style: "normal" },
  ],
  variable: "--font-stencil-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "First Step",
  description: "One small step at a time. A voice-first app for starting things, set on a hand-cranked paper stage.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${stencil.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Script id="theme" strategy="beforeInteractive">
          {bootScript}
        </Script>
        <SettingsEffects />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
