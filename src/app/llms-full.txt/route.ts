import { getCatalogue } from "@/lib/catalogue";
import { buildLlms } from "@/lib/llms";

/**
 * Built once and kept, like a page: getCatalogue() gives it the "catalogue"
 * tag and the 60-second refresh. Cache headers are set in next.config.ts.
 */
export const dynamic = "force-static";

export async function GET() {
  const { llmsFullTxt } = buildLlms(await getCatalogue());
  return new Response(llmsFullTxt, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
