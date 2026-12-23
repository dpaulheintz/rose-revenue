import type { Metadata, Viewport } from "next";
import "./n2.css";

// No fonts of its own: /newtest2 uses the ones the root layout already loads
// (Instrument Serif, Geist, Geist Mono), the same as the live homepage.
export const metadata: Metadata = {
  title: "Rose Revenue: your tools, your data",
  description: "One custom tool for your business, built around how you work. Everything in one place, and all of it yours.",
  alternates: { canonical: "/newtest2" },
  // A test route: keep it out of search.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#020d02" };

export default function Newtest2Layout({ children }: LayoutProps<"/newtest2">) {
  return <div className="n2-root">{children}</div>;
}
