import { NextRequest, NextResponse } from "next/server";
import { processDeliveryWebhook } from "@/server/delivery/webhook-service";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { provider: string } }
) {
  const provider = params.provider;
  if (!provider) {
    return NextResponse.json(
      { success: false, error: "Provider param required" },
      { status: 400 }
    );
  }

  try {
    const rawBody = await req.text();
    const headersObj: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      headersObj[key.toLowerCase()] = value;
    });

    const result = await processDeliveryWebhook(provider, rawBody, headersObj);

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    console.error(`Delivery webhook error for ${provider}:`, err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNAUTHORIZED_WEBHOOK")) {
      return NextResponse.json(
        { success: false, error: "Signature verification failed" },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { success: false, error: msg || "Webhook processing failed" },
      { status: 400 }
    );
  }
}
