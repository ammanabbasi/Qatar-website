import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { ONLINE_PAYMENTS_ON } from "@/lib/payments/switch";
import { routing } from "./routing";
import { withoutOnlinePayment } from "./without-online-payment";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const messages = (await import(`../../messages/${locale}.json`)).default;
  return {
    locale,
    messages: ONLINE_PAYMENTS_ON ? messages : withoutOnlinePayment(messages, locale),
  };
});
