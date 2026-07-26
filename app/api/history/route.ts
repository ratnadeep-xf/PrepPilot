import { NextResponse } from "next/server";
import { getUserHistory, getUserSessionDetail } from "@/lib/supabase";
import { getAuthenticatedUserId } from "@/lib/supabase-server";

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

/**
 * GET /api/history
 * GET /api/history?sessionId=<uuid>  — detail for one owned session
 *
 * userId is always derived from the auth cookie — never from the query string.
 */
export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return jsonError("Unauthorized. Please log in.", 401);
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (sessionId) {
      const detail = await getUserSessionDetail(userId, sessionId.trim());
      return NextResponse.json({
        success: true,
        data: detail,
      });
    }

    const history = await getUserHistory(userId);
    return NextResponse.json({
      success: true,
      data: history,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error loading history.";
    const status = message.startsWith("Forbidden") ? 403 : 500;
    return jsonError(message, status);
  }
}
