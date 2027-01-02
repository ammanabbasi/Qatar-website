/**
 * Online payment (SADAD) for the whole site: both payment screens, every price
 * and sentence about paying online, the search data and /llms*.txt.
 *
 * Off since 2026-12-31: ABK isn't using SADAD for now (owner). To bring it
 * back, set this to true, run `npm run test:text` with UPDATE_FIXTURE=1 and release. All of its
 * wording is still here, next to what is shown meanwhile
 * (src/i18n/without-online-payment.ts and wherever this constant is read).
 *
 * It brings back a 5% discount on PPF paid online (PPF_ONLINE_DISCOUNT_PERCENT):
 * ask the owner first, a discount may need a permit (2027-01-01).
 *
 * It only stops NEW payments. One already started or made keeps working:
 * SADAD's return and webhook routes, order pages, emails and the order sweep
 * don't read it, so SADAD_SECRET_KEY has to stay set.
 */
export const ONLINE_PAYMENTS_ON: boolean = false;
