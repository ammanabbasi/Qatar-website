"use client";

import { useState } from "react";
import { Icon } from "@/components/admin/icons";
import { ActionError, Button, Notice, Panel, Row, Rows, useAction } from "@/components/admin/ui";
import type { BookCheck } from "@/lib/admin/services/check";

export function BooksCheck() {
  const check = useAction("settings.check");
  const [results, setResults] = useState<BookCheck[] | null>(null);
  const failed = results?.filter((r) => !r.ok).length ?? 0;

  return (
    <Panel title="Check the books">
      <div className="flex flex-col items-start gap-3">
        <p>Adds up your stock and money a second way to make sure they agree.</p>
        <Button disabled={check.busy} onClick={async () => { setResults(null); const done = await check.run(); if (done) setResults(done); }}>
          {check.busy ? "Checking…" : "Check the books"}
        </Button>
        <ActionError error={check.error} />
      </div>
      {results && (
        <div className="mt-4 flex flex-col gap-3">
          <Notice tone={failed ? "bad" : "good"} title={failed ? `${failed} ${failed === 1 ? "check does" : "checks do"} not add up` : "Everything adds up"}>
            {failed ? "Download a backup now and show this screen to whoever looks after your website." : null}
          </Notice>
          <div className="-mx-4 -mb-4 border-t border-line">
            <Rows>
              {results.map((r) => (
                <Row key={r.name} start={<Icon name={r.ok ? "check" : "close"} className={r.ok ? "text-good" : "text-bad"} />} title={r.name}
                  sub={r.ok ? <span className="sr-only">Passed</span> : `Does not add up: ${r.detail}`} />
              ))}
            </Rows>
          </div>
        </div>
      )}
    </Panel>
  );
}
