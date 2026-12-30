import { BaseDeliveryProvider } from "./base";
import {
  CreateShipmentRequest,
  CreateShipmentResult,
  CancelShipmentRequest,
  CancelShipmentResult,
  TrackingResult,
  NormalizedWebhookEvent,
  LabelResult,
  PickupResult,
} from "../types";
import { normalizeProviderStatus } from "../status-normalizer";

let cachedToken: string | null = null;
let tokenExpiresAt: number = 0;

export class ShiprocketDeliveryProvider extends BaseDeliveryProvider {
  readonly name = "SHIPROCKET";

  private getBaseUrl(): string {
    return process.env.SHIPROCKET_API_BASE_URL || "https://apiv2.shiprocket.in/v1/external";
  }

  private getEmail(): string {
    return process.env.SHIPROCKET_EMAIL || "";
  }

  private getPassword(): string {
    return process.env.SHIPROCKET_PASSWORD || "";
  }

  /**
   * Authenticates against Shiprocket REST API with cached token handling
   */
  private async getAuthToken(): Promise<string> {
    if (cachedToken && Date.now() < tokenExpiresAt - 60000) {
      return cachedToken;
    }

    const email = this.getEmail();
    const password = this.getPassword();

    if (!email || !password) {
      throw new Error("Shiprocket credentials missing: SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD required");
    }

    const res = await this.fetchWithRetry(`${this.getBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Shiprocket auth failed (${res.status}): ${errText}`);
    }

    const data = await res.json();
    if (!data.token) {
      throw new Error("Shiprocket auth response missing token");
    }

