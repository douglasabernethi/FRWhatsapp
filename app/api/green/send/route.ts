import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendTextMessage } from "@/lib/green-api";

export const runtime = "nodejs";

const payloadSchema = z.object({
  chatId: z.string().trim().min(5).max(128).regex(/^[0-9]+@(c\.us|g\.us)$/),
  message: z.string().trim().min(1).max(4096)
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid chatId or message" }, { status: 400 });
  }

  try {
    const result = await sendTextMessage(parsed.data.chatId, parsed.data.message);
    return NextResponse.json({ ok: true, data: result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Message could not be sent";
    return NextResponse.json({ ok: false, error: message }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
