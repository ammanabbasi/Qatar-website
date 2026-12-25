import type { ReactNode } from "react";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";

/**
 * Every WhatsApp link in the quote window. The class names and data attributes
 * are what instrumentation-client.ts and Plausible read, so keep them.
 */
export function WhatsApp({ href, placement, bookingRef, priceQar, onOpen, className, label, children }: {
  href: string;
  placement: string;
  bookingRef?: string;
  priceQar?: number;
  onOpen: (placement: string, ref?: string) => void;
  className: string;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      data-placement={bookingRef ? "ppf_booking" : placement}
      {...(bookingRef && { "data-order-ref": bookingRef, "data-conversion-value": priceQar, "data-conversion-currency": "QAR" })}
      onClick={() => onOpen(placement, bookingRef)}
      className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${className}`}
    >
      <WhatsAppIcon className="size-6 text-[#11783d]" />
      {children}
    </a>
  );
}
