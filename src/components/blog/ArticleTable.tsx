import type { ArticleTable as Table } from "@/data/articles";

/** Longest text (characters) a column may hold and still count as narrow on a phone. */
const NARROW = 14;

/**
 * A guide's comparison table. From sm up it is the plain table. On phones a wide
 * table used to hide its last columns, usually the prices, off the screen, so
 * the layout follows what the columns hold:
 *  - "fit":   every value is short, so the table simply fits the screen;
 *  - "merge": one long column before three or more short ones (car, class,
 *             prices): the long one moves under the row's name;
 *  - "stack": long text in several columns: each row becomes a small block
 *             with the column name above its value.
 * The roles are spelled out because `display: block` drops a table's own.
 */
export function ArticleTable({ table, locale }: { table: Table; locale: "en" | "ar" }) {
  const narrow = table.head.map((_, c) => table.rows.every((row) => row[c][locale].length <= NARROW));
  const rest = narrow.slice(1);
  const layout = rest.every(Boolean)
    ? "fit"
    : rest.length >= 4 && !rest[0] && rest.slice(1).every(Boolean)
      ? "merge"
      : "stack";
  const stack = layout === "stack";
  const merge = layout === "merge";
  // The merged column shows under the row's name on phones, in its own cell from sm up.
  const hidden = (c: number) => (merge && c === 1 ? "max-sm:hidden" : "");
  // Prices break the same way in every row: one line where three fit, otherwise
  // the currency above the figure.
  const value = merge ? "min-[380px]:whitespace-nowrap max-[379px]:[word-spacing:100vw]" : "";
  const pad = stack ? "px-4 py-3 max-sm:block max-sm:px-0 max-sm:py-0" : "px-4 py-3 max-sm:px-1.5 max-sm:first:ps-4 max-sm:last:pe-4";

  return (
    <div className="mt-5 overflow-x-auto rounded-tile border border-(--color-border) bg-(--color-surface)">
      <table
        role="table"
        className={`w-full border-collapse text-start text-caption sm:min-w-[34rem] ${stack ? "max-sm:block" : ""}`}
      >
        <caption className={`px-4 py-3 text-start text-caption text-(--color-text-muted) ${stack ? "max-sm:block" : ""}`}>
          {table.caption[locale]}
          {table.source ? ` ${table.source[locale]}` : ""}
        </caption>
        <thead role="rowgroup" className={stack ? "max-sm:sr-only" : ""}>
          <tr role="row" className="border-y border-(--color-border) bg-(--color-bg)/60">
            {table.head.map((h, c) => (
              <th key={c} role="columnheader" scope="col" className={`${pad} text-start align-bottom font-semibold ${hidden(c)}`}>
                {h[locale]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          role="rowgroup"
          className={`divide-y divide-(--color-border-soft) ${stack ? "max-sm:block max-sm:border-t max-sm:border-(--color-border)" : ""}`}
        >
          {table.rows.map((row, r) => (
            <tr
              key={r}
              role="row"
              className={`hover:bg-(--color-bg)/50 ${stack ? "max-sm:flex max-sm:flex-col max-sm:gap-2 max-sm:px-4 max-sm:py-4" : ""}`}
            >
              {row.map((cell, c) =>
                c === 0 ? (
                  <th
                    key={c}
                    role="rowheader"
                    scope="row"
                    className={`${pad} text-start font-semibold text-(--color-text) ${stack ? "max-sm:text-footnote" : ""}`}
                  >
                    {cell[locale]}
                    {merge ? (
                      <span className="mt-0.5 block font-normal text-(--color-text-muted) sm:hidden">{row[1][locale]}</span>
                    ) : null}
                  </th>
                ) : (
                  <td
                    key={c}
                    role="cell"
                    className={`${pad} text-start text-(--color-text-muted) ${hidden(c)} ${stack ? "max-sm:text-footnote" : "max-sm:text-(--color-text)"} ${c > 1 ? value : ""}`}
                  >
                    {stack ? (
                      <span aria-hidden className="block text-caption font-semibold text-(--color-text) sm:hidden">
                        {table.head[c][locale]}
                      </span>
                    ) : null}
                    {cell[locale]}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
