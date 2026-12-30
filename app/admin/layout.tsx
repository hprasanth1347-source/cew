import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import AdminLayoutClient from "@/components/admin/AdminLayoutClient";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Protect admin routes server-side for verified staff roles
  if (!user || !isStaffRole(user.role)) {
    redirect("/login?error=admin_unauthorized");
  }

  return (
    <AdminLayoutClient
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      }}
    >
      {children}
    </AdminLayoutClient>
  );
}
