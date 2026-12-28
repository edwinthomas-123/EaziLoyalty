"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Droplet, Gift, Scissors, Sparkles, X } from "lucide-react";

interface TearOffReceiptModalProps {
  open: boolean;
  onClose: () => void;
  shopName: string;
  memberName: string;
  receiptCode: string;
  stampsAdded: number;
  currentStamps: number;
  goal: number;
  amount: number;
  items?: { name: string; note?: string; price: number }[];
}

export function TearOffReceiptModal({
  open,
  onClose,
  shopName,
  memberName,
  receiptCode,
  stampsAdded,
  currentStamps,
  goal,
  amount,
  items = [
    { name: "1 Iced palm latte", note: "Large, less sweet", price: 180 },
    { name: "1 Flat white", note: "Oat milk", price: 120 },
    { name: "1 Sea salt cookie", note: "Warmed up", price: 40 },
  ],
}: TearOffReceiptModalProps) {
  const [phase, setPhase] = useState<"printing" | "ready" | "torn">("printing");
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    if (!open) return;
    setPhase("printing");
    setDragY(0);
    const t = setTimeout(() => setPhase("ready"), 950);
    return () => clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const remaining = Math.max(0, goal - currentStamps);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061A25]/95 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-sm">
        <button
          onClick={onClose}
          className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          aria-label="Close receipt"
        >
          <X className="h-5 w-5" />
        </button>

        {phase !== "torn" ? (
          <div className="flex flex-col items-center">
            <p className="mb-3 text-sm font-semibold tracking-wide text-[#99DBE5]">
              {phase === "printing" ? "Payment approved • Printing receipt..." : "Payment approved"}
            </p>

            {/* Printer Slot */}
            <div className="relative z-10 h-3 w-full rounded-full bg-[#0B5374] shadow-inner ring-1 ring-[#5CB2C7]/40" />

            {/* Thermal Receipt Paper */}
            <div
              style={{
                transform: `translateY(${dragY}px) rotate(${dragY * 0.04}deg)`,
                transition: dragY === 0 ? "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
              }}
              className={`-mt-1.5 w-[94%] origin-top overflow-hidden bg-white text-[#0B5374] shadow-2xl ${
                phase === "printing" ? "animate-[slideDown_0.9s_ease-out_forwards]" : ""
              }`}
            >
              <div className="px-6 pb-5 pt-6 text-center">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#0B5374]/60">
                  <span>{shopName}</span>
                  <span className="font-mono">{new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>

                <h3 className="mt-2 font-mono text-5xl font-black tracking-tight text-[#0B5374]">
                  {receiptCode.replace("EZL-", "").padStart(4, "0")}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#0B5374]/60">Say this number at the bar</p>

                <div className="my-4 space-y-2 border-y border-dashed border-[#99DBE5] py-3 text-left text-xs">
                  {items.map((item, i) => (
                    <div key={i} className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-[#0B5374]">{item.name}</p>
                        {item.note && <p className="text-[10px] text-[#0B5374]/55">{item.note}</p>}
                      </div>
                      <span className="font-mono font-semibold">₹{item.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-baseline justify-between text-left">
                  <div>
                    <p className="text-sm font-black text-[#0B5374]">Total</p>
                    <p className="text-[10px] text-[#0B5374]/55">{memberName} • Approved</p>
                  </div>
                  <p className="font-mono text-xl font-black text-[#0B5374]">₹{amount.toFixed(2)}</p>
                </div>

                {/* Stamps Preview Row */}
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#E3EBF0]/60 px-3.5 py-2.5">
                  <div className="text-left">
                    <p className="text-sm font-black text-[#0B5374]">
                      {stampsAdded} stamp{stampsAdded > 1 ? "s" : ""}
                    </p>
                    <p className="text-[10px] font-medium text-[#5CB2C7]">Tear to collect</p>
                  </div>
                  <div className="flex gap-1.5">
                    {Array.from({ length: stampsAdded }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#EAB308] bg-[#EAB308]/20 text-[#0B5374]"
                      >
                        <Droplet className="h-4 w-4 fill-[#EAB308] text-[#0B5374]" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Crisp SVG Barcode */}
                <div className="mt-4 flex h-11 w-full items-stretch justify-between gap-[2px] px-2">
                  {[3, 1, 2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 2, 1, 2, 1, 3, 1, 2, 3, 1, 2, 1, 3].map((w, idx) => (
                    <div
                      key={idx}
                      className="bg-[#0B5374]"
                      style={{ flexGrow: w, opacity: idx % 2 === 0 ? 1 : 0.12 }}
                    />
                  ))}
                </div>
              </div>
              <div className="receipt-serrated-bottom h-3 bg-[#061A25]" />
            </div>

            <button
              disabled={phase === "printing"}
              onClick={() => {
                setDragY(28);
                setTimeout(() => setPhase("torn"), 220);
              }}
              className="mt-5 flex w-[94%] items-center justify-center gap-2 rounded-full bg-[#EAB308] py-3.5 text-sm font-extrabold text-[#0B5374] shadow-lg transition hover:brightness-95 active:scale-[0.98] disabled:opacity-50"
            >
              <Scissors className="h-4 w-4" />
              {phase === "printing" ? "Printing receipt..." : "Tear Off to Collect Stamps"}
            </button>
          </div>
        ) : (
          <div className="animate-stamp-pop overflow-hidden rounded-3xl bg-white p-6 text-[#0B5374] shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#5CB2C7]">
                Stamp Card • Ready at {new Date(Date.now() + 8 * 60_000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAB308] px-2.5 py-0.5 text-xs font-black text-[#0B5374]">
                +{stampsAdded} <Sparkles className="h-3 w-3" />
              </span>
            </div>

            <h3 className="mt-3 text-2xl font-black leading-tight text-[#0B5374]">
              {remaining === 0
                ? "Free reward unlocked! Show this card."
                : `${remaining} more stamp${remaining > 1 ? "s" : ""}, then it's on us`}
            </h3>

            <div className="mt-5 grid grid-cols-4 gap-3 rounded-2xl bg-[#E3EBF0]/60 p-4">
              {Array.from({ length: goal }).map((_, idx) => {
                const filled = idx < currentStamps;
                const isLast = idx === goal - 1;
                return (
                  <div
                    key={idx}
                    className={`flex aspect-square items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                      filled
                        ? "animate-stamp-pop border-[#EAB308] bg-[#EAB308] text-[#0B5374] shadow-md"
                        : "border-dashed border-[#5CB2C7] bg-white text-[#5CB2C7]"
                    }`}
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    {isLast ? <Gift className="h-4 w-4" /> : filled ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                );
              })}
            </div>

            <button
              onClick={onClose}
              className="mt-6 w-full rounded-full bg-[#0B5374] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#0B5374]/90"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
