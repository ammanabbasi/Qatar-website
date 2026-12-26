// Shared rhythm for the Privacy and Terms pages: a plain heading over muted
// body text, inside the pages' reading column. A blank line in the message
// starts a new paragraph.
export function LegalSection({
  title,
  body,
  id,
}: {
  title: string;
  body: string;
  /** Anchor for deep links, e.g. /terms#ppf-bookings. */
  id?: string;
}) {
  return (
    <section id={id} className={id ? "scroll-mt-24" : undefined}>
      <h2 className="text-title-sm font-semibold">{title}</h2>
      {body.split("\n\n").map((paragraph) => (
        <p key={paragraph} className="mt-2 text-body text-(--color-text-muted)">{paragraph}</p>
      ))}
    </section>
  );
}
