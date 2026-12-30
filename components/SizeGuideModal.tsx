"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName?: string;
}

export default function SizeGuideModal({ isOpen, onClose, categoryName = "T-Shirts & Hoodies" }: SizeGuideModalProps) {
  const [unit, setUnit] = useState<"inches" | "cm">("inches");

  if (!isOpen) return null;

  const measurements = [
    { size: "XS", chest: unit === "inches" ? "38" : "96", length: unit === "inches" ? "27" : "68", shoulder: unit === "inches" ? "19.5" : "49", sleeve: unit === "inches" ? "8.5" : "21" },
    { size: "S", chest: unit === "inches" ? "40" : "101", length: unit === "inches" ? "28" : "71", shoulder: unit === "inches" ? "20.5" : "52", sleeve: unit === "inches" ? "9.0" : "23" },
    { size: "M", chest: unit === "inches" ? "42" : "106", length: unit === "inches" ? "29" : "74", shoulder: unit === "inches" ? "21.5" : "54", sleeve: unit === "inches" ? "9.5" : "24" },
    { size: "L", chest: unit === "inches" ? "44" : "112", length: unit === "inches" ? "30" : "76", shoulder: unit === "inches" ? "22.5" : "57", sleeve: unit === "inches" ? "10.0" : "25" },
    { size: "XL", chest: unit === "inches" ? "46" : "117", length: unit === "inches" ? "31" : "79", shoulder: unit === "inches" ? "23.5" : "60", sleeve: unit === "inches" ? "10.5" : "26" },
    { size: "XXL", chest: unit === "inches" ? "48" : "122", length: unit === "inches" ? "32" : "81", shoulder: unit === "inches" ? "24.5" : "62", sleeve: unit === "inches" ? "11.0" : "28" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF9F6] rounded-2xl p-6 sm:p-8 shadow-2xl border border-[#E7D6C1] text-[#2B1B14]">
        <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-4 mb-6">
          <div>
            <h3 className="text-xl font-bold font-serif uppercase tracking-wider text-[#35221A]">
              SIZE GUIDE — {categoryName}
            </h3>
            <p className="text-xs text-[#6B4633] mt-1 font-sans">
              Designed with relaxed, drop-shoulder streetwear proportions.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-[#E7D6C1] hover:bg-[#6B4633] hover:text-[#FAF9F6] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unit Toggle */}
        <div className="flex justify-end mb-4">
          <div className="flex border border-[#B89F87] rounded-lg p-0.5 text-xs font-semibold">
            <button
              onClick={() => setUnit("inches")}
              className={`px-3 py-1 rounded-md transition ${
                unit === "inches" ? "bg-[#4B2F23] text-[#FAF9F6]" : "text-[#4B2F23] hover:bg-[#E7D6C1]"
              }`}
            >
              Inches
            </button>
            <button
              onClick={() => setUnit("cm")}
              className={`px-3 py-1 rounded-md transition ${
                unit === "cm" ? "bg-[#4B2F23] text-[#FAF9F6]" : "text-[#4B2F23] hover:bg-[#E7D6C1]"
              }`}
            >
              CM
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#6B4633] text-[#35221A] font-bold">
                <th className="py-2.5 px-3">Size</th>
                <th className="py-2.5 px-3">Chest ({unit})</th>
                <th className="py-2.5 px-3">Length ({unit})</th>
                <th className="py-2.5 px-3">Shoulder ({unit})</th>
                <th className="py-2.5 px-3">Sleeve ({unit})</th>
              </tr>
            </thead>
            <tbody>
              {measurements.map((row) => (
                <tr key={row.size} className="border-b border-[#E7D6C1] hover:bg-[#F7F0E6]">
                  <td className="py-2.5 px-3 font-bold text-[#4B2F23]">{row.size}</td>
                  <td className="py-2.5 px-3">{row.chest}</td>
                  <td className="py-2.5 px-3">{row.length}</td>
                  <td className="py-2.5 px-3">{row.shoulder}</td>
                  <td className="py-2.5 px-3">{row.sleeve}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 pt-4 border-t border-[#E7D6C1] text-xs text-[#6B4633] space-y-1">
          <p>• <strong>Tip:</strong> If you prefer an extreme oversized drape, size up one notch.</p>
          <p>• <strong>Questions?</strong> Message our stylist team directly on WhatsApp for personal sizing advice.</p>
        </div>
      </div>
    </div>
  );
}
