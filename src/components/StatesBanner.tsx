"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";

export function OfflineBanner({ onRetry }: { onRetry?: () => void }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="mb-4 flex items-center justify-between rounded-2xl border border-[#EAB308] bg-[#EAB308]/15 px-4 py-3 text-xs font-semibold text-[#0B5374]">
      <div className="flex items-center gap-2">
        <WifiOff className="h-4 w-4 text-[#0B5374]" />
        <span>You&apos;re offline. Showing cached loyalty data.</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-lg bg-[#0B5374] px-2.5 py-1 text-white"
        >
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      )}
    </div>
  );
}

export function SkeletonCards() {
  return (
    <div className="space-y-4">
      <div className="h-44 animate-pulse rounded-3xl bg-white/80 p-6">
        <div className="h-4 w-32 rounded bg-[#E3EBF0]" />
        <div className="mt-4 h-8 w-52 rounded bg-[#E3EBF0]" />
        <div className="mt-6 grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 rounded-full bg-[#E3EBF0]" />
          ))}
        </div>
      </div>
      <div className="h-24 animate-pulse rounded-2xl bg-white/80" />
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
      <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
      <h3 className="mt-2 text-base font-bold text-[#0B5374]">Something went wrong</h3>
      <p className="mt-1 text-sm text-[#0B5374]/70">{message}</p>
      <button
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B5374] px-4 py-2 text-sm font-semibold text-white"
      >
        <RefreshCw className="h-4 w-4" /> Try Again
      </button>
    </div>
  );
}
