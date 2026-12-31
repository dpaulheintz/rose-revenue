import type { Metadata, Viewport } from "next";
import "@/src/crm/crm.css";

export const metadata: Metadata = {
  title: { default: "Rose Revenue CRM", template: "%s · Rose Revenue CRM" },
  description: "Private.",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};
export const viewport: Viewport = { themeColor: "#fffdfb", colorScheme: "light" };

export default function CrmLayout({ children }: LayoutProps<"/crm">) {
  return <div className="crm-root">{children}</div>;
}
