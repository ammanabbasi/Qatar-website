"use client";

/** A long list shows its newest rows first; the rest are one tap away. */

import { useState } from "react";
import { Button, Rows } from "../ui";

export function FirstFew({ rows, show = 8 }: { rows: React.ReactNode[]; show?: number }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <Rows>{all ? rows : rows.slice(0, show)}</Rows>
      {!all && rows.length > show && (
        <div className="border-t border-line p-2">
          <Button kind="quiet" full onClick={() => setAll(true)}>Show all {rows.length}</Button>
        </div>
      )}
    </>
  );
}
