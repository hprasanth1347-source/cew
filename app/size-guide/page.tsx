import React from "react";
import SizeGuideModal from "@/components/SizeGuideModal";

export default function StandaloneSizeGuidePage() {
  const chart = [
    { size: "XS", chest: "38 in (96 cm)", length: "27 in (68 cm)", shoulder: "19.5 in", sleeve: "8.5 in" },
    { size: "S", chest: "40 in (101 cm)", length: "28 in (71 cm)", shoulder: "20.5 in", sleeve: "9.0 in" },
    { size: "M", chest: "42 in (106 cm)", length: "29 in (74 cm)", shoulder: "21.5 in", sleeve: "9.5 in" },
    { size: "L", chest: "44 in (112 cm)", length: "30 in (76 cm)", shoulder: "22.5 in", sleeve: "10.0 in" },
    { size: "XL", chest: "46 in (117 cm)", length: "31 in (79 cm)", shoulder: "23.5 in", sleeve: "10.5 in" },
    { size: "XXL", chest: "48 in (122 cm)", length: "32 in (81 cm)", shoulder: "24.5 in", sleeve: "11.0 in" },
  ];

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 border-b border-[#E7D6C1] mb-8 text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            FIT & MEASUREMENTS
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1 mb-2">
            OFFICIAL SIZE GUIDE
          </h1>
          <p className="text-xs sm:text-sm text-[#4B2F23]">
            SIDZIL silhouettes are engineered with relaxed streetwear cuts and generous chest widths.
          </p>
        </div>

        <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm">
          <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
            TSHIRTS & HOODIES PROPORTIONS
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-[#6B4633] text-[#35221A] font-bold">
                  <th className="py-3 px-3">Size</th>
                  <th className="py-3 px-3">Chest Width</th>
                  <th className="py-3 px-3">Length</th>
                  <th className="py-3 px-3">Shoulder</th>
                  <th className="py-3 px-3">Sleeve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D6C1]">
                {chart.map((row) => (
                  <tr key={row.size} className="hover:bg-[#FFF9F1]">
                    <td className="py-3 px-3 font-bold text-[#4B2F23]">{row.size}</td>
                    <td className="py-3 px-3">{row.chest}</td>
                    <td className="py-3 px-3">{row.length}</td>
                    <td className="py-3 px-3">{row.shoulder}</td>
                    <td className="py-3 px-3">{row.sleeve}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E7D6C1] text-xs text-[#6B4633] space-y-2">
            <p><strong>How to Measure:</strong></p>
            <p>• <strong>Chest:</strong> Measure around the fullest part of your chest, keeping tape horizontal.</p>
            <p>• <strong>Length:</strong> Measure from the highest point of the shoulder down to the hem.</p>
            <p>• <strong>Drape Preference:</strong> For a fitted streetwear silhouette, choose your regular size. For the oversized editorial hang seen in our lookbook, choose one size up.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
