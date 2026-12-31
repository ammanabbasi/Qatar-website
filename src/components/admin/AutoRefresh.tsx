"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Brings in new orders by itself, only while the screen is being looked at. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible") router.refresh(); };
    const timer = setInterval(look, seconds * 1000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [router, seconds]);
  return null;
}
