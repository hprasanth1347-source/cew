import { BaseDeliveryProvider } from "./base";
import {
  CreateShipmentRequest,
  CreateShipmentResult,
  CancelShipmentRequest,
  CancelShipmentResult,
  TrackingResult,
  NormalizedWebhookEvent,
} from "../types";

/**
 * Mock Delivery Provider for automated testing & sandbox development
 * STRICTLY FORBIDDEN IN PRODUCTION
 */
export class MockDeliveryProvider extends BaseDeliveryProvider {
  readonly name = "MOCK";

  constructor() {
    super();
    if (process.env.NODE_ENV === "production") {
      throw new Error("SECURITY ALERT: MockDeliveryProvider is strictly forbidden in production mode!");
    }
  }

  async createShipment(_request: CreateShipmentRequest): Promise<CreateShipmentResult> {
    void _request;
    const awb = `MOCK-AWB-${Date.now().toString().slice(-6)}`;
    return {
      success: true,
      provider: this.name,
      providerShipmentId: `mock_shp_${Date.now()}`,
      trackingNumber: awb,
      awbNumber: awb,
      courierName: "Delhivery Air (Simulated)",
      trackingUrl: `https://www.delhivery.com/track/package/${awb}`,
      status: "CONFIRMED",
      estimatedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      labelUrl: `https://mock.delivery.local/labels/${awb}.pdf`,
      rawResponse: { simulated: true, timestamp: Date.now() },
    };
  }

  async cancelShipment(request: CancelShipmentRequest): Promise<CancelShipmentResult> {
    return {
      success: true,
      message: `Simulated cancellation of shipment ${request.trackingNumber || request.shipmentId}`,
      rawResponse: { simulated: true },
    };
  }

  async trackShipment(trackingNumber: string, awbNumber?: string): Promise<TrackingResult> {
    const code = awbNumber || trackingNumber;
    return {
      success: true,
      trackingNumber: code,
      awbNumber: code,
      courierName: "Delhivery Air (Simulated)",
      status: "IN_TRANSIT",
      estimatedDeliveryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      milestones: [
        {
          status: "PACKED",
          rawStatus: "Order Packed",
          description: "Package sealed at SIDZIL atelier",
          location: "Bangalore Atelier Hub",
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
        {
          status: "PICKED_UP",
          rawStatus: "Picked Up by Courier",
          description: "Consignment handed over to courier executive",
          location: "Bangalore Logistics Gateway",
          timestamp: new Date(Date.now() - 18 * 60 * 60 * 1000),
        },
        {
          status: "IN_TRANSIT",
          rawStatus: "In Transit to Destination Hub",
          description: "Package forwarded through national air transit",
          location: "Mumbai Gateway Sorting Facility",
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
        },
      ],
      trackingUrl: `https://www.delhivery.com/track/package/${code}`,
    };
  }

  async handleWebhook(payload: unknown): Promise<NormalizedWebhookEvent | null> {
    const p = (payload && typeof payload === "object" ? payload : {}) as {
      trackingNumber?: string;
      awbNumber?: string;
      eventId?: string;
      status?: NormalizedWebhookEvent["status"];
      rawStatus?: string;
      description?: string;
      location?: string | null;
    };
    const trackingCode = p.trackingNumber || p.awbNumber || "MOCK-AWB-123456";
    return {
      provider: this.name,
      providerEventId: p.eventId || `mock_evt_${Date.now()}`,
      trackingNumber: trackingCode,
      awbNumber: trackingCode,
      status: p.status || "OUT_FOR_DELIVERY",

      rawStatus: p.rawStatus || "Simulated Out for Delivery",
      description: p.description || "Package out for delivery by mock driver",
      location: p.location || "Local Delivery Center",
      timestamp: new Date(),
      rawPayload: payload,
    };
  }
}
