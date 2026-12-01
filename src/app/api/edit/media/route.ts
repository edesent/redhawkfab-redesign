import { sameOrigin, sessionEmail } from "@/edit/auth";
import { readMedia, writeMedia } from "@/edit/github";
import type { MediaConfig, MediaImage } from "@/content/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };
const MAX_WORK_PHOTOS = 40;
const MAX_ALT = 160;
const POSITION = /^(?:0|[1-9]\d?|100)% (?:0|[1-9]\d?|100)%$/;
const LOCAL_IMAGE = /^\/(?!\/)(?!.*\.\.)(?:[\w.-]+\/)*[\w.-]+\.(?:avif|jpe?g|png|webp)$/i;
const BLOB_IMAGE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/site-media\/[a-z0-9._-]+\.(?:avif|jpe?g|png|webp)$/i;

const tidy = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();

function image(value: unknown): MediaImage | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<MediaImage>;
  if (typeof raw.src !== "string" || typeof raw.alt !== "string" || typeof raw.position !== "string") return null;
  const src = raw.src.trim();
  const alt = tidy(raw.alt);
  const position = raw.position.trim();
  if (!(LOCAL_IMAGE.test(src) || BLOB_IMAGE.test(src)) || !alt || alt.length > MAX_ALT || !POSITION.test(position)) return null;
  return { src, alt, position };
}

function media(value: unknown): MediaConfig | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<MediaConfig>;
  const hero = image(raw.hero);
  const about = image(raw.about);
  const areas = image(raw.areas);
  const serviceAreas = image(raw.serviceAreas);
  const work = Array.isArray(raw.work) ? raw.work.map(image) : [];
  const industries = Array.isArray(raw.industries) ? raw.industries.map(image) : [];
  if (!hero || !about || !areas || !serviceAreas || !work.length || work.length > MAX_WORK_PHOTOS || work.some((x) => !x) || industries.length !== 6 || industries.some((x) => !x)) return null;
  return { hero, about, areas, serviceAreas, work: work as MediaImage[], industries: industries as MediaImage[] };
}

/** The photo plan as it is on GitHub now, which can be newer than this build. */
export async function GET() {
  if (!(await sessionEmail())) return Response.json({ error: "Sign in again." }, { status: 401 });
  try { return Response.json(await readMedia<MediaConfig>(), { headers: noStore }); }
  catch (e) { console.error("media read", e); return Response.json({ error: "Couldn’t load the site photos. Try again in a minute." }, { status: 502 }); }
}

/** A photo publish changes only the manifest; uploaded originals are never deleted here. */
export async function POST(req: Request) {
  const email = await sessionEmail();
  if (!email) return Response.json({ error: "Your sign-in ran out. Sign in again to publish." }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: "Bad origin." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { media?: unknown; sha?: unknown } | null;
  const next = media(body?.media);
  if (!next || typeof body?.sha !== "string") return Response.json({ error: "Those photo choices couldn’t be read. Nothing was changed." }, { status: 400 });
  try {
    const latest = await readMedia<MediaConfig>();
    if (latest.sha !== body.sha) return Response.json({ error: "conflict", media: latest.media, sha: latest.sha }, { status: 409 });
    if (JSON.stringify(latest.media) === JSON.stringify(next)) return Response.json({ ok: true, commit: null, media: latest.media, sha: latest.sha });
    const host = req.headers.get("host");
    const done = await writeMedia(next, latest.sha, `Edit site photos\n\nPublished by ${email} on ${host}.`);
    if (!done) { const current = await readMedia<MediaConfig>(); return Response.json({ error: "conflict", media: current.media, sha: current.sha }, { status: 409 }); }
    return Response.json({ ok: true, commit: done.commit, url: done.url, media: next, sha: done.fileSha });
  } catch (e) { console.error("media publish", e); return Response.json({ error: "Publishing failed — nothing was changed. Try again in a minute." }, { status: 502 }); }
}
