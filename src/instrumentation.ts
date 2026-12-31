/**
 * Server start (Node.js runtime only). Prepares the admin and the live
 * catalogue (src/lib/admin/boot.ts) and starts the background order sweep
 * (src/lib/payments/sweep.ts) inside the long-lived Railway server. Not on
 * Vercel (serverless: nothing keeps a timer alive between requests) and not
 * without a database (local runs and unit tests keep orders in memory).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VERCEL || !process.env.DATABASE_URL?.trim()) return;
  // The admin's tables, first copy of the products and fresh pages. Not awaited: the website answers meanwhile.
  // A fault while loading either of these must not stop the website itself.
  try {
    const { startAdmin } = await import("./lib/admin/boot");
    startAdmin();
  } catch (err) {
    console.error(`[admin] could not start: ${err instanceof Error ? err.message : err}`);
  }
  if (process.env.ORDER_SWEEP_DISABLED === "1") return; // kill switch (and for deterministic test runs)
  try {
    const { startOrderSweep } = await import("./lib/payments/sweep");
    startOrderSweep();
  } catch (err) {
    console.error(`[sweep] could not start: ${err instanceof Error ? err.message : err}`);
  }
}
