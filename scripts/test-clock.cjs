/**
 * Starts a program at another time, for tests; its clock runs on from there:
 *
 *   TEST_NOW=2027-03-01T01:00:00+03:00 NODE_OPTIONS="--require ./scripts/test-clock.cjs" npx next start -p 3418
 */
const shift = Number((process.env.TEST_CLOCK_SHIFT ??= String(Date.parse(process.env.TEST_NOW ?? "") - Date.now())));
if (!Number.isFinite(shift)) throw new Error("TEST_NOW is not a time.");

const now = () => Real.now() + shift;
const Real = Date;
globalThis.Date = new Proxy(Real, {
  construct: (_, args, target) => Reflect.construct(Real, args.length ? args : [now()], target),
  apply: () => new Real(now()).toString(),
  get: (_, key) => (key === "now" ? now : Reflect.get(Real, key)),
});
