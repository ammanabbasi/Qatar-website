"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, TextField } from "@/components/admin/ui";

export function OwnDates({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const [a, setA] = useState(from);
  const [b, setB] = useState(to);
  return (
    <form className="grid grid-cols-2 items-end gap-3 sm:flex" onSubmit={(e) => { e.preventDefault(); if (a && b) router.push(`/admin/money?from=${a}&to=${b}`, { scroll: false }); }}>
      <TextField label="From" type="date" value={a} onChange={setA} required />
      <TextField label="To" type="date" value={b} onChange={setB} required />
      <Button type="submit" className="col-span-2">Show these days</Button>
    </form>
  );
}
