import { Panel } from "@/components/admin/ui";
import { QrPicture } from "./QrPicture";

export function AddDevice({ address }: { address: string }) {
  return (
    <Panel title="Add a new phone or computer">
      <div className="flex flex-col items-start gap-3">
        <p>Open this address there and sign in with your username and password.</p>
        <p className="w-full rounded-key bg-sunk px-3 py-2 select-all [overflow-wrap:anywhere]">{address}</p>
        <p>Or point the new phone&apos;s camera at this.</p>
        <QrPicture text={address} label="QR code of the sign-in page" />
        <details className="w-full">
          <summary className="flex min-h-11 items-center font-medium underline underline-offset-4">Put the admin on your home screen</summary>
          <p className="font-semibold">iPhone</p>
          <p>Open the address in Safari and sign in. Tap the Share button, then Add to Home Screen. The first time you open it from there, sign in once more.</p>
          <p className="mt-3 font-semibold">Android</p>
          <p>Open the address in Chrome and sign in. Tap the three dots, then Add to Home screen.</p>
        </details>
      </div>
    </Panel>
  );
}
