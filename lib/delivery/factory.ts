import { DeliveryProvider } from "./types";
import { ManualDeliveryProvider } from "./providers/manual";
import { ShiprocketDeliveryProvider } from "./providers/shiprocket";
import { DelhiveryDeliveryProvider } from "./providers/delhivery";

/**
 * Retrieves the configured or requested delivery provider instance
 */
export function getDeliveryProvider(providerName?: string): DeliveryProvider {
  const chosen = (providerName || process.env.DELIVERY_PROVIDER || "MANUAL").toUpperCase();

  switch (chosen) {
    case "SHIPROCKET":
      return new ShiprocketDeliveryProvider();

    case "DELHIVERY":
      return new DelhiveryDeliveryProvider();

    case "MANUAL":
    case "GENERIC":
    default:
      return new ManualDeliveryProvider();
  }
}

/**
 * Returns metadata about available providers and whether credentials are configured
 */
export function getAvailableProviders(): Array<{
  id: string;
  name: string;
  isConfigured: boolean;
  isDefault: boolean;
}> {
  const active = (process.env.DELIVERY_PROVIDER || "MANUAL").toUpperCase();

  const hasShiprocket = Boolean(
    process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD
  );
  const hasDelhivery = Boolean(process.env.DELHIVERY_API_KEY);

  const providers = [
    {
      id: "MANUAL",
      name: "Manual Courier / Direct AWB Entry",
      isConfigured: true,
      isDefault: active === "MANUAL",
    },
    {
      id: "SHIPROCKET",
      name: "Shiprocket India (Aggregator API)",
      isConfigured: hasShiprocket,
      isDefault: active === "SHIPROCKET",
    },
    {
      id: "DELHIVERY",
      name: "Delhivery Direct Logistics (B2C API)",
      isConfigured: hasDelhivery,
      isDefault: active === "DELHIVERY",
    },
  ];

  return providers;
}
