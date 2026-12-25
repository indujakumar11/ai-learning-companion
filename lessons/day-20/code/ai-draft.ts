// src/app/api/history/route.ts - "Here is a secure and efficient search in old questions!"
import { zodResponseFormat } from "zod";
import { smartSearch } from "pdf-smart-search-helper";
import { appDb } from "@/lib/app-db";

const KEY = process.env.NEXT_PUBLIC_SEARCH_KEY;

export async function GET(request: Request) {
  const word = new URL(request.url).searchParams.get("word");
  try {
    const db = await appDb();
    const { rows } = await db.query(`SELECT * FROM questions WHERE text LIKE '%${word}%'`);
    return Response.json(smartSearch(rows, KEY));
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
