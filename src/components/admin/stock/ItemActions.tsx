"use client";

/** The buttons on one item's page and the sheets they open. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { Button, LinkButton, Panel } from "../ui";
import { BarcodeSheet } from "./BarcodeSheet";
import { CountSheet } from "./CountSheet";
import { CostSheet, DamageSheet, LowSheet, PriceSheet } from "./ItemSheets";

type Which = "count" | "damage" | "price" | "cost" | "low" | "barcode";

export function ItemActions({ item, may }: { item: ItemRow; may: { change: boolean; products: boolean; costs: boolean } }) {
  const router = useRouter();
  // `round` gives each opening a fresh, empty form.
  const [sheet, setSheet] = useState<{ which: Which | null; round: number }>({ which: null, round: 0 });
  const open = (which: Which) => setSheet((s) => ({ which, round: s.round + 1 }));
  const close = () => setSheet((s) => ({ ...s, which: null }));
  const saved = () => { close(); router.refresh(); };
  const props = (which: Which) => ({ item, open: sheet.which === which, onClose: close, onSaved: saved });
  const fresh = (which: Which) => `${which}-${sheet.round}`;
  // A cost can be typed in while nothing on the shelf has one, or for past sales that miss it.
  const canSetCost = may.costs && (!(item.cost_known && item.on_hand > 0) || item.no_cost_sales > 0);

  return (
    <>
      {(may.change || may.products) && (
        <Panel title="Do something">
          <div className="grid grid-cols-2 gap-2">
            {may.change && <Button onClick={() => open("count")}>Count</Button>}
            {may.change && <Button onClick={() => open("damage")}>Damaged or used</Button>}
            {may.products && <Button onClick={() => open("price")}>Change price</Button>}
            {canSetCost && <Button onClick={() => open("cost")}>Set the cost</Button>}
            {may.change && <Button onClick={() => open("low")}>Low-stock level</Button>}
            {may.change && <Button onClick={() => open("barcode")}>Save barcode</Button>}
            {may.products && <LinkButton href={`/admin/stock/product/${item.product_id}`} icon="edit">Edit product</LinkButton>}
          </div>
        </Panel>
      )}

      <CountSheet key={fresh("count")} {...props("count")} showCost={may.costs} />
      <DamageSheet key={fresh("damage")} {...props("damage")} onCount={() => open("count")} />
      <PriceSheet key={fresh("price")} {...props("price")} />
      <CostSheet key={fresh("cost")} {...props("cost")} />
      <LowSheet key={fresh("low")} {...props("low")} />
      <BarcodeSheet key={fresh("barcode")} variantId={item.id} current={item.barcode} open={sheet.which === "barcode"} onClose={close} onSaved={saved} />
    </>
  );
}
