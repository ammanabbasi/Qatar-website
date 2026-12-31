/** WhatsApp messages in the customer's language. The owner reads each one and presses send. */

import { formatDh, fullDay } from "@/components/admin/format";

type Language = "en" | "ar";

const hello = (language: Language, name: string) =>
  language === "ar" ? `مرحباً${name ? ` ${name}` : ""}، معك ABK.` : `Hello${name ? ` ${name}` : ""}, this is ABK.`;

export function itemWaitingMessage(p: { language: Language; name: string; item: string; qty: number; priceDh: number | null; available: boolean }): string {
  if (p.language === "ar") {
    if (!p.available) return `${hello("ar", p.name)} طلبك (${p.item}) مسجل عندنا، وسنراسلك فور توفره.`;
    const price = p.priceDh === null ? "" : ` السعر ${formatDh(p.priceDh)} للقطعة.`;
    return `${hello("ar", p.name)} بخصوص طلبك: ${p.item} متوفر الآن.${price} هل نحجز لك الكمية المطلوبة (${p.qty})؟`;
  }
  if (!p.available) return `${hello("en", p.name)} We have your request for ${p.item} and will message you as soon as it is here.`;
  const price = p.priceDh === null ? "" : ` It is ${formatDh(p.priceDh)} each.`;
  return `${hello("en", p.name)} The ${p.item} you asked about is here now.${price} Shall we hold ${p.qty} for you?`;
}

export function cartMessage(p: { language: Language; name: string; ref: string; lines: string[]; totalDh: number | null }): string {
  const list = p.lines.join("\n");
  if (p.language === "ar") {
    const total = p.totalDh === null ? "سنؤكد لك السعر." : `الإجمالي ${formatDh(p.totalDh)}.`;
    return `${hello("ar", p.name)} وصلنا طلبك ${p.ref}:\n${list}\n${total}\nهل نؤكد الطلب؟`;
  }
  const total = p.totalDh === null ? "We will confirm the price." : `Total ${formatDh(p.totalDh)}.`;
  return `${hello("en", p.name)} We received your order ${p.ref}:\n${list}\n${total}\nShall we confirm it?`;
}

export type OnlineMessage = "ready_delivery" | "ready_pickup" | "unpaid" | "about";

export function onlineMessage(kind: OnlineMessage, language: Language, name: string, ref: string): string {
  const words: Record<OnlineMessage, [en: string, ar: string]> = {
    ready_delivery: [`Your order ${ref} is ready. When is a good time to deliver it?`, `طلبك ${ref} جاهز. متى يناسبك التوصيل؟`],
    ready_pickup: [`Your order ${ref} is ready to collect from the shop.`, `طلبك ${ref} جاهز للاستلام من المحل.`],
    unpaid: [`We saw your order ${ref}, but the payment was not finished. Can we help you complete it?`, `وصلنا طلبك ${ref} لكن الدفع لم يكتمل. هل نساعدك في إتمامه؟`],
    about: [`This is about your order ${ref}.`, `بخصوص طلبك ${ref}.`],
  };
  return `${hello(language, name)} ${words[kind][language === "ar" ? 1 : 0]}`;
}

export function jobMessage(p: { language: Language; name: string; title: string; status: string; day: string | null }): string {
  const ar = p.language === "ar";
  const start = hello(p.language, p.name);
  if (p.status === "done") return `${start} ${ar ? "سيارتك جاهزة." : "Your car is ready."}`;
  if (p.status === "booked" && p.day) return `${start} ${ar ? `سيارتك محجوزة يوم ${fullDay(p.day)} (${p.title}).` : `Your car is booked for ${fullDay(p.day)} (${p.title}).`}`;
  if (p.status === "booked") return `${start} ${ar ? `استلمنا حجزك (${p.title}). أي يوم يناسبك؟` : `We have your booking (${p.title}). Which day suits you?`}`;
  return `${start} ${ar ? `بخصوص سيارتك (${p.title}).` : `This is about your car (${p.title}).`}`;
}
