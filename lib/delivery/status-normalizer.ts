import { NormalizedShipmentStatus } from "./types";

/**
 * Ordered sequence of standard delivery milestones for visual timelines
 */
export const DELIVERY_TIMELINE_STEPS: NormalizedShipmentStatus[] = [
  "CREATED",
  "CONFIRMED",
  "PACKED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

/**
 * Maps raw provider statuses to SIDZIL's unified normalized status
 */
export function normalizeProviderStatus(
  provider: string,
  rawStatus: string | number
): NormalizedShipmentStatus {
  if (!rawStatus) return "CREATED";
  const s = String(rawStatus).trim().toUpperCase();

  // Shiprocket Specific Numeric / String Statuses
  if (provider.toLowerCase() === "shiprocket") {
    switch (s) {
      case "1":
      case "AWB ASSIGNED":
        return "CONFIRMED";
      case "2":
      case "LABEL GENERATED":
      case "PICKUP SCHEDULED":
        return "PACKED";
      case "3":
      case "PICKUP QUEUED":
        return "READY_FOR_PICKUP";
      case "6":
      case "PICKED UP":
      case "SHIPPED":
        return "PICKED_UP";
      case "17":
      case "OUT FOR PICKUP":
        return "READY_FOR_PICKUP";
      case "18":
      case "IN TRANSIT":
      case "REACHED AT DESTINATION":
        return "IN_TRANSIT";
      case "19":
      case "OUT FOR DELIVERY":
        return "OUT_FOR_DELIVERY";
      case "7":
      case "DELIVERED":
        return "DELIVERED";
      case "8":
      case "CANCELED":
      case "CANCELLED":
        return "CANCELLED";
      case "9":
      case "RTO INITIATED":
        return "RTO_INITIATED";
      case "10":
      case "RTO DELIVERED":
        return "RTO_DELIVERED";
      case "11":
      case "PENDING":
        return "CREATED";
      case "12":
      case "LOST":
        return "LOST";
      case "13":
      case "PICKUP ERROR":
      case "EXCEPTION":
        return "EXCEPTION";
      case "14":
      case "RTO ACKNOWLEDGED":
      case "RTO IN TRANSIT":
        return "RTO_IN_TRANSIT";
    }
  }

  // Delhivery Specific Statuses
  if (provider.toLowerCase() === "delhivery") {
    if (s.includes("MANIFEST") || s === "OPEN") return "CREATED";
    if (s.includes("PENDING")) return "READY_FOR_PICKUP";
    if (s.includes("PICKED") || s.includes("DISPATCHED")) return "PICKED_UP";
    if (s.includes("TRANSIT") || s.includes("HUB")) return "IN_TRANSIT";
    if (s.includes("OUT FOR DELIVERY") || s.includes("OFD")) return "OUT_FOR_DELIVERY";
    if (s.includes("DELIVERED")) return "DELIVERED";
    if (s.includes("CANCEL")) return "CANCELLED";
    if (s.includes("RTO") && s.includes("DELIVERED")) return "RTO_DELIVERED";
    if (s.includes("RTO")) return "RTO_INITIATED";
    if (s.includes("DTO") || s.includes("RETURN")) return "RETURNED";
    if (s.includes("FAIL") || s.includes("UNDELIVERED") || s.includes("ATTEMPTED")) return "DELIVERY_ATTEMPTED";
    if (s.includes("LOST")) return "LOST";
  }



  // Generic / Standard Keyword Matching
  if (s.includes("DELIVERED") && !s.includes("OUT") && !s.includes("RTO")) return "DELIVERED";
  if (s.includes("OUT FOR DELIVERY") || s === "OFD") return "OUT_FOR_DELIVERY";
  if (s.includes("TRANSIT") || s.includes("HUB") || s.includes("REACHED")) return "IN_TRANSIT";
  if (s.includes("PICKED") || s.includes("DEPARTED") || s.includes("SHIPPED")) return "PICKED_UP";
  if (s.includes("PACK") || s.includes("READY")) return "PACKED";
  if (s.includes("CONFIRM") || s.includes("AWB")) return "CONFIRMED";
  if (s.includes("CANCEL")) return "CANCELLED";
  if (s.includes("RTO") && s.includes("DELIVERED")) return "RTO_DELIVERED";
  if (s.includes("RTO")) return "RTO_INITIATED";
  if (s.includes("ATTEMPT")) return "DELIVERY_ATTEMPTED";
  if (s.includes("FAIL")) return "FAILED";
  if (s.includes("LOST")) return "LOST";

  return "IN_TRANSIT";
}

/**
 * Determines whether shipment is in a terminal final state
 */
export function isTerminalShipmentStatus(status: NormalizedShipmentStatus): boolean {
  return ["DELIVERED", "CANCELLED", "RTO_DELIVERED", "RETURNED", "LOST"].includes(status);
}

/**
 * Derives parent Order status based on normalized Shipment event
 * Follows strict e-commerce safety rules: NEVER revert a higher state to lower
 */
export function deriveOrderStatusFromShipment(
  shipmentStatus: NormalizedShipmentStatus,
  currentOrderStatus: string
): string | null {
  const current = currentOrderStatus.toUpperCase();

  // If order is already completed or refunded, do not mutate unless return flow
  if (current === "REFUNDED" || current === "CANCELLED") {
    return null;
  }

  switch (shipmentStatus) {
    case "DELIVERED":
      return current !== "DELIVERED" ? "DELIVERED" : null;

    case "OUT_FOR_DELIVERY":
      if (current !== "DELIVERED") return "SHIPPED";
      return null;

    case "IN_TRANSIT":
    case "ARRIVED_AT_HUB":
    case "PICKED_UP":
      if (["PLACED", "CONFIRMED", "PROCESSING", "PACKED"].includes(current)) {
        return "SHIPPED";
      }
      return null;

    case "PACKED":
    case "READY_FOR_PICKUP":
      if (["PLACED", "CONFIRMED"].includes(current)) {
        return "CONFIRMED";
      }
      return null;

    case "RTO_DELIVERED":
    case "RETURNED":
      return "RETURNED";

    default:
      return null;
  }
}

/**
 * Returns human-friendly tracking copy and icon name
 */
export function getStatusDisplayInfo(status: NormalizedShipmentStatus): {
  label: string;
  badgeClass: string;
  description: string;
} {
  switch (status) {
    case "CREATED":
      return {
        label: "Shipment Created",
        badgeClass: "bg-stone-100 text-stone-800 border-stone-300",
        description: "Shipping manifest generated and registered with carrier.",
      };
    case "CONFIRMED":
      return {
        label: "AWB Assigned",
        badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
        description: "Carrier waybill confirmed; awaiting dispatch pickup.",
      };
    case "PACKED":
      return {
        label: "Packed & Sealed",
        badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
        description: "Order carefully packaged at SIDZIL atelier and ready for courier.",
      };
    case "READY_FOR_PICKUP":
      return {
        label: "Ready for Pickup",
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        description: "Courier driver dispatched to atelier for consignment collection.",
      };
    case "PICKED_UP":
      return {
        label: "Picked Up",
        badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
        description: "Package handed over to courier and scanned into initial facility.",
      };
    case "IN_TRANSIT":
      return {
        label: "In Transit",
        badgeClass: "bg-sky-50 text-sky-800 border-sky-300",
        description: "Consignment moving between logistics sorting centers.",
      };
    case "ARRIVED_AT_HUB":
      return {
        label: "At Local Hub",
        badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-300",
        description: "Package received at the final destination delivery center.",
      };
    case "OUT_FOR_DELIVERY":
      return {
        label: "Out for Delivery",
        badgeClass: "bg-amber-100 text-amber-900 border-amber-400 font-bold",
        description: "Courier executive is en route to your shipping address today.",
      };
    case "DELIVERED":
      return {
        label: "Delivered",
        badgeClass: "bg-emerald-100 text-emerald-950 border-emerald-400 font-bold",
        description: "Consignment safely delivered and acknowledged.",
      };
    case "DELIVERY_ATTEMPTED":
      return {
        label: "Delivery Attempted",
        badgeClass: "bg-orange-50 text-orange-900 border-orange-300",
        description: "Delivery was attempted; reattempt scheduled for next business day.",
      };
    case "FAILED":
      return {
        label: "Delivery Failed",
        badgeClass: "bg-rose-50 text-rose-900 border-rose-300",
        description: "Delivery could not be completed. Customer support notified.",
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        badgeClass: "bg-stone-200 text-stone-700 border-stone-300",
        description: "Shipment cancelled prior to dispatch.",
      };
    case "RTO_INITIATED":
    case "RTO_IN_TRANSIT":
      return {
        label: "Return in Transit",
        badgeClass: "bg-purple-50 text-purple-900 border-purple-300",
        description: "Package returning to SIDZIL distribution hub.",
      };
    case "RTO_DELIVERED":
    case "RETURNED":
      return {
        label: "Returned to Atelier",
        badgeClass: "bg-purple-100 text-purple-950 border-purple-400",
        description: "Consignment safely received back at warehouse.",
      };
    default:
      return {
        label: status.replace(/_/g, " "),
        badgeClass: "bg-stone-100 text-stone-800 border-stone-300",
        description: "Delivery progress update recorded.",
      };
  }
}
