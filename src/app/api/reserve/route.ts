/** "Enquire & Reserve": saves who is waiting for an item. The page opens WhatsApp afterwards, whatever this answers. */

import { savePublicLead } from "@/lib/admin/public-lead";
import { saveReservation } from "@/lib/admin/services/leads";

export function POST(request: Request) {
  return savePublicLead(request, "reserve", saveReservation);
}
