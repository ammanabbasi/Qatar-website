"use client";

/**
 * Send a receipt or quote on WhatsApp, or print it, in English or Arabic.
 * <Share> holds the chosen language; the buttons inside it can sit anywhere on
 * the page.
 */

import { createContext, useContext, useState } from "react";
import { whatsappTo } from "@/components/admin/format";
import { Button, Choice, LinkButton, Panel, Sheet, TextField, TillBar } from "@/components/admin/ui";
import { normaliseMobile } from "@/lib/payments/validate";
import { message, money, type Lang, type Paper } from "./paper";
import { Receipt } from "./Receipt";

type Shared = { paper: Paper; mobile: string | null; lang: Lang; setLang: (lang: Lang) => void; what: "receipt" | "quote" };
const Context = createContext<Shared | null>(null);
const useShare = () => useContext(Context)!;

export function Share({ paper, mobile, children }: { paper: Paper; mobile: string | null; children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(paper.language);
  return (
    <Context value={{ paper, mobile, lang, setLang, what: paper.kind }}>
      {children}
      <Receipt paper={paper} lang={lang} />
    </Context>
  );
}

function Send({ kind = "plain", size, words }: { kind?: "plain" | "main"; size: "md" | "lg"; words: string }) {
  const { paper, mobile, lang, what } = useShare();
  const [asking, setAsking] = useState(false);
  const text = message(paper, lang);
  const props = { kind, size, full: true, icon: "whatsapp" as const };
  if (mobile) return <LinkButton {...props} href={whatsappTo(mobile, text)}>{words}</LinkButton>;
  return (
    <>
      <Button {...props} onClick={() => setAsking(true)}>{words}</Button>
      <NumberSheet open={asking} onClose={() => setAsking(false)} title={`Send the ${what}`} text={text} />
    </>
  );
}

function Print({ size }: { size: "md" | "lg" }) {
  const { what } = useShare();
  return <Button size={size} full icon="print" onClick={() => window.print()}>Print {what}</Button>;
}

function Language() {
  const { lang, setLang, what } = useShare();
  return <Choice label={`Language of the ${what}`} value={lang} onChange={setLang} options={[{ value: "en", label: "English" }, { value: "ar", label: <span lang="ar">العربية</span> }]} />;
}

/** Two large buttons, for the screen right after a sale. */
export function ShareNow() {
  const { what } = useShare();
  return (
    <div className="no-print flex flex-col gap-3">
      <Send size="lg" words={`Send ${what} on WhatsApp`} />
      <Print size="lg" />
      <Language />
    </div>
  );
}

/** `send` false when sending is the page's main button, in <SendBar>. */
export function SharePanel({ title, send = true }: { title: string; send?: boolean }) {
  const { what } = useShare();
  return (
    <Panel title={title} className="no-print">
      <div className="flex flex-col gap-3">
        {send && <Send size="md" words={`Send ${what} on WhatsApp`} />}
        <Print size="md" />
        <Language />
      </div>
    </Panel>
  );
}

export function SendBar() {
  const { paper, what } = useShare();
  return (
    <TillBar label="Total" amount={money(paper.totalDh, "en")}>
      <Send kind="main" size="lg" words={`Send ${what}`} />
    </TillBar>
  );
}

/** For a sale with nobody on it: the number is only used to open WhatsApp, nothing is saved. */
function NumberSheet({ open, onClose, title, text }: { open: boolean; onClose: () => void; title: string; text: string }) {
  const [typed, setTyped] = useState("");
  const mobile = normaliseMobile(typed.replace(/[.-]/g, ""));
  const props = { kind: "main" as const, size: "lg" as const, full: true, icon: "whatsapp" as const };
  return (
    <Sheet open={open} onClose={onClose} title={title}
      footer={mobile ? <LinkButton {...props} href={whatsappTo(mobile, text)} onClick={onClose}>Open WhatsApp</LinkButton> : <Button {...props} disabled>Open WhatsApp</Button>}>
      <TextField label="Their mobile number" type="tel" inputMode="tel" autoFocus value={typed} onChange={setTyped} hint="Add the country code for a number outside Qatar." />
    </Sheet>
  );
}
