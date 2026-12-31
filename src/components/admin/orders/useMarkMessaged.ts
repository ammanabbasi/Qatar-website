"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { call, CallError } from "@/components/admin/api";
import { toast } from "@/components/admin/ui";

/**
 * Notes that a WhatsApp message was opened for someone. Not useAction: tapping
 * two people one after the other must record both.
 */
export function useMarkMessaged() {
  const router = useRouter();
  const [error, setError] = useState<CallError | null>(null);
  const mark = useCallback(async (id: number) => {
    setError(null);
    try {
      await call("lead.status", { id, status: "messaged" });
      toast("Marked as messaged");
      router.refresh();
    } catch (err) {
      setError(err instanceof CallError ? err : new CallError("Not marked as messaged. Refresh the page and try again.", "unknown"));
    }
  }, [router]);
  return { mark, error };
}
