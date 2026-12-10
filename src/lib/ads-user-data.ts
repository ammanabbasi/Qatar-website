import { isEmail, normaliseQatarMobile, toLatinDigits } from "@/lib/payments/validate";

/**
 * Google Ads enhanced conversions: the `user_data` object the Google tag
 * attaches to the next Ads conversion on the page.
 *
 * Only what the customer typed into a form they are submitting: email and
 * mobile. The tag normalises and SHA-256-hashes both in the browser before
 * anything leaves the page. Address fields are left out on purpose: Google
 * matches on name + street + postcode together, and Qatar has no postcodes.
 *
 * Returns null when there is nothing usable, so callers send nothing.
 */
export type AdsUserData = { email?: string; phone_number?: string };

export function adsUserData(opts: { email?: string; mobile?: string }): AdsUserData | null {
  const out: AdsUserData = {};
  const email = opts.email?.trim().toLowerCase();
  if (email && isEmail(email)) out.email = email;
  const phone = opts.mobile ? toE164(opts.mobile) : null;
  if (phone) out.phone_number = phone;
  return out.email || out.phone_number ? out : null;
}

/**
 * Qatar mobiles in any of the forms the site accepts (3xxx xxxx, +974…,
 * 00974…, Arabic-keyboard digits) become +974XXXXXXXX. A number typed with
 * its own country code (+966…, 00971…) is kept as E.164. A bare local number
 * that is not a Qatar mobile is dropped: its country can't be known.
 */
function toE164(value: string): string | null {
  const qa = normaliseQatarMobile(value);
  if (qa) return qa;
  const compact = toLatinDigits(value).replace(/[\s()-]/g, "");
  const m = /^(?:\+|00)([1-9]\d{7,14})$/.exec(compact);
  return m ? `+${m[1]}` : null;
}
