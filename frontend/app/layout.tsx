import type { Metadata, Viewport } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import { AuthProvider } from "@/lib/AuthProvider";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

// Literata was drawn for long-form reading on screens: answers are read, not skimmed.
const literata = Literata({ subsets: ["latin"], axes: ["opsz"], variable: "--font-reading-face", style: ["normal", "italic"], display: "swap" });
// A compact grotesk for the controls, so the interface stays quiet beside the reading text.
const grotesk = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-ui-face", display: "swap" });
// Tabular figures for page numbers, match scores and verified values.
const mono = localFont({ src: "./fonts/GeistMonoVF.woff", variable: "--font-data-face", weight: "100 900" });

export const metadata: Metadata = {
  title: "Lumen",
  description: "Ask questions about your documents and check every answer against the page it came from.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1f5" },
    { media: "(prefers-color-scheme: dark)", color: "#08090b" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${literata.variable} ${grotesk.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
