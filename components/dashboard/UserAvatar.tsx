"use client";

import React from "react";
import Image from "next/image";

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

export default function UserAvatar({
  src,
  name,
  size = "md",
  className = "",
}: UserAvatarProps) {
  const sizeClasses = {
    xs: "w-7 h-7 text-[10px]",
    sm: "w-9 h-9 text-xs",
    md: "w-11 h-11 text-sm",
    lg: "w-16 h-16 text-lg",
    xl: "w-24 h-24 text-2xl",
  }[size];

  const getInitials = (fullName?: string | null) => {
    if (!fullName) return "S";
    const parts = fullName.trim().split(" ");
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const initials = getInitials(name);

  if (src) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 border border-[#D3C4AC] bg-[#F7F0E6] shadow-sm ${sizeClasses} ${className}`}
      >
        <Image
          src={src}
          alt={name || "SIDZIL User"}
          fill
          sizes="(max-width: 768px) 64px, 96px"
          className="object-cover"
          unoptimized={src.startsWith("data:") || src.includes("localhost")}
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full shrink-0 flex items-center justify-center font-serif font-bold text-[#FAF9F6] bg-gradient-to-br from-[#4B2F23] to-[#2B1B14] border border-[#D3C4AC] shadow-sm select-none tracking-wider ${sizeClasses} ${className}`}
      aria-label={name || "SIDZIL User"}
    >
      {initials}
    </div>
  );
}
