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

export const metadata: Metadata = {
  title: "First Step",
  description: "One small step at a time. A voice-first app for starting things, with Wren on an old tree at dusk.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} h-full antialiased`} suppressHydrationWarning>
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
