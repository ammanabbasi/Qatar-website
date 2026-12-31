"use client";

/** New website orders show up by themselves while the list is on screen. */

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = (after: number) => {
      if (document.visibilityState !== "visible" || Date.now() - last < after) return;
      last = Date.now();
      router.refresh(); // keeps the scroll where it is
    };
    const timer = setInterval(() => refresh(0), seconds * 1000);
    const back = () => refresh(seconds * 1000);
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [router, seconds]);
  return null;
}
