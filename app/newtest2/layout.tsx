import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import "./n2.css";

// Display and mono fonts for /newtest2 only; they hang off .n2-root, so no other
// route sees them. Body text reuses the Geist the root layout already loads
// (--font-geist), which keeps one more Google Fonts request out of the build.
const display = Archivo({ subsets: ["latin"], weight: ["600", "700"], variable: "--n2-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--n2-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Rose Revenue: own your entire operating system",
  description: "One custom operating system in place of a dozen rented apps. Your code in your GitHub. Your data, yours.",
  alternates: { canonical: "/newtest2" },
  // A test route: keep it out of search.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#060708" };

export default function Newtest2Layout({ children }: LayoutProps<"/newtest2">) {
  return <div className={`n2-root ${display.variable} ${mono.variable}`}>{children}</div>;
}
