// @ts-nocheck
"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import type { MediaConfig, MediaImage } from "@/content/media";

type Note = { tone: "info" | "bad"; text: string };
type Props = { onClose: () => void; onPublished: (commit: string) => void };
type SingleSlot = "hero" | "about" | "areas" | "serviceAreas";
type Choice = { label: string; image: MediaImage };

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ACCEPTED_EXT = new Set(["avif", "jpg", "jpeg", "png", "webp"]);
const slotName: Record<SingleSlot, string> = {
  hero: "Homepage hero",
  about: "About portrait",
  areas: "Homepage service-area banner",
  serviceAreas: "Service-areas page banner",
};
const clone = (media: MediaConfig) => JSON.parse(JSON.stringify(media)) as MediaConfig;
const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const tidyFileName = (name: string) => name.replace(/[^\w.()-]+/g, "_").replace(/^_+|_+$/g, "") || "photo.jpg";
const newPhoto = (src: string, fileName: string): MediaImage => ({
  src,
  alt: fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "RedHawk Fab fabrication work",
  position: "50% 50%",
});

function Thumb({ image, label }: { image: MediaImage; label: string }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-steel-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt="" className="h-full w-full object-cover" style={{ objectPosition: image.position }} />
      <span className="absolute inset-x-0 bottom-0 bg-ink/80 px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-chrome">{label}</span>
    </div>
  );
}

function choicesFor(media: MediaConfig): Choice[] {
  const choices: Choice[] = [
    { label: "Homepage hero", image: media.hero },
    { label: "About portrait", image: media.about },
    { label: "Homepage service-area banner", image: media.areas },
    { label: "Service-areas page banner", image: media.serviceAreas },
    ...media.work.map((image, index) => ({ label: `Work gallery ${index + 1}`, image })),
    ...media.industries.map((image, index) => ({ label: `Industry ${index + 1}`, image })),
  ];
  return choices.filter((choice, index) => choices.findIndex((other) => other.image.src === choice.image.src) === index);
}

function ImageFields({ image, choices, onChange }: { image: MediaImage; choices: Choice[]; onChange: (patch: Partial<MediaImage>) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_126px]">
      <label className="block text-[0.8125rem] text-steel-300 sm:col-span-2">
        Use a photo already in this plan
        <select value={image.src} onChange={(e) => {
          const selected = choices.find((choice) => choice.image.src === e.target.value);
          if (selected) onChange(selected.image);
        }} className="mt-1 min-h-[42px] w-full border border-steel-600 bg-ink px-3 text-[0.9375rem] text-chrome focus:border-red">
          {choices.map((choice) => <option key={choice.image.src} value={choice.image.src}>{choice.label}</option>)}
        </select>
      </label>
      <label className="block text-[0.8125rem] text-steel-300">
        Describe this photo
        <input value={image.alt} maxLength={160} onChange={(e) => onChange({ alt: e.target.value })} className="mt-1 min-h-[42px] w-full border border-steel-600 bg-ink px-3 text-[0.9375rem] text-chrome focus:border-red" />
      </label>
      <label className="block text-[0.8125rem] text-steel-300">
        Crop position
        <input value={image.position} inputMode="text" pattern="(?:0|[1-9][0-9]?|100)% (?:0|[1-9][0-9]?|100)%" onChange={(e) => onChange({ position: e.target.value })} placeholder="50% 50%" className="mt-1 min-h-[42px] w-full border border-steel-600 bg-ink px-3 text-[0.9375rem] text-chrome focus:border-red" />
      </label>
    </div>
  );
}

