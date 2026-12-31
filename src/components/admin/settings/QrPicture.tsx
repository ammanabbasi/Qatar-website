/** A QR code drawn in the browser, so the link is never sent anywhere to make the picture. */

import { qrCode } from "./qr";

export function QrPicture({ text, label }: { text: string; label: string }) {
  let modules: boolean[][];
  try {
    modules = qrCode(text);
  } catch {
    return null; // too long for a code: the link and Copy still work
  }
  const size = modules.length + 8; // four light modules all round
  const path = modules.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join("");
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="aspect-square w-full max-w-64 rounded-key border border-line bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}
