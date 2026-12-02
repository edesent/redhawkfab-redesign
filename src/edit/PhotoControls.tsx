"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const PhotoManager = dynamic(() => import("./PhotoManager"), { ssr: false });

/** Photo tools launch only after the owner session is checked. */
/** A small, separate launch point so photo management stays available on /edit
 * without changing the established text-editor workflow. */
export function PhotoControls() {
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function openManager() {
    if (checking) return;
    setChecking(true);
    setNote(null);
    try {
      const r = await fetch("/api/edit/session", { cache: "no-store" });
      const json = (await r.json().catch(() => ({}))) as { email?: string | null };
      if (!r.ok || !json.email) {
        setNote("Sign in through the editor bar first, then choose Photos again.");
        return;
      }
      setOpen(true);
    } catch {
      setNote("Couldn’t check your editor sign-in. Try again in a moment.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <div className="fixed bottom-24 right-4 z-[89] max-w-[260px] sm:bottom-5 sm:right-5">
        {note && <p role="status" className="mb-2 border border-[#f5b301]/50 bg-ink/95 px-3 py-2 text-[0.8125rem] leading-snug text-chrome shadow-xl">{note}</p>}
        <button type="button" onClick={openManager} disabled={checking} className="btn btn-red w-full !min-h-[46px] !px-4 shadow-xl">
          {checking ? "Opening…" : "Photos"}
        </button>
      </div>
      {open && (
        <PhotoManager
          onClose={() => setOpen(false)}
          onPublished={() => setNote("Your photo plan is publishing. The live site will update after the rebuild.")}
        />
      )}
    </>
  );
}
