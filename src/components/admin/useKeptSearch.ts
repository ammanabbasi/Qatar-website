"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

/** Search words that are still there when you come back: they live in the address, as on the sales list. */
export function useKeptSearch(): [string, (words: string) => void] {
  const params = useSearchParams();
  const [q, setQ] = useState(() => params.get("q") ?? "");
  const change = useCallback((words: string) => {
    setQ(words);
    const url = new URL(window.location.href);
    if (words.trim()) url.searchParams.set("q", words);
    else url.searchParams.delete("q");
    try {
      window.history.replaceState(null, "", url);
    } catch {
      // Safari allows a limited number of these a minute. The search itself still works.
    }
  }, []);
  return [q, change];
}