    cachedToken = data.token as string;
    // Shiprocket tokens last ~10 days; cache for 9 days
    tokenExpiresAt = Date.now() + 9 * 24 * 60 * 60 * 1000;
    return cachedToken;

  }

  async createShipment(request: CreateShipmentRequest): Promise<CreateShipmentResult> {
    try {
      const token = await this.getAuthToken();
      const addr = request.shippingAddress;
      const orderDate = new Date().toISOString().replace(/T/, " ").replace(/\..+/, "");

      const orderPayload = {
        order_id: request.orderNumber,
        order_date: orderDate,
        pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "Primary Atelier",
        billing_customer_name: addr.fullName,
        billing_last_name: "",
        billing_address: addr.addressLine1,
        billing_address_2: addr.addressLine2 || "",
        billing_city: addr.city,
        billing_pincode: addr.postalCode,
        billing_state: addr.state,
        billing_country: addr.country || "India",
        billing_email: addr.email,
        billing_phone: addr.phone,
        shipping_is_billing: true,
        order_items: request.items.map((it) => ({
          name: it.name,
          sku: it.sku || `SKU-${it.name.replace(/\s+/g, "-")}`,
          units: it.quantity,
          selling_price: it.unitPrice,
        })),
        payment_method: request.paymentMethod === "COD" ? "COD" : "Prepaid",
        sub_total: request.totalValue,
        length: request.dimensionsCm?.length || 20,
        breadth: request.dimensionsCm?.width || 15,
        height: request.dimensionsCm?.height || 5,
        weight: request.weightKg || 0.5,
      };

      const createRes = await this.fetchWithRetry(`${this.getBaseUrl()}/orders/create/adhoc`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderPayload),
      });

      const createData = await createRes.json();
      if (!createRes.ok || !createData.shipment_id) {
        throw new Error(createData.message || "Failed to create shipment in Shiprocket");
      }

      const shipmentId = String(createData.shipment_id);

      // Request AWB assignment immediately
      let awbNumber = "";
      let courierName = "Shiprocket Express";

      try {
        const awbRes = await this.fetchWithRetry(`${this.getBaseUrl()}/courier/assign/awb`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ shipment_id: shipmentId }),
        });
        const awbData = await awbRes.json();
        if (awbData.response?.data?.awb_code) {
          awbNumber = awbData.response.data.awb_code;
          courierName = awbData.response.data.courier_name || courierName;
        }
      } catch (awbErr) {
        console.warn("AWB auto-assignment deferred in Shiprocket:", awbErr);
      }

      return {
        success: true,
        provider: this.name,
        providerShipmentId: shipmentId,
        trackingNumber: awbNumber || shipmentId,
        awbNumber: awbNumber,
        courierName,
        trackingUrl: awbNumber
          ? `https://shiprocket.co//tracking/${awbNumber}`
          : undefined,
        status: awbNumber ? "CONFIRMED" : "CREATED",
        estimatedDeliveryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        rawResponse: createData,
      };
    } catch (err: unknown) {
      return {
        success: false,
        provider: this.name,
        trackingNumber: "",
        awbNumber: "",
        courierName: "Shiprocket",
        status: "FAILED",
        error: (err instanceof Error ? err.message : "") || "Shiprocket shipment creation failure",
      };
    }
  }

  async cancelShipment(request: CancelShipmentRequest): Promise<CancelShipmentResult> {
    try {
      const token = await this.getAuthToken();
      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/orders/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ids: [request.providerShipmentId || request.awbNumber],
        }),
      });

      const data = await res.json();
      return {
        success: res.ok,
        message: data.message || "Shipment cancellation processed",
        rawResponse: data,
      };
    } catch (err: unknown) {
      return {
        success: false,
        error: (err instanceof Error ? err.message : "") || "Failed to cancel shipment with Shiprocket",
      };
    }
  }

  async trackShipment(trackingNumber: string, awbNumber?: string): Promise<TrackingResult> {
    const awb = awbNumber || trackingNumber;
    try {
      const token = await this.getAuthToken();
      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/courier/track/awb/${encodeURIComponent(awb)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error(`Tracking lookup failed with code ${res.status}`);
      }

      const data = await res.json();
      const trackData = data.tracking_data;
      if (!trackData) {
        throw new Error(data.message || "No tracking records found for AWB");
      }

      const currentStatusRaw = trackData.shipment_track?.[0]?.current_status || "IN_TRANSIT";
      const courierName = trackData.shipment_track?.[0]?.courier_name || "Shiprocket Express";
      const normalizedStatus = normalizeProviderStatus(this.name, currentStatusRaw);

      const scans = (trackData.shipment_track_activities || []) as Array<{
        activity: string;
        location?: string | null;
        date?: string;
        sr_status_id?: string | number;
      }>;
      const milestones = scans.map((s) => ({
        status: normalizeProviderStatus(this.name, s.activity),
        rawStatus: s.activity,
        description: s.activity,
        location: s.location || null,
        timestamp: new Date(s.date || Date.now()),
        providerEventId: s.sr_status_id ? String(s.sr_status_id) : undefined,
      }));

      return {
        success: true,
        trackingNumber: awb,
        awbNumber: awb,
        courierName,
        status: normalizedStatus,
        subStatus: currentStatusRaw,
        milestones,
        trackingUrl: `https://shiprocket.co//tracking/${awb}`,
        rawResponse: data,
      };
    } catch (err: unknown) {
      return {
        success: false,
        trackingNumber: awb,
        courierName: "Shiprocket",
        status: "IN_TRANSIT",
        milestones: [],
        error: (err instanceof Error ? err.message : "") || "Unable to sync Shiprocket tracking",
      };
    }
  }

  async generateLabel(shipmentId: string): Promise<LabelResult> {
    try {
      const token = await this.getAuthToken();
      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/courier/generate/label`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shipment_id: [shipmentId] }),
      });
      const data = await res.json();
      return {
        success: res.ok,
        labelUrl: data.label_url,
        format: "PDF",
        rawResponse: data,
      };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Failed to generate label" };
    }
  }

  async requestPickup(shipmentId: string): Promise<PickupResult> {
    try {
      const token = await this.getAuthToken();
      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/courier/generate/pickup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shipment_id: [shipmentId] }),
      });
      const data = await res.json();
      return {
        success: res.ok,
        pickupTokenNumber: data.pickup_token_number,
        rawResponse: data,
      };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Failed to request pickup" };
    }
  }

  async handleWebhook(payload: unknown): Promise<NormalizedWebhookEvent | null> {
    const p = (payload && typeof payload === "object" ? payload : {}) as {
      awb?: string;
      current_status?: string;
      status?: string;
      etd_id?: string | number;
      current_status_id?: string | number;
      shipment_id?: string | number;
      scans?: Array<{ activity?: string; location?: string | null }>;
      current_location?: string | null;
      current_timestamp?: string;
    };
    if (!p.awb) return null;

    const rawStatus = p.current_status || p.status || "IN_TRANSIT";
    const eventId = p.etd_id || `${p.awb}_${p.current_status_id || Date.now()}`;

    return {
      provider: this.name,
      providerEventId: String(eventId),
      trackingNumber: p.awb,
      awbNumber: p.awb,
      providerShipmentId: p.shipment_id ? String(p.shipment_id) : undefined,
      status: normalizeProviderStatus(this.name, rawStatus),
      rawStatus,
      description: p.scans?.[0]?.activity || `Status update: ${rawStatus}`,
      location: p.scans?.[0]?.location || p.current_location || null,
      timestamp: p.current_timestamp ? new Date(p.current_timestamp) : new Date(),
      rawPayload: payload,
    };
  }
}
