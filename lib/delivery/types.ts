/**
 * SIDZIL Automated Delivery & Tracking Architecture
 * Domain Types, Enums, and Provider Contracts
 */

export type NormalizedShipmentStatus =
  | "CREATED"
  | "CONFIRMED"
  | "PACKED"
  | "READY_FOR_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_AT_HUB"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "DELIVERY_ATTEMPTED"
  | "FAILED"
  | "CANCELLED"
  | "RTO_INITIATED"
  | "RTO_IN_TRANSIT"
  | "RTO_DELIVERED"
  | "RETURNED"
  | "LOST"
  | "EXCEPTION";

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ShipmentItem {
  name: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  weightGrams?: number;
}

export interface CreateShipmentRequest {
  orderId: string;
  orderNumber: string;
  shippingAddress: DeliveryAddress;
  items: ShipmentItem[];
  totalValue: number;
  paymentMethod: "PREPAID" | "COD";
  codAmount?: number;
  weightKg?: number;
  dimensionsCm?: {
    length: number;
    width: number;
    height: number;
  };
  preferredCourier?: string;
}

export interface CreateShipmentResult {
  success: boolean;
  provider: string;
  providerShipmentId?: string;
  trackingNumber: string;
  awbNumber: string;
  courierName: string;
  trackingUrl?: string;
  status: NormalizedShipmentStatus;
  estimatedDeliveryDate?: Date;
  labelUrl?: string;
  rawResponse?: unknown;
  error?: string;
}

export interface TrackingMilestone {
  status: NormalizedShipmentStatus;
  rawStatus: string;
  description: string;
  location?: string | null;
  timestamp: Date;
  providerEventId?: string;
}

export interface TrackingResult {
  success: boolean;
  trackingNumber: string;
  awbNumber?: string;
  courierName: string;
  status: NormalizedShipmentStatus;
  subStatus?: string;
  estimatedDeliveryDate?: Date;
  milestones: TrackingMilestone[];
  trackingUrl?: string;
  rawResponse?: unknown;
  error?: string;
}

export interface CancelShipmentRequest {
  shipmentId: string;
  trackingNumber?: string;
  awbNumber?: string;
  providerShipmentId?: string;
  reason?: string;
}

export interface CancelShipmentResult {
  success: boolean;
  message?: string;
  rawResponse?: unknown;
  error?: string;
}

export interface LabelResult {
  success: boolean;
  labelUrl?: string;
  format?: "PDF" | "ZPL" | "URL";
  rawResponse?: unknown;
  error?: string;
}

export interface PickupResult {
  success: boolean;
  pickupTokenNumber?: string;
  scheduledDate?: Date;
  rawResponse?: unknown;
  error?: string;
}

export interface NormalizedWebhookEvent {
  provider: string;
  providerEventId: string;
  trackingNumber?: string;
  awbNumber?: string;
  providerShipmentId?: string;
  status: NormalizedShipmentStatus;
  rawStatus: string;
  description: string;
  location?: string | null;
  timestamp: Date;
  estimatedDeliveryDate?: Date;
  rawPayload: unknown;
}

/**
 * Universal Delivery Provider Interface
 */
export interface DeliveryProvider {
  readonly name: string;
  createShipment(request: CreateShipmentRequest): Promise<CreateShipmentResult>;
  cancelShipment(request: CancelShipmentRequest): Promise<CancelShipmentResult>;
  trackShipment(trackingNumber: string, awbNumber?: string): Promise<TrackingResult>;
  generateLabel?(shipmentId: string): Promise<LabelResult>;
  requestPickup?(shipmentId: string): Promise<PickupResult>;
  verifyWebhookSignature(rawBody: string, signature: string, secret?: string): boolean;
  handleWebhook(payload: unknown): Promise<NormalizedWebhookEvent | null>;
  validateTrackingNumber(trackingNumber: string): boolean;
}
