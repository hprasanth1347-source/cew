import { BaseDeliveryProvider } from "./base";
import {
  CreateShipmentRequest,
  CreateShipmentResult,
  CancelShipmentRequest,
  CancelShipmentResult,
  TrackingResult,
  NormalizedWebhookEvent,
} from "../types";
import { normalizeProviderStatus } from "../status-normalizer";

export class DelhiveryDeliveryProvider extends BaseDeliveryProvider {
  readonly name = "DELHIVERY";

  private getBaseUrl(): string {
    return process.env.DELHIVERY_API_BASE_URL || "https://track.delhivery.com";
  }

  private getApiKey(): string {
    return process.env.DELHIVERY_API_KEY || "";
  }

  async createShipment(request: CreateShipmentRequest): Promise<CreateShipmentResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error("Delhivery credentials missing: DELHIVERY_API_KEY required");
    }

    try {
      const addr = request.shippingAddress;
      const shipmentData = {
        shipments: [
          {
            name: addr.fullName,
            add: addr.addressLine1,
            add2: addr.addressLine2 || "",
            pin: addr.postalCode,
            city: addr.city,
            state: addr.state,
            country: addr.country || "India",
            phone: addr.phone,
            order: request.orderNumber,
            payment_mode: request.paymentMethod === "COD" ? "COD" : "Prepaid",
            products_desc: request.items.map((i) => i.name).join(", "),
            cod_amount: request.paymentMethod === "COD" ? request.totalValue : 0,
            order_date: new Date().toISOString(),
            total_amount: request.totalValue,
            seller_add: process.env.DELHIVERY_SELLER_ADDRESS || "SIDZIL Atelier, MG Road, Bangalore",
            seller_name: "SIDZIL Atelier",
            seller_inv: request.orderNumber,
            quantity: request.items.reduce((s, it) => s + it.quantity, 0),
            waybill: "",
            shipment_width: request.dimensionsCm?.width || 15,
            shipment_height: request.dimensionsCm?.height || 5,
            weight: (request.weightKg || 0.5) * 1000,
          },
        ],
        pickup_location: {
          name: process.env.DELHIVERY_PICKUP_LOCATION || "Primary Warehouse",
        },
      };

      const formData = new URLSearchParams();
      formData.append("format", "json");
      formData.append("data", JSON.stringify(shipmentData));

      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/api/cmu/create.json`, {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(data.error || "Failed to create consignment with Delhivery");
      }

      const packageDetail = data.packages?.[0];
      const waybill = packageDetail?.waybill || "";

      return {
        success: true,
        provider: this.name,
        providerShipmentId: waybill,
        trackingNumber: waybill,
        awbNumber: waybill,
        courierName: "Delhivery Surface",
        trackingUrl: waybill ? `https://www.delhivery.com/track/package/${waybill}` : undefined,
        status: "CONFIRMED",
        estimatedDeliveryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        rawResponse: data,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Delhivery API transmission error";
      return {
        success: false,
        provider: this.name,
        trackingNumber: "",
        awbNumber: "",
        courierName: "Delhivery",
        status: "FAILED",
        error: msg || "Delhivery API transmission error",
      };
    }
  }

  async cancelShipment(request: CancelShipmentRequest): Promise<CancelShipmentResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) return { success: false, error: "Delhivery API key missing" };

    const waybill = request.awbNumber || request.trackingNumber;
    try {
      const res = await this.fetchWithRetry(`${this.getBaseUrl()}/api/p/edit`, {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          waybill,
          cancellation: true,
        }),
      });

      const data = await res.json();
      return {
        success: res.ok,
        message: data.status || "Cancellation registered with Delhivery",
        rawResponse: data,
      };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Failed to cancel shipment" };
    }
  }

  async trackShipment(trackingNumber: string, awbNumber?: string): Promise<TrackingResult> {
    const waybill = awbNumber || trackingNumber;
    const apiKey = this.getApiKey();

    try {
      const res = await this.fetchWithRetry(
        `${this.getBaseUrl()}/api/v1/packages/json/?waybill=${encodeURIComponent(waybill)}`,
        {
          method: "GET",
          headers: apiKey ? { Authorization: `Token ${apiKey}` } : {},
        }
      );

      if (!res.ok) {
        throw new Error(`Delhivery track query failed with status ${res.status}`);
      }

      const data = await res.json();
      const pkg = data.ShipmentData?.[0]?.Shipment;
      if (!pkg) {
        throw new Error("Package not found in Delhivery system");
      }

      const rawStatus = pkg.Status?.Status || "In Transit";
      const normalizedStatus = normalizeProviderStatus(this.name, rawStatus);

      const scans = (pkg.Scans || []) as Array<{
        ScanDetail?: {
          Scan?: string;
          Instructions?: string;
          ScannedLocation?: string;
          ScanDateTime?: string;
          ScanId?: string | number;
        };
      }>;
      const milestones = scans.map((sc) => ({
        status: normalizeProviderStatus(this.name, sc.ScanDetail?.Scan || rawStatus),
        rawStatus: sc.ScanDetail?.Scan || rawStatus,
        description: sc.ScanDetail?.Instructions || sc.ScanDetail?.Scan || "Scan activity",
        location: sc.ScanDetail?.ScannedLocation || null,
        timestamp: new Date(sc.ScanDetail?.ScanDateTime || Date.now()),
        providerEventId: sc.ScanDetail?.ScanId ? String(sc.ScanDetail.ScanId) : undefined,
      }));

      return {
        success: true,
        trackingNumber: waybill,
        awbNumber: waybill,
        courierName: "Delhivery",
        status: normalizedStatus,
        subStatus: rawStatus,
        milestones,
        trackingUrl: `https://www.delhivery.com/track/package/${waybill}`,
        rawResponse: data,
      };
    } catch (err: unknown) {
      return {
        success: false,
        trackingNumber: waybill,
        courierName: "Delhivery",
        status: "IN_TRANSIT",
        milestones: [],
        error: (err instanceof Error ? err.message : "") || "Failed to query Delhivery tracking",
      };
    }
  }

  async handleWebhook(payload: unknown): Promise<NormalizedWebhookEvent | null> {
    const p = (payload && typeof payload === "object" ? payload : {}) as {
      waybill?: string;
      status?: string;
      scan_id?: string | number;
      instructions?: string;
      location?: string | null;
      scan_time?: string;
      Shipment?: {
        AWB?: string;
        Status?: { Status?: string; Location?: string | null };
      };
    };
    const waybill = p.waybill || p.Shipment?.AWB;
    if (!waybill) return null;

    const rawStatus = p.status || p.Shipment?.Status?.Status || "In Transit";
    const eventId = p.scan_id || `${waybill}_${Date.now()}`;

    return {
      provider: this.name,
      providerEventId: String(eventId),
      trackingNumber: waybill,
      awbNumber: waybill,
      status: normalizeProviderStatus(this.name, rawStatus),
      rawStatus,
      description: p.instructions || `Courier status: ${rawStatus}`,
      location: p.location || p.Shipment?.Status?.Location || null,
      timestamp: p.scan_time ? new Date(p.scan_time) : new Date(),
      rawPayload: payload,
    };
  }
}
