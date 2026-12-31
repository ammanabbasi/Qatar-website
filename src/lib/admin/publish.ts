/** Tells the website that something it shows has changed. */

import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { CATALOGUE_TAG, forgetCatalogue } from "@/lib/catalogue";
import { refreshWebsite } from "@/lib/catalogue/refresh";

/**
 * From a route: marks every catalogue page stale, then visits them once the
 * answer is sent. "max" = visitors keep getting the old copy while the new
 * one is made, so a database problem can never leave a page empty.
 */
export function publishWebsite(first: string[] = []): void {
  forgetCatalogue();
  revalidateTag(CATALOGUE_TAG, "max");
  after(() => refreshWebsite(first));
}

let timer: ReturnType<typeof setTimeout> | null = null;

/**
 * From work that runs outside a request (the order sweep) or while a page is
 * being made, where a tag cannot be marked: pages refresh themselves a minute
 * after they were made, so they are visited just after that.
 */
export function websiteNeedsRefresh(): void {
  forgetCatalogue();
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void refreshWebsite();
  }, 61_000);
  timer.unref?.();
  void refreshWebsite();
}
