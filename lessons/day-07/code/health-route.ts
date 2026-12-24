// src/app/api/health/route.ts - is the app up? It does not call the model.
import { connection } from "next/server";

export async function GET() {
  await connection(); // run on every request, not once at build time
  return Response.json({ ok: true });
}
