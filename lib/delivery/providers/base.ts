import crypto from "crypto";
import {
  DeliveryProvider,
  CreateShipmentRequest,
  CreateShipmentResult,
  CancelShipmentRequest,
  CancelShipmentResult,
  TrackingResult,
  NormalizedWebhookEvent,
} from "../types";

export abstract class BaseDeliveryProvider implements DeliveryProvider {
  abstract readonly name: string;

  abstract createShipment(request: CreateShipmentRequest): Promise<CreateShipmentResult>;
  abstract cancelShipment(request: CancelShipmentRequest): Promise<CancelShipmentResult>;
  abstract trackShipment(trackingNumber: string, awbNumber?: string): Promise<TrackingResult>;
  abstract handleWebhook(payload: unknown): Promise<NormalizedWebhookEvent | null>;

  /**
   * Secure constant-time HMAC-SHA256 signature verification
   */
  verifyWebhookSignature(rawBody: string, signature: string, secret?: string): boolean {
    if (!signature || !secret) return false;
    try {
      const hmac = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
      const sigBuf = Buffer.from(signature, "hex");
      const hmacBuf = Buffer.from(hmac, "hex");
      if (sigBuf.length !== hmacBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, hmacBuf);
    } catch {
      return false;
    }
  }

  /**
   * Basic generic tracking number validator
   */
  validateTrackingNumber(trackingNumber: string): boolean {
    if (!trackingNumber) return false;
    const clean = trackingNumber.trim();
    return clean.length >= 6 && clean.length <= 40 && /^[A-Za-z0-9_-]+$/.test(clean);
  }

  /**
   * Resilient HTTP fetch with exponential backoff for temporary provider glitches
   */
  protected async fetchWithRetry(
    url: string,
    options: RequestInit,
    retries = 2,
    backoffMs = 500
  ): Promise<Response> {
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, options);
        if (res.status >= 500 && attempt < retries) {
          await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, attempt)));
          continue;
        }
        return res;
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, attempt)));
        }
      }
    }
    throw lastError || new Error(`Network failure calling provider: ${url}`);
  }
}
