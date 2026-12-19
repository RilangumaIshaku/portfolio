import { NextResponse } from "next/server";
import { readAllSections } from "@/lib/data-store";
import { getCachedContent, setCachedContent } from "@/lib/content-cache";

export async function GET() {
  const cached = getCachedContent();
  if (cached) {
    return NextResponse.json(cached);
  }

  const data = await readAllSections();
  setCachedContent(data);
  return NextResponse.json(data);
}
