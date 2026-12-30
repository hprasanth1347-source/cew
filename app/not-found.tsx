import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SidzilIcon } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-4 text-center">
      <SidzilIcon className="w-16 h-16 text-[#6B4633] mb-6 animate-pulse" />
      <span className="text-xs font-mono tracking-[0.3em] text-[#6B4633] uppercase">
        ERROR 404
      </span>
      <h1
        className="text-3xl sm:text-5xl font-bold font-serif text-[#35221A] uppercase tracking-wide mt-2 mb-4"
      >
        THIS STORY DOESN&apos;T EXIST
      </h1>
      <p className="text-sm text-[#4B2F23] max-w-md mb-8">
        The silhouette, garment, or page you were looking for could not be found in our archive.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>RETURN TO HOMEPAGE</span>
      </Link>
    </div>
  );
}
