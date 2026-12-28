"use client";

import React, { useRef, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";

interface SlideToActionProps {
  label: string;
  disabled?: boolean;
  disabledReason?: string;
  loading?: boolean;
  onComplete: () => void;
}

export function SlideToAction({
  label,
  disabled = false,
  disabledReason,
  loading = false,
  onComplete,
}: SlideToActionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled || loading) return;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !trackRef.current || disabled || loading) return;
    const rect = trackRef.current.getBoundingClientRect();
    const maxTravel = rect.width - 52;
    const raw = e.clientX - rect.left - 26;
    const pct = Math.max(0, Math.min(1, raw / maxTravel));
    setProgress(pct);
    if (pct >= 0.92) {
      setDragging(false);
      setProgress(1);
      onComplete();
      setTimeout(() => setProgress(0), 700);
    }
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (progress < 0.92) setProgress(0);
  };

  return (
    <div className="space-y-1.5">
      <div
        ref={trackRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative h-14 w-full select-none overflow-hidden rounded-full p-1 transition-colors ${
          disabled
            ? "cursor-not-allowed bg-[#E3EBF0] text-[#0B5374]/40"
            : "bg-[#0B5374] text-white shadow-lg shadow-[#0B5374]/20"
        }`}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[#5CB2C7]/30 transition-all"
          style={{ width: `${Math.max(12, progress * 100)}%` }}
        />

        <div className="relative z-10 flex h-full items-center justify-center px-14 text-sm font-semibold tracking-wide">
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Processing...
            </span>
          ) : (
            label
          )}
        </div>

        <button
          type="button"
          disabled={disabled || loading}
          onPointerDown={handlePointerDown}
          onClick={() => {
            if (!disabled && !loading && progress === 0) {
              setProgress(1);
              onComplete();
              setTimeout(() => setProgress(0), 700);
            }
          }}
          aria-label={label}
          style={{
            transform: `translateX(${progress * 210}px)`,
          }}
          className={`absolute left-1 top-1 z-20 flex h-12 w-12 items-center justify-center rounded-full transition-transform ${
            disabled
              ? "bg-white/70 text-[#0B5374]/40"
              : "cursor-grab bg-[#EAB308] text-[#0B5374] shadow-md active:cursor-grabbing"
          }`}
        >
          {progress >= 0.92 ? <Check className="h-5 w-5 stroke-[2.5]" /> : <ArrowRight className="h-5 w-5 stroke-[2.5]" />}
        </button>
      </div>
      {disabled && disabledReason && (
        <p className="text-center text-xs font-medium text-[#0B5374]/60">{disabledReason}</p>
      )}
    </div>
  );
}
