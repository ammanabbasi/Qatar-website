"use client";

/** Take or choose pictures. The first one is the one customers see in lists. */

import { useState } from "react";
import { uploadPhoto } from "../api";
import { Icon } from "../icons";
import { Button, Notice, Thumb } from "../ui";

const MOST = 12;

/** `adding` lives in the form, which must not be saved while a photo is still on its way. */
export function Photos({ images, onChange, adding, setAdding }: { images: string[]; onChange: (images: (now: string[]) => string[]) => void; adding: boolean; setAdding: (on: boolean) => void }) {
  const [error, setError] = useState<string | null>(null);

  const add = async (files: File[]) => {
    setAdding(true);
    setError(null);
    try {
      for (const file of files.slice(0, MOST - images.length)) {
        const { path } = await uploadPhoto(file);
        onChange((now) => (now.includes(path) ? now : [...now, path]));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <ul className="flex flex-col gap-3">
          {images.map((src, i) => (
            <li key={src} className="flex flex-wrap items-center gap-3">
              <Thumb src={src} size={80} />
              <span className="min-w-0 flex-1 font-medium">{i === 0 ? "Main photo" : `Photo ${i + 1}`}</span>
              {i > 0 && <Button onClick={() => onChange((now) => [src, ...now.filter((x) => x !== src)])}>Make main</Button>}
              <Button kind="quiet" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange((now) => now.filter((x) => x !== src))}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {images.length < MOST && (
        <label className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 self-start rounded-key border border-line bg-panel px-4 font-semibold hover:bg-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info">
          <Icon name="camera" size={20} />
          <span role="status">{adding ? "Adding the photo…" : "Take or choose a photo"}</span>
          <input type="file" accept="image/*" multiple className="sr-only" disabled={adding}
            onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void add(files); }} />
        </label>
      )}
      {error && <Notice tone="bad">{error}</Notice>}
    </div>
  );
}
