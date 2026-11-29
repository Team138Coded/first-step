import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Script from "next/script";
import { Shell } from "@/components/shell";
import { bootScript } from "@/lib/boot-script";
import { SettingsEffects } from "@/lib/store/settings";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "First Step",
  description: "One small step at a time. A calm, voice-first app for starting things.",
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
