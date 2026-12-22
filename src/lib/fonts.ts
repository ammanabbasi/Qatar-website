import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";

// Inter — the closest open-licence match to SF Pro. One family for every
// size; hierarchy comes from weight, size and tracking, not a second face.
export const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

// Arabic — IBM Plex Sans Arabic for body AND headings so the RTL site stays
// as restrained as the LTR one.
// `preload: false` keeps the four Arabic weight files out of English <head>
// preloads (this module is shared by both locales).
// `display: "optional"` eliminates late webfont-swap CLS on cold-cache mobile
// (PSI measured 0.147 CLS on /ar because Android lacks `local(Arial)` for the
// generated fallback face): cached/fast visits render IBM Plex Sans Arabic
// immediately with 0 CLS, while cold throttled connections keep the native
// Arabic system font on first paint without reflowing mid-load.
export const fontArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-plex-arabic",
  display: "optional",
  preload: false,
  adjustFontFallback: true,
  fallback: ["Noto Sans Arabic", "Segoe UI", "Tahoma", "sans-serif"],
  weight: ["400", "500", "600", "700"],
});
