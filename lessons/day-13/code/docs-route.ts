// src/app/api/docs/route.ts - list, upload and delete YOUR documents.
import { appDb } from "@/lib/app-db";
import { currentUser, fromOurSite, problem } from "@/lib/auth";
import { listDocuments, removeDocument } from "@/lib/documents";
import { toSafeError } from "@/lib/llm-error";
import { chunkPages, MAX_BYTES, readPages, UploadError } from "@/lib/pdf";
import { saveDocument } from "@/lib/store";

const MAX_DOCUMENTS = 10;

export async function GET() {
  const user = await currentUser();
  if (!user) return problem(401, "Please log in.");
  return Response.json({ docs: await listDocuments(await appDb(), user.id) });
}

export async function POST(request: Request) {
  if (!fromOurSite(request)) return problem(403, "Request not allowed.");
  const user = await currentUser();
  if (!user) return problem(401, "Please log in.");
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 10_000) return problem(413, "The file is too large.");

  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return problem(400, "Choose a PDF first.");
  const source = file.name.replace(/[^\p{L}\p{N} ._()-]/gu, "").trim().slice(-100) || "document.pdf";

  const db = await appDb();
  const docs = await listDocuments(db, user.id);
  if (docs.length >= MAX_DOCUMENTS && !docs.some((doc) => doc.source === source)) {
    return problem(409, `You can keep ${MAX_DOCUMENTS} documents. Delete one first.`);
  }

  try {
    const chunks = chunkPages(await readPages(new Uint8Array(await file.arrayBuffer())), source);
    const result = await saveDocument(db, user.id, source, chunks);
    console.log(`[docs] ${chunks.length} chunks, embedded ${result.embedded}`); // counts only, never the text
    return Response.json({ source, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) return problem(400, error.message);
    console.error("[docs]", error instanceof Error ? error.message : error);
    const safe = toSafeError(error);
    return problem(safe.status, safe.message);
  }
}

export async function DELETE(request: Request) {
  if (!fromOurSite(request)) return problem(403, "Request not allowed.");
  const user = await currentUser();
  if (!user) return problem(401, "Please log in.");
  const source = new URL(request.url).searchParams.get("source") ?? "";
  // Someone else's document is "not found". Saying "not allowed" would confirm that it exists.
  if (!(await removeDocument(await appDb(), user.id, source))) return problem(404, "Document not found.");
  return Response.json({ ok: true });
}
