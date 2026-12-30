"use client";

import React from "react";
import { MapPin, Edit3, Trash2, CheckCircle2 } from "lucide-react";

export interface AddressData {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface AddressCardProps {
  address: AddressData;
  onEdit: (addr: AddressData) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}

export default function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
}: AddressCardProps) {
  return (
    <div
      className={`relative p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border transition-all duration-300 shadow-sm flex flex-col justify-between gap-4 ${
        address.isDefault
          ? "border-[#6B4633] ring-1 ring-[#6B4633]"
          : "border-[#E7D6C1] hover:border-[#B89F87]"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E7D6C1] flex items-center justify-center text-[#6B4633]">
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <h4 className="text-sm font-bold text-[#35221A] font-serif uppercase tracking-wider">
              {address.fullName}
            </h4>
          </div>

          {address.isDefault && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF1D6] text-[#7A5B0B] border border-[#E8D497] text-[10px] font-mono font-bold tracking-wider uppercase">
              <CheckCircle2 className="w-3 h-3" />
              Default
            </span>
          )}
        </div>

        <p className="text-xs font-mono text-[#6B4633] mb-2 font-medium">
          {address.phone}
        </p>

        <div className="text-xs text-[#4B2F23] font-sans leading-relaxed space-y-0.5">
          <p>{address.addressLine1}</p>
          {address.addressLine2 && <p>{address.addressLine2}</p>}
          <p>
            {address.city}, {address.state} — {address.postalCode}
          </p>
          <p className="text-[#8C7B70]">{address.country}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-[#F1E5D5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onEdit(address)}
            className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => onDelete(address.id)}
            className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#8C7B70] hover:text-[#991B1B] transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>

        {!address.isDefault && (
          <button
            onClick={() => onSetDefault(address.id)}
            className="text-[11px] font-mono text-[#6B4633] hover:text-[#35221A] hover:underline transition"
          >
            Set as default
          </button>
        )}
      </div>
    </div>
  );
}
