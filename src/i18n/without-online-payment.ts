/**
 * What messages/*.json says while online payment is switched off
 * (ONLINE_PAYMENTS_ON in src/lib/payments/switch.ts). The JSON keeps the
 * wording for paying online; each line below is one change to it: which text,
 * the words to replace, and the words shown instead.
 *
 * Words that are no longer in the JSON stop the build, so editing a text there
 * can't quietly put online payment back on the site.
 */

type Locale = "en" | "ar";
type Change = [text: string, from: string | RegExp, to: string];

export const CHANGES: Record<Locale, Change[]> = {
  en: [
    ["Contact.orderBody", "Order on this website or on WhatsApp.", "Order from the cart on this website or message us on WhatsApp."],
    ["Contact.orderBody", "Pay online through SADAD, or on delivery or pickup when you order on WhatsApp.", "You pay on delivery or pickup, by cash, card or bank transfer / Fawran."],

    ["Privacy.section1Body", "a shopping cart and online ordering. You can pay online through SADAD, or order with us on WhatsApp and pay on delivery or pickup.", "a shopping cart; orders are sent to us on WhatsApp and paid on delivery or pickup."],
    ["Privacy.section1Body", "Card details are entered on SADAD's secure page and never reach our servers, so we never see or store card numbers.", "Card details for earlier online payments were entered on our payment provider's secure page and never reached our servers, so we never saw or stored card numbers."],
    ["Privacy.section1Body", "plus the name, mobile number, email and address details you type at checkout", "plus any name, mobile number, email and address details you typed at checkout"],
    ["Privacy.section1Body", "only if you place an online order, send it to us on WhatsApp, or tap", "only if you send it to us on WhatsApp, or tap"],
    ["Privacy.section1Body", "email (optional unless you pay online)", "email (optional)"],
    ["Privacy.section1Body", "(g) If you place an online order, or pay online for a PPF booking,", "(g) If you placed an online order, or paid online for a PPF booking, while we took online payments,"],
    ["Privacy.section1Body", "or campaign tags are sent from our website's server", "or campaign tags were sent from our website's server"],
    ["Privacy.section1Body", "SADAD processes the payment under its own terms and sends us the payment result", "Our payment provider processed the payment under its own terms and sent us the payment result"],
    ["Privacy.section3Body", " To take an online payment we use SADAD, which processes the payment under its own terms and sends us the payment result.", ""],

    ["Terms.section4Body", "For fixed-price packages you can pay online when booking (through SADAD) with a 5% online payment discount (rounded down to whole riyals), or pay the full package price at handover", "You pay the full package price at handover"],
    ["Terms.section4Body", "(online payments go back to the card used)", "(earlier online payments go back to the card used)"],
    ["Terms.section9Body", /You can order from the website cart in two ways\.[\s\S]*Items priced on WhatsApp must use this route\./, "Orders from the website cart are sent to us on WhatsApp. We confirm availability, the total and the delivery time before anything is charged, and you pay on delivery or pickup by cash, card or bank transfer / Fawran."],
    ["Terms.section9Body", "applies the same way to online orders, and is confirmed with your total on WhatsApp for WhatsApp orders", "and is confirmed with your total on WhatsApp"],
    ["Terms.section10Body", "online payments are refunded to the card used", "earlier online payments are refunded to the card used"],

    ["Cart.howStep2", "Pay online now, or send your order on WhatsApp and pay later.", "Send your order on WhatsApp. The message is already written for you."],
    ["Cart.howStep3", "Orders paid later are paid on delivery or pickup:", "You pay on delivery or pickup:"],
    ["Cart.paymentChecking", " with SADAD", ""],
    ["Cart.paymentCancelled", "try again, or order on WhatsApp and pay later", "order on WhatsApp and pay on delivery or pickup"],
    // The payment choice itself is hidden; these keep SADAD out of the page source too.
    ["Cart.payOnlineHint", ", secured by SADAD", ""],
    ["Cart.payHint", "SADAD's secure page", "a secure page"],

    ["PpfInstall.paymentCancelled", ", or book again to pay online", ""],

    // The order page of someone who paid, or tried to, before the switch.
    ["Order.failedBody", "You can try again, or order on WhatsApp and pay later.", "You can still order on WhatsApp and pay later."],
    ["Order.txnLabel", "SADAD reference", "Payment reference"],
    ["Order.pendingStale", "SADAD's confirmation", "the payment to be confirmed"],
  ],
  ar: [
    ["Contact.orderBody", "اطلب من هذا الموقع أو عبر واتساب.", "اطلب من سلة هذا الموقع أو راسلنا عبر واتساب."],
    ["Contact.orderBody", "ادفع عبر الإنترنت من خلال SADAD، أو عند التوصيل أو الاستلام إذا طلبت عبر واتساب.", "تدفع عند التوصيل أو الاستلام نقداً أو بالبطاقة أو بتحويل بنكي / فوران."],

    ["Privacy.section1Body", "مع سلة تسوق وطلب عبر الإنترنت. يمكنك الدفع عبر الإنترنت من خلال SADAD، أو الطلب معنا عبر واتساب والدفع عند التوصيل أو الاستلام.", "مع سلة تسوق، وتُرسَل الطلبات إلينا عبر واتساب ويتم الدفع عند التوصيل أو الاستلام."],
    ["Privacy.section1Body", "وتُدخل بيانات بطاقتك في صفحة SADAD الآمنة ولا تصل إلى خوادمنا، فلا نطلع على أرقام البطاقات ولا نحتفظ بها.", "أما بيانات البطاقات في المدفوعات السابقة عبر الإنترنت فقد أُدخلت في الصفحة الآمنة لمزوّد خدمة الدفع ولم تصل إلى خوادمنا، فلم نطلع على أرقام البطاقات ولم نحتفظ بها."],
    ["Privacy.section1Body", "والاسم ورقم الجوال والبريد الإلكتروني وتفاصيل العنوان التي تكتبها عند إتمام الطلب، وتُحفظ جميعها", "وأي اسم أو رقم جوال أو بريد إلكتروني أو تفاصيل عنوان كتبتها عند إتمام الطلب، وتُحفظ جميعها"],
    ["Privacy.section1Body", "إلا إذا قدّمت طلباً عبر الإنترنت أو أرسلتها إلينا عبر واتساب أو ضغطت", "إلا إذا أرسلتها إلينا عبر واتساب أو ضغطت"],
    ["Privacy.section1Body", "البريد الإلكتروني (اختياري ما لم تدفع عبر الإنترنت)", "البريد الإلكتروني (اختياري)"],
    ["Privacy.section1Body", "(ز) إذا قدّمت طلباً عبر الإنترنت، أو دفعت عبر الإنترنت لحجز تركيب، تُرسَل بياناتك", "(ز) إذا سبق أن قدّمت طلباً عبر الإنترنت، أو دفعت عبر الإنترنت لحجز تركيب، فقد أُرسلت بياناتك"],
    ["Privacy.section1Body", "وتُرسَل نسخة منها بالبريد الإلكتروني إلى صندوق بريد فريق ABK (المستضاف لدى Hostinger). وتعالج SADAD الدفع وفق شروطها الخاصة وترسل إلينا نتيجة الدفع", "وأُرسلت نسخة منها بالبريد الإلكتروني إلى صندوق بريد فريق ABK (المستضاف لدى Hostinger). وعالج مزوّد خدمة الدفع عملية الدفع وفق شروطه الخاصة وأرسل إلينا نتيجتها"],
    ["Privacy.section3Body", " ولإتمام الدفع عبر الإنترنت نستخدم SADAD، التي تعالج الدفع وفق شروطها الخاصة وترسل إلينا نتيجة الدفع.", ""],

    ["Terms.section4Body", "وفي الباقات ذات السعر الثابت يمكنك الدفع عبر الإنترنت عند الحجز (عبر SADAD) مع خصم 5% للدفع الإلكتروني (مقرّباً للأسفل إلى أقرب ريال)، أو دفع سعر الباقة كاملاً عند التسليم", "وتدفع سعر الباقة كاملاً عند التسليم"],
    ["Terms.section4Body", "(وتعود المبالغ المدفوعة عبر الإنترنت إلى البطاقة المستخدمة)", "(وتعود المبالغ التي سبق دفعها عبر الإنترنت إلى البطاقة المستخدمة)"],
    ["Terms.section9Body", /يمكنك الطلب من سلة الموقع بطريقتين\.[\s\S]*وهذه هي الطريقة المتاحة للمنتجات التي تُسعَّر عبر واتساب\./, "تُرسَل الطلبات من سلة الموقع إلينا عبر واتساب، ونؤكد التوفر والمجموع وموعد التوصيل قبل أي دفع، وتدفع عند التوصيل أو الاستلام نقداً أو بالبطاقة أو بتحويل بنكي / فوران."],
    ["Terms.section9Body", "ويُطبَّق بالطريقة نفسها على الطلبات عبر الإنترنت، ويُؤكَّد مع المجموع على واتساب في الطلبات المرسلة عبر واتساب", "ويُؤكَّد مع المجموع على واتساب"],
    ["Terms.section10Body", "تُردّ المبالغ المدفوعة عبر الإنترنت إلى البطاقة المستخدمة في الدفع", "تُردّ المبالغ التي سبق دفعها عبر الإنترنت إلى البطاقة المستخدمة في الدفع"],

    ["Cart.howStep2", "ادفع الآن عبر الإنترنت، أو أرسل طلبك عبر واتساب وادفع لاحقاً.", "أرسل طلبك عبر واتساب، فالرسالة مكتوبة لك مسبقاً."],
    ["Cart.howStep3", "تُدفع الطلبات المؤجلة عند التوصيل أو الاستلام", "وتدفع عند التوصيل أو الاستلام"],
    ["Cart.paymentChecking", " مع SADAD", ""],
    ["Cart.paymentCancelled", "حاول مجدداً، أو اطلب عبر واتساب وادفع لاحقاً", "اطلب عبر واتساب وادفع عند التوصيل أو الاستلام"],
    ["Cart.payOnlineHint", "، بحماية SADAD", ""],
    ["Cart.payHint", "صفحة SADAD الآمنة", "صفحة آمنة"],

    ["PpfInstall.paymentCancelled", "، أو احجز مجدداً للدفع إلكترونياً", ""],

    ["Order.failedBody", "يمكنك المحاولة مجدداً، أو الطلب عبر واتساب والدفع لاحقاً.", "ما زال بإمكانك الطلب عبر واتساب والدفع لاحقاً."],
    ["Order.txnLabel", "مرجع SADAD", "مرجع الدفع"],
    ["Order.pendingStale", "تأكيد SADAD", "تأكيد الدفع"],
  ],
};

export function withoutOnlinePayment<T extends object>(messages: T, locale: Locale): T {
  const out = { ...messages } as Record<string, Record<string, string>>;
  for (const [text, from, to] of CHANGES[locale]) {
    const [space, key] = text.split(".");
    const before = out[space]?.[key] ?? "";
    const after = before.replace(from, () => to);
    if (after === before) {
      throw new Error(`messages/${locale}.json: ${text} no longer says "${from}". Update src/i18n/without-online-payment.ts.`);
    }
    out[space] = { ...out[space], [key]: after };
  }
  return out as T;
}
