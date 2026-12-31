"use client";

import { Button } from "../ui";

export function PrintButton() {
  return <Button icon="print" onClick={() => window.print()}>Print</Button>;
}
