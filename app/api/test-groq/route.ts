import { NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";

// Throwaway test route — delete before final hackathon submission.
export async function GET() {
  const result = await callGroq(
    "You are a helpful assistant.",
    "Say hello in one sentence."
  );

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: result.error },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    text: result.text,
  });
}
