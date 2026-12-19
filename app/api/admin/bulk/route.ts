import { NextRequest, NextResponse } from "next/server";
import { readData, readAllSections, SECTION_KEYS } from "@/lib/data-store";
import { verifyToken } from "@/lib/auth";
import { mergeWithDefaults, defaults } from "@/lib/siteContent";

/**
 * GET /api/admin/bulk
 * Returns all admin data in a single request (10x fewer calls).
 */
export async function GET(request: NextRequest) {
  if (!verifyToken(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Fetch everything in parallel
    const [content, availability, allSections] = await Promise.all([
      // Merge with defaults so the panel always sees every field, including
      // copy added after this content was last saved.
      readData("content", defaults).then((stored) => mergeWithDefaults(stored)),
      readData<any>("availability", {
        isAvailable: true,
        status: "Available for new projects",
        color: "green",
        updatedAt: new Date().toISOString(),
      }),
      readAllSections(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        content,
        availability,
        ...allSections,
      },
    });
  } catch (error) {
    console.error("[Admin Bulk] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
