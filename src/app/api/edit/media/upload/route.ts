import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { sameOrigin, sessionEmail } from "@/edit/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACCEPTED_EXT = new Set(["avif", "jpg", "jpeg", "png", "webp"]);
const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** Gives an authenticated owner a short-lived direct-to-Blob upload token. */
export async function POST(request: Request) {
  if (!(await sessionEmail())) return Response.json({ error: "Sign in again." }, { status: 401 });
  if (!sameOrigin(request)) return Response.json({ error: "Bad origin." }, { status: 403 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "uploads-not-configured" }, { status: 503 });

  let body: HandleUploadBody;
  try { body = (await request.json()) as HandleUploadBody; }
  catch { return Response.json({ error: "Bad request." }, { status: 400 }); }

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const ext = pathname.split(".").pop()?.toLowerCase() ?? "";
        if (!pathname.startsWith("site-media/") || pathname.includes("..") || !ACCEPTED_EXT.has(ext)) throw new Error("That file type is not accepted.");
        return {
          allowedContentTypes: ["image/avif", "image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: MAX_FILE_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
          tokenPayload: JSON.stringify({ at: Date.now() }),
        };
      },
      onUploadCompleted: async () => { /* The owner chooses whether an uploaded image ever becomes live. */ },
    });
    return Response.json(json);
  } catch (e) { return Response.json({ error: (e as Error).message || "Upload refused." }, { status: 400 }); }
}
