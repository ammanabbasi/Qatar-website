/** The admin's own page frame: none of the website's styles, menus, chat or analytics load here. Strangers get it too, so it names nothing. */

import type { Metadata, Viewport } from "next";
import { fontArabic, fontSans } from "@/lib/fonts";
import "./admin.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#171b21" };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontArabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
