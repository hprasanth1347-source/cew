"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";

export interface StoryItem {
  step: string;
  title: string;
  subtitle: string;
  text: string;
  image: string;
  tag?: string;
}

export interface PhilosophyItem {
  number: string;
  name: string;
  summary: string;
  description: string;
}

export interface FounderItem {
  name: string;
  role: string;
  photo?: string;
  bio: string;
  social?: {
    instagram?: string;
    linkedin?: string;
    twitter?: string;
  };
}

export interface BrandSettingsData {
  id: string;
  brandName: string;
  tagline: string;
  logo: string | null;
  logoDark: string | null;
  logoLight: string | null;
  mobileLogo: string | null;
  favicon: string | null;
  footerLogo: string | null;
  logoWidth: number;
  headerLogoHeight: number;
  mobileLogoHeight: number;
  aboutTitle: string;
  aboutIntro: string;
  storyContent: string | null;
  philosophyContent: string | null;
  founderContent: string | null;
  maintenanceMode?: boolean;
  supportEmail?: string;
  supportPhone?: string;
  updatedAt?: string;
}

const DEFAULT_SETTINGS: BrandSettingsData = {
  id: "default",
  brandName: "CEW",
  tagline: "WEAR YOUR STORY",
  logo: "/cew-logo.jpg",
  logoDark: "/cew-logo.jpg",
  logoLight: "/cew-logo.jpg",
  mobileLogo: "/cew-logo.jpg",
  favicon: "/cew-logo.jpg",
  footerLogo: "/cew-logo.jpg",
  logoWidth: 140,
  headerLogoHeight: 32,
  mobileLogoHeight: 26,
  aboutTitle: "WEAR YOUR STORY",
  aboutIntro:
    "CEW creates contemporary clothing designed for people who want their everyday style to feel personal.",
  storyContent: null,
  philosophyContent: null,
  founderContent: null,
  maintenanceMode: false,
};

interface BrandContextType {
  settings: BrandSettingsData;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  previewSettings: Partial<BrandSettingsData> | null;
  setPreviewSettings: (preview: Partial<BrandSettingsData> | null) => void;
}

const BrandContext = createContext<BrandContextType>({
  settings: DEFAULT_SETTINGS,
  isLoading: false,
  refreshSettings: async () => {},
  previewSettings: null,
  setPreviewSettings: () => {},
});

export function BrandProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<BrandSettingsData>(DEFAULT_SETTINGS);
  const [previewSettings, setPreviewSettings] = useState<Partial<BrandSettingsData> | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/settings/brand", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.settings) {
          setSettings(json.data.settings);
        }
      }
    } catch (err) {
      console.warn("Could not fetch dynamic brand settings, using defaults.", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const mergedSettings = useMemo(() => {
    if (!previewSettings) return settings;
    return { ...settings, ...previewSettings };
  }, [settings, previewSettings]);

  return (
    <BrandContext.Provider
      value={{
        settings: mergedSettings,
        isLoading,
        refreshSettings: fetchSettings,
        previewSettings,
        setPreviewSettings,
      }}
    >
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand() {
  return useContext(BrandContext);
}
