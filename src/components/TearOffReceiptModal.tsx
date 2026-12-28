"use client";

import React, { useState } from "react";
import { CheckCircle2, Gift, Scissors, Sparkles, X } from "lucide-react";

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
}: TearOffReceiptModalProps) {
  const [torn, setTorn] = useState(false);

  if (!open) return null;

  const remaining = Math.max(0, goal - currentStamps);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B5374]/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm">
        <button
          onClick={() => {
            setTorn(false);
            onClose();
          }}
          className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
          aria-label="Close receipt"
        >
          <X className="h-5 w-5" />
        </button>

        {!torn ? (
          <div className="overflow-hidden rounded-t-2xl bg-white shadow-2xl">
            <div className="bg-[#0B5374] px-5 py-3 text-center text-xs font-semibold uppercase tracking-widest text-[#99DBE5]">
              Payment & Visit Approved
            </div>
            <div className="p-6 text-center">
              <p className="text-xs font-medium text-[#5CB2C7]">{shopName}</p>
              <h3 className="mt-1 font-mono text-4xl font-black tracking-tight text-[#0B5374]">
                #{receiptCode.replace("EZL-", "")}
              </h3>
              <p className="mt-1 text-xs text-[#0B5374]/60">Show this number at the counter</p>

              <div className="my-5 border-y border-dashed border-[#99DBE5] py-4 text-left text-sm">
                <div className="flex justify-between">
                  <span className="text-[#0B5374]/70">Customer</span>
                  <span className="font-semibold text-[#0B5374]">{memberName}</span>
                </div>
                <div className="mt-2 flex justify-between">
                  <span className="text-[#0B5374]/70">Bill Amount</span>
                  <span className="font-mono font-semibold text-[#0B5374]">₹{amount.toFixed(2)}</span>
                </div>
                <div className="mt-2 flex justify-between">
                  <span className="text-[#0B5374]/70">Stamps Earned</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAB308]/20 px-2.5 py-0.5 text-xs font-bold text-[#0B5374]">
                    +{stampsAdded} Stamp{stampsAdded > 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setTorn(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-4 py-3.5 text-sm font-bold text-[#0B5374] shadow-md transition hover:brightness-95 active:scale-[0.98]"
              >
                <Scissors className="h-4 w-4" />
                Tear Off to Collect Stamps
              </button>
            </div>
            <div className="receipt-serrated-bottom h-3 bg-[#E3EBF0]" />
          </div>
        ) : (
          <div className="animate-stamp-pop rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#99DBE5]/50 px-3 py-1 text-xs font-bold text-[#0B5374]">
                +{stampsAdded} Added!
              </span>
              <Sparkles className="h-5 w-5 text-[#EAB308]" />
            </div>

            <h3 className="mt-3 text-xl font-extrabold text-[#0B5374]">
              {remaining === 0
                ? "Reward Unlocked! Claim Free Item"
                : `${remaining} more stamp${remaining > 1 ? "s" : ""}, then it's on us!`}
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
                        ? "border-[#EAB308] bg-[#EAB308] text-[#0B5374] shadow-sm"
                        : "border-dashed border-[#5CB2C7] bg-white text-[#5CB2C7]"
                    }`}
                  >
                    {isLast ? <Gift className="h-4 w-4" /> : filled ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => {
                setTorn(false);
                onClose();
              }}
              className="mt-6 w-full rounded-xl bg-[#0B5374] py-3.5 text-sm font-bold text-white transition hover:bg-[#0B5374]/90"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