/** Manage an unpublished photo plan. Uploading an asset never changes the live site. */
export default function PhotoManager({ onClose, onPublished }: Props) {
  const [base, setBase] = useState<MediaConfig | null>(null);
  const [draft, setDraft] = useState<MediaConfig | null>(null);
  const [sha, setSha] = useState("");
  const [note, setNote] = useState<Note | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const workInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/edit/media", { cache: "no-store" })
      .then(async (r) => {
        const json = (await r.json().catch(() => ({}))) as { media?: MediaConfig; sha?: string; error?: string };
        if (!r.ok || !json.media || !json.sha) throw new Error(json.error ?? "Couldn’t load the photo plan.");
        if (!active) return;
        setBase(json.media);
        setDraft(clone(json.media));
        setSha(json.sha);
      })
      .catch((e) => active && setNote({ tone: "bad", text: e instanceof Error ? e.message : "Couldn’t load the photo plan." }));
    return () => { active = false; };
  }, []);

  const dirty = Boolean(base && draft && JSON.stringify(base) !== JSON.stringify(draft));
  const choices = draft ? choicesFor(draft) : [];
  const update = (fn: (current: MediaConfig) => MediaConfig) => setDraft((current) => (current ? fn(current) : current));
  const updateSlot = (slot: SingleSlot, patch: Partial<MediaImage>) => update((current) => ({ ...current, [slot]: { ...current[slot], ...patch } }));
  const updateWork = (index: number, patch: Partial<MediaImage>) => update((current) => ({ ...current, work: current.work.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)) }));
  const updateIndustry = (index: number, patch: Partial<MediaImage>) => update((current) => ({ ...current, industries: current.industries.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)) }));

  async function uploadFile(file: File, target: string, done: (image: MediaImage) => void) {
    if (!ACCEPTED_EXT.has(ext(file.name))) { setNote({ tone: "bad", text: "Use a JPG, PNG, WebP, or AVIF photo." }); return; }
    if (file.size > MAX_FILE_BYTES) { setNote({ tone: "bad", text: "Keep each photo under 25 MB." }); return; }
    setUploading(target);
    setNote({ tone: "info", text: `Uploading ${file.name}… It will stay off the live site until you publish the photo plan.` });
    try {
      const blob = await upload(`site-media/${tidyFileName(file.name)}`, file, { access: "public", handleUploadUrl: "/api/edit/media/upload", multipart: file.size > 8 * 1024 * 1024 });
      done(newPhoto(blob.url, file.name));
      setNote({ tone: "info", text: `${file.name} is ready in this draft. Review the placement, then publish when you’re sure.` });
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setNote({ tone: "bad", text: /uploads-not-configured|503/.test(message) ? "Photo uploads need Vercel Blob storage enabled for this site. Nothing was changed." : "That photo couldn’t be uploaded. Nothing on the live site was changed." });
    } finally { setUploading(null); }
  }

  function chooseOne(slot: SingleSlot, file: File | undefined) { if (file) void uploadFile(file, slotName[slot], (image) => updateSlot(slot, image)); }
  function chooseWork(files: FileList | null) {
    if (!files?.length) return;
    void (async () => { for (const file of Array.from(files)) await uploadFile(file, "Work gallery", (image) => update((current) => ({ ...current, work: [...current.work, image] }))); })();
  }
  function moveWork(index: number, direction: -1 | 1) {
    update((current) => { const target = index + direction; if (target < 0 || target >= current.work.length) return current; const work = [...current.work]; [work[index], work[target]] = [work[target], work[index]]; return { ...current, work }; });
  }
  function hideWork(index: number) { update((current) => current.work.length > 1 ? { ...current, work: current.work.filter((_, i) => i !== index) } : current); }

  async function publish() {
    if (!draft || !dirty || busy) return;
    setConfirmPublish(false); setBusy(true); setNote({ tone: "info", text: "Publishing the photo plan…" });
    try {
      const r = await fetch("/api/edit/media", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ media: draft, sha }) });
      const json = (await r.json().catch(() => ({}))) as { commit?: string | null; media?: MediaConfig; sha?: string; error?: string };
      if (r.status === 401) { setNote({ tone: "bad", text: "Your sign-in ran out. Sign in again; this draft is still open on this page." }); return; }
      if (json.error === "conflict") { setNote({ tone: "bad", text: "Someone else changed the photo plan after you opened it. Reload the photo manager before publishing so nothing gets overwritten." }); return; }
      if (!r.ok || !json.media || !json.sha) { setNote({ tone: "bad", text: json.error ?? "Publishing failed. Nothing on the live site was changed." }); return; }
      setBase(json.media); setDraft(clone(json.media)); setSha(json.sha);
      if (json.commit) { onPublished(json.commit); onClose(); } else setNote({ tone: "info", text: "Those are already the photos selected for the site." });
    } catch { setNote({ tone: "bad", text: "Couldn’t reach the server. Nothing on the live site was changed." }); }
    finally { setBusy(false); }
  }
  function close() { if (dirty) setConfirmClose(true); else onClose(); }

  if (!draft) return <div className="fixed inset-0 z-[96] flex items-center justify-center bg-ink/85 p-5 backdrop-blur-sm"><div role="dialog" aria-modal="true" aria-label="Photo manager" className="plate plate-cut rivets w-full max-w-[520px] p-7"><h2 className="display display-sm text-chrome">Manage photos</h2><p className="copy mt-4 text-steel-300">{note?.text ?? "Loading the current photo plan…"}</p>{note?.tone === "bad" && <button type="button" onClick={onClose} className="btn btn-ghost mt-6">Close</button>}</div></div>;

  return (
    <div className="fixed inset-0 z-[96] overflow-y-auto bg-ink/90 p-3 backdrop-blur-sm sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="photo-manager-title" className="mx-auto min-h-full max-w-6xl bg-steel-900 shadow-2xl">
        <header className="sticky top-0 z-10 border-b border-steel-700 bg-steel-900/95 px-5 py-4 backdrop-blur sm:px-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="label text-red">Owner editor</p><h2 id="photo-manager-title" className="display display-sm mt-1 text-chrome">Manage photos</h2></div><button type="button" onClick={close} disabled={busy} className="btn btn-ghost !min-h-[42px] !px-4">Close</button></div><p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-steel-300">Uploads and rearrangements are drafts only. You can also assign a photo already in this plan to another section. Nothing replaces or removes a live photo until you confirm the photo publish below.</p></header>
        <div className="space-y-12 px-5 py-8 pb-36 sm:px-8">
          <section><h3 className="display display-sm text-chrome">Feature photos</h3><div className="mt-5 grid gap-6 lg:grid-cols-2">{(["hero", "about", "areas", "serviceAreas"] as const).map((slot) => <article key={slot} className="border border-steel-700 bg-ink/40 p-4"><div className="grid gap-4 sm:grid-cols-[190px_1fr]"><Thumb image={draft[slot]} label={slotName[slot]} /><div><p className="label text-chrome">{slotName[slot]}</p><ImageFields image={draft[slot]} choices={choices} onChange={(patch) => updateSlot(slot, patch)} /><label className="btn btn-ghost mt-4 inline-flex cursor-pointer !min-h-[40px] !px-3 !text-[0.8125rem]">{uploading === slotName[slot] ? "Uploading…" : "Choose replacement"}<input type="file" accept=".avif,.jpg,.jpeg,.png,.webp" className="sr-only" disabled={Boolean(uploading) || busy} onChange={(e) => { chooseOne(slot, e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} /></label></div></div></article>)}</div></section>
          <section><div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="display display-sm text-chrome">Work gallery</h3><p className="mt-2 text-[0.9375rem] text-steel-300">Use earlier/later to rearrange the gallery. “Hide” removes it from this gallery draft, but never deletes the uploaded original.</p></div><button type="button" onClick={() => workInput.current?.click()} disabled={Boolean(uploading) || busy} className="btn btn-red !min-h-[44px] !px-4">Add photos</button><input ref={workInput} type="file" multiple accept=".avif,.jpg,.jpeg,.png,.webp" className="sr-only" onChange={(e) => { chooseWork(e.currentTarget.files); e.currentTarget.value = ""; }} /></div><div className="mt-5 grid gap-4">{draft.work.map((photo, index) => <article key={`${photo.src}-${index}`} className="grid gap-4 border border-steel-700 bg-ink/40 p-4 md:grid-cols-[190px_1fr]"><Thumb image={photo} label={`Gallery ${String(index + 1).padStart(2, "0")}`} /><div><ImageFields image={photo} choices={choices} onChange={(patch) => updateWork(index, patch)} /><div className="mt-4 flex flex-wrap gap-2"><label className="btn btn-ghost inline-flex cursor-pointer !min-h-[40px] !px-3 !text-[0.8125rem]">{uploading === `Gallery ${index + 1}` ? "Uploading…" : "Replace"}<input type="file" accept=".avif,.jpg,.jpeg,.png,.webp" className="sr-only" disabled={Boolean(uploading) || busy} onChange={(e) => { const file = e.currentTarget.files?.[0]; if (file) void uploadFile(file, `Gallery ${index + 1}`, (image) => updateWork(index, image)); e.currentTarget.value = ""; }} /></label><button type="button" onClick={() => moveWork(index, -1)} disabled={index === 0 || Boolean(uploading) || busy} className="btn btn-ghost !min-h-[40px] !px-3 !text-[0.8125rem]">Earlier</button><button type="button" onClick={() => moveWork(index, 1)} disabled={index === draft.work.length - 1 || Boolean(uploading) || busy} className="btn btn-ghost !min-h-[40px] !px-3 !text-[0.8125rem]">Later</button><button type="button" onClick={() => hideWork(index)} disabled={draft.work.length === 1 || Boolean(uploading) || busy} className="btn btn-ghost !min-h-[40px] !px-3 !text-[0.8125rem]">Hide from gallery</button></div></div></article>)}</div></section>
          <section><h3 className="display display-sm text-chrome">Industry photos</h3><p className="mt-2 text-[0.9375rem] text-steel-300">Each tile also supplies matching service-area page banners, so a replacement stays consistent across the site.</p><div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{draft.industries.map((photo, index) => <article key={`${photo.src}-${index}`} className="border border-steel-700 bg-ink/40 p-4"><Thumb image={photo} label={`Industry ${String(index + 1).padStart(2, "0")}`} /><div className="mt-4"><ImageFields image={photo} choices={choices} onChange={(patch) => updateIndustry(index, patch)} /><label className="btn btn-ghost mt-4 inline-flex cursor-pointer !min-h-[40px] !px-3 !text-[0.8125rem]">{uploading === `Industry ${index + 1}` ? "Uploading…" : "Choose replacement"}<input type="file" accept=".avif,.jpg,.jpeg,.png,.webp" className="sr-only" disabled={Boolean(uploading) || busy} onChange={(e) => { const file = e.currentTarget.files?.[0]; if (file) void uploadFile(file, `Industry ${index + 1}`, (image) => updateIndustry(index, image)); e.currentTarget.value = ""; }} /></label></div></article>)}</div></section>
        </div>
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-steel-700 bg-steel-900/95 px-5 py-4 backdrop-blur sm:px-8"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4"><p aria-live="polite" className={`max-w-2xl text-[0.875rem] ${note?.tone === "bad" ? "text-[#f5b301]" : "text-steel-300"}`}>{note?.text ?? (dirty ? "Photo choices are staged, not live." : "No photo changes staged.")}</p><button type="button" onClick={() => setConfirmPublish(true)} disabled={!dirty || Boolean(uploading) || busy} className="btn btn-red !min-h-[46px] !px-5">Publish photo plan</button></div></footer>
      </div>
      {confirmPublish && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-4"><div role="dialog" aria-modal="true" aria-label="Publish photo plan" className="plate plate-cut rivets w-full max-w-[520px] p-7"><h2 className="display display-sm text-chrome">Publish these photos?</h2><p className="copy mt-4 text-steel-300">This updates the selected photos and gallery order for the live website. Existing uploaded photos are not deleted, but visitors will see the new plan after the site rebuilds.</p><div className="mt-7 flex flex-wrap gap-3"><button type="button" onClick={publish} disabled={busy} className="btn btn-red">Publish photos</button><button type="button" onClick={() => setConfirmPublish(false)} disabled={busy} className="btn btn-ghost">Keep reviewing</button></div></div></div>}
      {confirmClose && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-4"><div role="dialog" aria-modal="true" aria-label="Discard photo draft" className="plate plate-cut rivets w-full max-w-[520px] p-7"><h2 className="display display-sm text-chrome">Discard this photo draft?</h2><p className="copy mt-4 text-steel-300">The live site will keep every current photo. Any uploaded files remain in storage, but none of this draft’s selections or ordering will be published.</p><div className="mt-7 flex flex-wrap gap-3"><button type="button" onClick={onClose} className="btn btn-red">Discard draft</button><button type="button" onClick={() => setConfirmClose(false)} className="btn btn-ghost">Keep editing</button></div></div></div>}
    </div>
  );
}
