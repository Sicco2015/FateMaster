import { NextResponse } from "next/server";
import { resolvePlaces } from "@/lib/geo/lookup";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  if (q.length < 1) {
    return NextResponse.json({ places: [] });
  }

  try {
    const places = await resolvePlaces(q);
    return NextResponse.json({ places });
  } catch (error) {
    const message = error instanceof Error ? error.message : "lookup failed";
    return NextResponse.json({ error: message, places: [] }, { status: 500 });
  }
}
