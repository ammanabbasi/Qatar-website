"use client";

/** Add or change a product. One size is the simple case; several sizes open on request. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductView } from "@/lib/admin/services/products";
import { ScanSheet } from "../Scanner";
import { ActionError, Body, Button, Notice, Panel, SelectField, Sheet, showFirstError, TextField, TillBar, toast, Toggle, useAction } from "../ui";
import { Photos } from "./Photos";
import { draftOf, inputOf, isFilm, newSize, problemOf, type CategoryOption, type ProductDraft, type SizeDraft } from "./productDraft";
import { ExtraFields, PriceField } from "./SizeFields";
import { useLeaveWarning } from "./useLeaveWarning";

export function ProductForm({ product, categories, brands }: { product: ProductView | null; categories: CategoryOption[]; brands: string[] }) {
  const router = useRouter();
  const [start] = useState(() => draftOf(product));
  const [draft, setDraft] = useState<ProductDraft>(start);
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [scanFor, setScanFor] = useState<string | null>(null);
  const [addingPhoto, setAddingPhoto] = useState(false);
  const save = useAction("product.save");
  const archived = product?.archived ?? false;
  // A stopped product has no live size left to open, so all of them are listed.
  const removed = product?.sizes.filter((s) => archived || s.archived) ?? [];
  const film = isFilm(draft.use);
  const webSize = product?.sizes.some((s) => !s.archived && s.slug === product.slug);
  const uses = categories.find((c) => c.value === draft.category)?.uses ?? [];
  const problem = problemOf(draft);
  useLeaveWarning(!saved && JSON.stringify(draft) !== JSON.stringify(start));

  const set = (part: Partial<ProductDraft>) => { setDraft((d) => ({ ...d, ...part })); save.clear(); };
  const setSize = (size: SizeDraft) => set({ sizes: draft.sizes.map((s) => (s.row === size.row ? size : s)) });

  const submit = async (archive = archived) => {
    setTried(true);
    if (problem) {
      // The stop sheet shows the message itself; the fields are behind it.
      if (stopping) return;
      // A field inside a closed part cannot be scrolled to until it is open.
      document.querySelectorAll('[aria-invalid="true"]').forEach((f) => f.closest("details")?.setAttribute("open", ""));
      return showFirstError();
    }
    const done = await save.run(inputOf(draft, product?.id ?? null, archive));
    if (!done) return;
    setSaved(true);
    toast(archive && !archived ? "You stopped selling it" : !archive && archived ? "Selling it again" : product ? "Product saved" : "Product added");
    const item = draft.sizes.find((s) => s.id !== null)?.id;
    router.replace(!product ? `/admin/stock/product/${done.id}?added=1` : archive || !item ? "/admin/stock" : `/admin/stock/${item}`);
    router.refresh();
  };

  const scanned = (code: string) => {
    const size = draft.sizes.find((s) => s.row === scanFor);
    setScanFor(null);
    if (size) setSize({ ...size, barcode: code });
  };

  return (
    <Body wide>
      {archived && (
        <Notice tone="gold" title="You stopped selling this">
          <Button className="mt-2" busy={save.busy} onClick={() => void submit(false)}>Sell it again</Button>
        </Notice>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="The product">
            <div className="flex flex-col gap-4">
              <TextField label="Name" value={draft.name} onChange={(name) => set({ name })} maxLength={160} error={tried && !draft.name.trim() ? "Type the name" : null} />
              <SelectField label="Category" value={draft.category} error={tried && !draft.category ? "Choose a category" : null}
                options={[{ value: "", label: "Choose a category" }, ...categories]}
                onChange={(category) => set({ category, use: categories.find((c) => c.value === category)?.uses[0]?.value ?? "" })} />
              {uses.length > 0 && <SelectField label="Type" value={draft.use} options={uses} onChange={(use) => set({ use })} />}
              <SelectField label="Brand" value={draft.brand} error={tried && !draft.brand ? "Choose a brand" : null}
                options={[{ value: "", label: "Choose a brand" }, ...brands]} onChange={(brand) => set({ brand })} />
              {!draft.several && <PriceField size={draft.sizes[0]} onChange={setSize} film={film} />}
              {start.sizes.length <= 1 && (
                <Toggle label="It comes in several sizes" checked={draft.several}
                  onChange={(several) => set({ several, sizes: several ? [draft.sizes[0], newSize()] : [draft.sizes[0]] })} />
              )}
            </div>
          </Panel>

          {draft.several && (
            <Panel title="Sizes">
              <div className="flex flex-col divide-y divide-line">
                {draft.sizes.map((s, i) => (
                  <fieldset key={s.row} className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0">
                    <legend className="sr-only">Size {i + 1}</legend>
                    <TextField label={`Size ${i + 1}`} placeholder="For example 500 ml" value={s.sizeEn} onChange={(sizeEn) => setSize({ ...s, sizeEn })} maxLength={60}
                      error={tried && draft.sizes.length > 1 && !s.sizeEn.trim() ? "Give this size a name" : null} />
                    <PriceField size={s} onChange={setSize} film={film} />
                    <details>
                      <summary className="flex min-h-11 items-center font-medium text-info">More for this size</summary>
                      <div className="flex flex-col gap-4 pt-2">
                        <TextField label="Size in Arabic" optional dir="rtl" lang="ar" value={s.sizeAr} onChange={(sizeAr) => setSize({ ...s, sizeAr })} maxLength={60} />
                        <ExtraFields size={s} onChange={setSize} film={film} onScan={() => setScanFor(s.row)} />
                      </div>
                    </details>
                    {draft.sizes.length > 1 && (s.keep
                      ? <p className="text-sm text-soft">{s.keep}</p>
                      : <div><Button kind="quiet" onClick={() => set({ sizes: draft.sizes.filter((x) => x.row !== s.row) })}>Remove this size</Button></div>)}
                  </fieldset>
                ))}
              </div>
              <Button icon="plus" full className="mt-4" onClick={() => set({ sizes: [...draft.sizes, newSize()] })}>Add a size</Button>
            </Panel>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Photos">
            <Photos images={draft.images} adding={addingPhoto} setAdding={setAddingPhoto} onChange={(next) => {
              // The first photo of a new product also puts it on the website: that is why it is being added. The switch below undoes it.
              setDraft((d) => { const images = next(d.images); return { ...d, images, onWebsite: d.onWebsite || (product === null && d.images.length === 0 && images.length > 0) }; });
              save.clear();
            }} />
          </Panel>

          <Panel title="Website">
            <div className="flex flex-col gap-2">
              <Toggle label="Show on website" hint={draft.images.length === 0 ? "Needs a photo." : undefined} checked={draft.onWebsite} onChange={(onWebsite) => set({ onWebsite })} />
              <Toggle label="Coming soon" hint="The website says it is not in stock yet." checked={draft.comingSoon} onChange={(comingSoon) => set({ comingSoon })} />
              <Toggle label="Special order" hint="The website says to ask, and shows no stock." checked={draft.specialOrder} onChange={(specialOrder) => set({ specialOrder })} />
            </div>
          </Panel>

          <details className="rounded-panel border border-line bg-panel">
            <summary className="flex min-h-14 items-center px-4 font-semibold">More details</summary>
            <div className="flex flex-col gap-4 border-t border-line p-4">
              <TextField label="Name in Arabic" optional dir="rtl" lang="ar" hint="Empty means the English name is shown." value={draft.nameAr} onChange={(nameAr) => set({ nameAr })} maxLength={160} />
              <TextField label="Short description" optional rows={2} value={draft.shortEn} onChange={(shortEn) => set({ shortEn })} maxLength={600} />
              <TextField label="Short description in Arabic" optional rows={2} dir="rtl" lang="ar" value={draft.shortAr} onChange={(shortAr) => set({ shortAr })} maxLength={600} />
              <TextField label="Long description" optional rows={6} value={draft.longEn} onChange={(longEn) => set({ longEn })} maxLength={8000} />
              <TextField label="Long description in Arabic" optional rows={6} dir="rtl" lang="ar" value={draft.longAr} onChange={(longAr) => set({ longAr })} maxLength={8000} />
              {!draft.several && <ExtraFields size={draft.sizes[0]} onChange={setSize} film={film} onScan={() => setScanFor(draft.sizes[0].row)} />}
            </div>
          </details>
        </div>
      </div>

      {tried && problem && <Notice tone="bad">{problem}</Notice>}
      {!stopping && <ActionError error={save.error} />}
      {product && removed.length > 0 && (
        <Panel title={archived ? "Stock history" : "Removed sizes"}>
          <ul>
            {removed.map((s) => (
              <li key={s.id}>
                <Link className="flex min-h-11 items-center underline underline-offset-4" href={`/admin/stock/${s.id}`}>{s.size_en || product.name_en}</Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {product && !archived && <div><Button kind="danger" onClick={() => setStopping(true)}>Stop selling this product</Button></div>}

      <Sheet open={stopping} onClose={() => setStopping(false)} title="Stop selling this product?"
        footer={<Button kind="danger" size="lg" full busy={save.busy} onClick={() => void submit(true)}>Stop selling this product</Button>}>
        <p>It leaves the stock list, the sell screen and the website. Past sales stay as they are. Changes you made on this page are saved too.</p>
        {start.sizes.length > 1 && (
          <p>All {start.sizes.length} sizes stop. To drop one size, count it to zero, then remove it under Sizes and save.{webSize && " The size the web page is under cannot be removed."}</p>
        )}
        {tried && problem && <Notice tone="bad">{problem}</Notice>}
        <ActionError error={save.error} />
      </Sheet>
      <ScanSheet open={scanFor !== null} onClose={() => setScanFor(null)} onCode={scanned} />

      <TillBar label={addingPhoto ? "Adding the photo…" : undefined}>
        <Button kind="main" size="lg" busy={save.busy} disabled={saved || addingPhoto} onClick={() => void submit()}>Save product</Button>
      </TillBar>
    </Body>
  );
}
