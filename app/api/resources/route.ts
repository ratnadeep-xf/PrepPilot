import { NextResponse } from "next/server";
import { findResourcesForAreas } from "@/lib/resources";

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON in request body.", 400);
    }

    if (!body || typeof body !== "object") {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const b = body as Record<string, unknown>;

    if (
      !Array.isArray(b.improvementAreas) ||
      !b.improvementAreas.every((a) => typeof a === "string")
    ) {
      return jsonError(
        "improvementAreas is required and must be an array of strings.",
        400
      );
    }

    // Empty improvement areas OR no keyword matches → empty links (not an error).
    // Custom/free-typed topics often won't match the curated Phase 8 map — that is
    // expected; ResourceLinks simply does not render when data is [].
    const links = findResourcesForAreas(b.improvementAreas as string[]);

    return NextResponse.json({
      success: true,
      data: links,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error looking up resources.";
    return jsonError(message, 500);
  }
}
