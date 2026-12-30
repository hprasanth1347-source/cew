"use client";

import React, { useEffect, useState } from "react";
import { Plus, MapPin } from "lucide-react";
import AddressCard, { AddressData } from "@/components/dashboard/AddressCard";
import ConfirmationModal from "@/components/dashboard/ConfirmationModal";
import EmptyState from "@/components/dashboard/EmptyState";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import { useToast } from "@/context/ToastContext";

export default function CustomerAddressesPage() {
  const { success, error: toastError } = useToast();
  const [addresses, setAddresses] = useState<AddressData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal form states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressData | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form inputs
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    isDefault: false,
  });

  const fetchAddresses = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/addresses");
      if (!res.ok) throw new Error("Failed to load addresses");
      const json = await res.json();
      if (json.success) {
        setAddresses(json.data.addresses);
      } else {
        throw new Error(json.message || "Failed to load addresses");
      }
    } catch (err: unknown) {
      console.error("Addresses load error:", err);
      setError("Unable to load delivery addresses. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openAddModal = () => {
    setEditingAddress(null);
    setFormData({
      fullName: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      isDefault: addresses.length === 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (addr: AddressData) => {
    setEditingAddress(addr);
    setFormData({
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
    setModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const url = editingAddress
        ? `/api/me/addresses/${editingAddress.id}`
        : "/api/me/addresses";
      const method = editingAddress ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        success(editingAddress ? "Address updated successfully" : "New address added");
        setModalOpen(false);
        fetchAddresses();
      } else {
        toastError(data.message || "Failed to save address");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAddress = async () => {
    if (!deleteConfirmId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/me/addresses/${deleteConfirmId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Address removed successfully");
        setDeleteConfirmId(null);
        fetchAddresses();
      } else {
        toastError(data.message || "Failed to delete address");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const res = await fetch(`/api/me/addresses/${id}/default`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Default delivery address updated");
        fetchAddresses();
      } else {
        toastError(data.message || "Failed to set default address");
      }
    } catch {
      toastError("Network error. Please try again.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            DELIVERY PREFERENCES
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            SAVED ADDRESSES ({addresses.length})
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Manage residential and office shipping destinations for seamless, one-click checkout.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition shadow-sm active:scale-95 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <ListSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAddresses} />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="w-6 h-6 stroke-[1.5]" />}
          title="No saved addresses"
          description="Add your shipping destination so your bespoke garment orders can be dispatched without delay."
          actionText="Add New Address"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={openEditModal}
              onDelete={(id) => setDeleteConfirmId(id)}
              onSetDefault={handleSetDefault}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      <ConfirmationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={() => {
          const form = document.getElementById("address-form") as HTMLFormElement;
          if (form) form.requestSubmit();
        }}
        title={editingAddress ? "Edit Delivery Address" : "Add Delivery Address"}
        message=""
        confirmText={editingAddress ? "Save Changes" : "Save Address"}
        cancelText="Cancel"
        isLoading={isSubmitting}
      >
        <form id="address-form" onSubmit={handleSaveAddress} className="space-y-3.5 text-left pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Hari Prasath"
                className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Address Line 1 (Flat / House / Street) *
            </label>
            <input
              type="text"
              required
              value={formData.addressLine1}
              onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
              placeholder="e.g. 402 Skyline Suites, 14th Road"
              className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Address Line 2 (Landmark / Area)
            </label>
            <input
              type="text"
              value={formData.addressLine2}
              onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
              placeholder="e.g. Near Linking Road"
              className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                City *
              </label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Mumbai"
                className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                State *
              </label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="Maharashtra"
                className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                PIN Code *
              </label>
              <input
                type="text"
                required
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                placeholder="400050"
                className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="set-default"
              checked={formData.isDefault}
              onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
              className="accent-[#35221A] w-4 h-4 cursor-pointer"
            />
            <label htmlFor="set-default" className="text-xs font-mono text-[#4B2F23] cursor-pointer">
              Set as primary delivery address
            </label>
          </div>
        </form>
      </ConfirmationModal>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteAddress}
        title="Delete Address?"
        message="Are you sure you want to permanently remove this delivery address? Any active dispatches will continue using their booked destination."
        confirmText="Delete"
        cancelText="Keep"
        isDestructive={true}
        isLoading={isSubmitting}
      />
    </div>
  );
}
