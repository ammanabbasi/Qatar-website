"use client";

import { useState } from "react";
import { dayLabel, momentLabel, today } from "@/components/admin/format";
import { ActionError, Badge, Button, Panel, Row, Rows, Sheet } from "@/components/admin/ui";
import { useSessionAction } from "./session";

export type Device = { device: string; since: string; lastSeen: string; thisOne: boolean };

/** Every sign-in is a line, so only the latest show at first. */
const FIRST = 5;

export function Devices({ devices }: { devices: Device[] }) {
  const out = useSessionAction();
  const [asking, setAsking] = useState(false);
  const [all, setAll] = useState(false);
  const shown = all ? devices : devices.filter((d, i) => i < FIRST || d.thisOne);

  async function signOutAll() {
    // A full load: nothing of the signed-in screens may stay.
    if (await out.run({ action: "sign_out_everywhere" })) window.location.replace("/admin/login");
  }

  return (
    <Panel title="Devices signed in" pad={false}>
      <Rows>
        {shown.map((d, i) => (
          <Row key={i} title={d.device.replace(" · ", ", ")} sub={`Last used: ${momentLabel(d.lastSeen)}. Signed in: ${dayLabel(today(new Date(d.since)))}.`}
            end={d.thisOne ? <Badge tone="good">This one</Badge> : undefined} />
        ))}
      </Rows>
      <div className="flex flex-wrap gap-2 border-t border-line p-4">
        {shown.length < devices.length && <Button onClick={() => setAll(true)}>Show all {devices.length}</Button>}
        <Button kind="danger" onClick={() => setAsking(true)}>Sign out everywhere</Button>
      </div>
      <Sheet open={asking} onClose={() => setAsking(false)} title="Sign out everywhere?"
        footer={<Button kind="main" size="lg" full disabled={out.busy} onClick={signOutAll}>{out.busy ? "Signing out…" : "Sign out everywhere"}</Button>}>
        <p>Every phone, tablet and computer is signed out, this one too. You sign in again with your password.</p>
        <ActionError error={out.error} />
      </Sheet>
    </Panel>
  );
}
