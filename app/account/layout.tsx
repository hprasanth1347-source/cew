import type { Metadata } from "next";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export const metadata: Metadata = {
  title: "My Account — SIDZIL Atelier",
  description: "Manage your SIDZIL orders, wishlist, delivery addresses, and account security.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AccountRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
