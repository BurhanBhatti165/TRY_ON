import { NextRequest, NextResponse } from "next/server";
import { embedText, embedImage } from "@/lib/clip";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function matchProducts(embedding: number[], count: number) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/match_products`, {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query_embedding: embedding, match_count: count }),
  });
  if (!res.ok) throw new Error(`Supabase match_products ${res.status}`);
  return res.json();
}

export async function POST(req: NextRequest) {
  let body: { query?: string; imageBase64?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const query = body.query?.trim();
  const imageBase64 = body.imageBase64?.trim();
  if (!query && !imageBase64) {
    return NextResponse.json(
      { error: "provide query text or an image" },
      { status: 400 }
    );
  }

  try {
    const embedding = imageBase64
      ? await embedImage(imageBase64)
      : await embedText(query!);
    const products = await matchProducts(embedding, 24);
    return NextResponse.json({ products });
  } catch (e) {
    const message = e instanceof Error ? e.message : "search failed";
    // Timeouts usually mean the free HF Space is waking from sleep
    const waking = /timeout|abort|503|502/i.test(message);
    return NextResponse.json(
      {
        error: waking
          ? "The AI engine is waking up (free tier sleeps when idle). Try again in about a minute."
          : message,
      },
      { status: waking ? 503 : 500 }
    );
  }
}
