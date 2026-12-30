import { prisma } from "@/lib/prisma";
import { cacheDel, cacheRemember } from "@/lib/redis";
import {
  DEFAULT_FREE_SHIPPING_THRESHOLD,
  DEFAULT_SHIPPING_CONFIG,
  DEFAULT_STANDARD_SHIPPING_FEE,
  ShippingConfig,
} from "@/lib/shipping-constants";

const SHIPPING_CONFIG_CACHE_KEY = "settings:shipping";

interface StoreRuntimeSettings extends ShippingConfig {
  maintenanceMode: boolean;
}

const DEFAULT_RUNTIME_SETTINGS: StoreRuntimeSettings = {
  ...DEFAULT_SHIPPING_CONFIG,
  maintenanceMode: false,
};

async function getStoreRuntimeSettings(): Promise<StoreRuntimeSettings> {
  try {
    return await cacheRemember<StoreRuntimeSettings>(SHIPPING_CONFIG_CACHE_KEY, 300, async () => {
      const store = await prisma.storeSettings.findUnique({
        where: { id: "default" },
        select: {
          freeShippingThreshold: true,
          flatShippingFee: true,
          maintenanceMode: true,
        },
      });

      if (!store) {
        return DEFAULT_RUNTIME_SETTINGS;
      }

      return {
        freeShippingThreshold: Number.isFinite(store.freeShippingThreshold)
          ? Math.max(0, store.freeShippingThreshold)
          : DEFAULT_FREE_SHIPPING_THRESHOLD,
        standardShippingFee: Number.isFinite(store.flatShippingFee)
          ? Math.max(0, store.flatShippingFee)
          : DEFAULT_STANDARD_SHIPPING_FEE,
        maintenanceMode: Boolean(store.maintenanceMode),
      };
    });
  } catch (err) {
    console.warn("Failed to load StoreSettings config, using defaults:", err);
    return DEFAULT_RUNTIME_SETTINGS;
  }
}

export async function getStoreShippingConfig(): Promise<ShippingConfig> {
  const runtime = await getStoreRuntimeSettings();
  return {
    freeShippingThreshold: runtime.freeShippingThreshold,
    standardShippingFee: runtime.standardShippingFee,
  };
}

export async function isStoreMaintenanceMode(): Promise<boolean> {
  const runtime = await getStoreRuntimeSettings();
  return runtime.maintenanceMode;
}

export async function invalidateShippingConfigCache(): Promise<void> {
  await cacheDel(SHIPPING_CONFIG_CACHE_KEY);
}
