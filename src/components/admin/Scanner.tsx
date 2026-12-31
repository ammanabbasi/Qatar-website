"use client";

/** Reads barcodes with the phone camera, or from a scanner that types like a keyboard. */

import { useEffect, useRef, useState } from "react";
import { Button, Notice, Sheet } from "./ui";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"] as const;
type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };

let ready: Promise<Detector> | null = null;
/** The phone's own reader when it has one (Android); otherwise the same reader as a small file from this site. */
function detector(): Promise<Detector> {
  ready ??= (async () => {
    const native = (globalThis as { BarcodeDetector?: { new (o: object): Detector; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector;
    if (native && (await native.getSupportedFormats().catch(() => [] as string[])).includes("ean_13")) return new native({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"] });
    const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
    prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? "/scan/zxing_reader-3.1.9.wasm" : prefix + path) } });
    return new BarcodeDetector({ formats: [...FORMATS] });
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

export function ScanSheet({ open, onClose, onCode, title = "Scan a barcode" }: { open: boolean; onClose: () => void; onCode: (code: string) => void; title?: string }) {
  return <Sheet open={open} onClose={onClose} title={title}>{open && <Camera onCode={onCode} />}</Sheet>;
}

function Camera({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [torch, setTorch] = useState<boolean | null>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const report = useRef(onCode);
  useEffect(() => { report.current = onCode; }, [onCode]);

  useEffect(() => {
    let live = true;
    let stream: MediaStream | null = null;
    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setProblem("This browser cannot use the camera here. Type the barcode or the name instead.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } });
      } catch (err) {
        if (live) setProblem((err as Error).name === "NotAllowedError" ? "The camera is blocked. Allow it for this site in your browser's settings, or type the barcode instead." : "No camera was found. Type the barcode or the name instead.");
        return;
      }
      if (!live || !video.current) return stream.getTracks().forEach((t) => t.stop());
      track.current = stream.getVideoTracks()[0];
      if ((track.current.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setTorch(false);
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      let reader: Detector;
      try {
        reader = await detector();
      } catch {
        if (live) setProblem("The barcode reader did not load. Check the internet and open it again.");
        return;
      }
      // Two equal readings in a row: a blurred frame can read as a wrong number.
      let last = "";
      while (live) {
        const found = video.current && video.current.readyState >= 2 ? await reader.detect(video.current).catch(() => []) : [];
        const code = found[0]?.rawValue.trim() ?? "";
        if (live && code && code === last) {
          navigator.vibrate?.(60);
          report.current(code);
          return;
        }
        if (code) last = code;
        await new Promise((r) => setTimeout(r, 90));
      }
    })();
    return () => {
      live = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (problem) return <Notice tone="gold">{problem}</Notice>;
  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-panel bg-black">
        <video ref={video} playsInline muted className="aspect-[4/3] w-full object-cover" />
        <span aria-hidden className="absolute inset-x-[12%] inset-y-[30%] rounded-xl border-3 border-gold" />
      </div>
      <p className="text-soft">Hold the barcode inside the frame.</p>
      {torch !== null && (
        <Button onClick={() => { const on = !torch; void track.current?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); setTorch(on); }}>{torch ? "Light off" : "Light on"}</Button>
      )}
    </div>
  );
}

/**
 * A USB or Bluetooth scanner types the number very fast and presses Enter.
 * Listens while nothing is being typed in; a search box handles its own Enter.
 */
export function useKeyboardScanner(onCode: (code: string) => void, on = true): void {
  const report = useRef(onCode);
  useEffect(() => { report.current = onCode; }, [onCode]);
  useEffect(() => {
    if (!on) return;
    let typed = "";
    let at = 0;
    const press = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, dialog") || e.ctrlKey || e.metaKey || e.altKey) return;
      const now = performance.now();
      if (now - at > 80) typed = "";
      at = now;
      if (e.key === "Enter") {
        if (typed.length >= 6) { e.preventDefault(); report.current(typed); }
        typed = "";
      } else if (e.key.length === 1) typed += e.key;
    };
    window.addEventListener("keydown", press, true);
    return () => window.removeEventListener("keydown", press, true);
  }, [on]);
}
