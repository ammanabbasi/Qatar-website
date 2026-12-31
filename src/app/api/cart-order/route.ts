/** A cart order on its way to WhatsApp: saved first, so it is never lost. The page opens WhatsApp whatever this answers. */

import { savePublicLead } from "@/lib/admin/public-lead";
import { saveCartLead } from "@/lib/admin/services/leads";

export function POST(request: Request) {
  return savePublicLead(request, "cart-order", saveCartLead);
}
