import { NextRequest, NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { deleteNotification, receiveNotification } from "@/lib/green-api";
import { processGreenWebhook } from "@/lib/green-webhook";

export const runtime = "nodejs";
export const maxDuration = 15;

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin || !site) return false;
  try {
    return new URL(origin).origin === new URL(site).origin;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!(await getApiUser())) {
    return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const notification = await receiveNotification(5);
    if (!notification) return NextResponse.json({ ok: true, data: { received: false } });
    if (!notification.receiptId || !notification.body) {
      return NextResponse.json(
        { ok: false, error: "GREEN-API returned an incomplete notification; it was not acknowledged" },
        { status: 502 },
      );
    }

    await processGreenWebhook(notification.body as Record<string, unknown>);
    await deleteNotification(notification.receiptId);
    return NextResponse.json({
      ok: true,
      data: {
        received: true,
        receiptId: notification.receiptId,
        type: notification.body.typeWebhook ?? "unknown",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error
          ? error.message
          : "Notification processing failed; notification was not acknowledged",
      },
      { status: 502 },
    );
  }
}
