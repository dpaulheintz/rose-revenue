"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders marketing-site-only extras (grain overlay, analytics) everywhere
 * except /crm (private) and /demo, a self-contained sales demo that must make no
 * tracking or other network requests beyond its fonts.
 */
export default function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/demo") || pathname?.startsWith("/crm")) return null;
  return children;
}
