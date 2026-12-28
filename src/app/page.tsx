"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Copy,
  Gamepad2,
  Gift,
  Heart,
  MessageSquareHeart,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Star,
  Store,
  Users,
  Wallet,
  Wifi,
} from "lucide-react";
import { SlideToAction } from "@/components/SlideToAction";
import { TearOffReceiptModal } from "@/components/TearOffReceiptModal";
import { ErrorState, OfflineBanner, SkeletonCards } from "@/components/StatesBanner";

interface ShopProfile {
  id: string;
  name: string;
  tagline: string;
  wifiSsid: string;
  wifiPass: string;
  rewardGoal: number;
  rewardTitle: string;
  instagram?: string | null;
}

interface LoyaltyMember {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  stamps: number;
  totalVisits: number;
  totalSpent: number;
  tier: string;
  rewardsEarned: number;
}

interface StampLedgerItem {
  id: string;
  delta: number;
  amount: number;
  note: string;
  receiptCode: string;
  createdAt: string;
  member: { name: string; phone: string };
}

interface FeedbackItem {
  id: string;
  rating: number;
  comment: string;
  routedTo: string;
  createdAt: string;
}

type TabKey = "pass" | "hub" | "staff" | "owner";

export default function EaziLoyaltyPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("pass");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [members, setMembers] = useState<LoyaltyMember[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [ledger, setLedger] = useState<StampLedgerItem[]>([]);

  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  // Tear-off receipt modal state
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState({
    code: "EZL-0482",
    stampsAdded: 1,
    amount: 340,
    currentStamps: 0,
  });

  // Wi-Fi & Feedback states
  const [wifiConnected, setWifiConnected] = useState(false);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);

  // Mini-game (Spin-to-Win while waiting)
  const [spinResult, setSpinResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  // Staff / New Member form
  const [searchQuery, setSearchQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [billAmount, setBillAmount] = useState("350");
  const [stamping, setStamping] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/loyalty", { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load loyalty data");
      const data = await res.json();
      setShop(data.shop);
      setMembers(data.members || []);
      setFeedback(data.feedback || []);
      setLedger(data.recentLedger || []);
      if (data.members?.length && !selectedMemberId) {
        setSelectedMemberId(data.members[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, [selectedMemberId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || members[0] || null,
    [members, selectedMemberId]
  );

  useEffect(() => {
    if (!activeMember) return;
    QRCode.toDataURL(`eaziloyalty://member/${activeMember.phone}`, {
      width: 220,
      margin: 1,
      color: { dark: "#0B5374", light: "#FFFFFF" },
    }).then(setQrDataUrl);
  }, [activeMember]);

  const handleAwardStamp = async (member: LoyaltyMember, count = 1, amount = 340) => {
    if (stamping) return;
    setStamping(true);
    const code = `EZL-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const res = await fetch("/api/loyalty/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: member.id,
          action: "AWARD",
          stampsCount: count,
          amount,
          receiptCode: code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to award stamp");
      setReceiptData({
        code,
        stampsAdded: count,
        amount,
        currentStamps: data.member.stamps,
      });
      setReceiptOpen(true);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Stamp failed");
    } finally {
      setStamping(false);
    }
  };

  const handleRedeem = async (member: LoyaltyMember) => {
    if (stamping) return;
    setStamping(true);
    const code = `RDM-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const res = await fetch("/api/loyalty/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: member.id,
          action: "REDEEM",
          receiptCode: code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cannot redeem yet");
      showToast(`Reward redeemed for ${member.name}!`);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Redemption failed");
    } finally {
      setStamping(false);
    }
  };

  const handleRegisterMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/loyalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, phone: newPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      setNewName("");
      setNewPhone("");
      setSelectedMemberId(data.member.id);
      showToast(data.alreadyExists ? `Loaded ${data.member.name}` : `Welcome ${data.member.name}! +1 Bonus Stamp`);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registration failed");
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbComment.trim()) return;
    setFbSubmitting(true);
    try {
      const res = await fetch("/api/loyalty/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: fbRating, comment: fbComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setFbComment("");
      showToast(
        data.routedTo === "GOOGLE_REVIEW"
          ? "Thanks for the 5★ love! Redirecting to Google Review..."
          : "Thank you! Sent privately to the shop owner."
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error sending feedback");
    } finally {
      setFbSubmitting(false);
    }
  };

  const filteredMembers = useMemo(
    () =>
      members.filter(
        (m) =>
          m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.phone.includes(searchQuery)
      ),
    [members, searchQuery]
  );

  const goal = shop?.rewardGoal ?? 8;

  return (
    <div className="min-h-screen bg-[#E3EBF0] pb-28">
      {/* Top Ecosystem Header */}
      <header className="sticky top-0 z-30 border-b border-[#99DBE5]/60 bg-[#0B5374] text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAB308] font-black text-[#0B5374]">
              EL
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight">
                EaziLoyalty
              </h1>
              <p className="text-[11px] font-medium text-[#99DBE5]">
                {shop?.name || "EaziBusiness Ecosystem"} • Preview Mode
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-white/10 p-1 text-xs font-semibold">
            {(["pass", "hub", "staff", "owner"] as TabKey[]).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`rounded-full px-3 py-1 capitalize transition ${
                  activeTab === t
                    ? "bg-[#EAB308] text-[#0B5374]"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {t === "hub" ? "QR Hub" : t}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-[#0B5374] px-5 py-2.5 text-xs font-bold text-white shadow-xl ring-2 ring-[#EAB308]">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-5">
        <OfflineBanner onRetry={loadData} />

        {loading ? (
          <SkeletonCards />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <>
            {/* ==================== TAB 1: CUSTOMER PASS ==================== */}
            {activeTab === "pass" && (
              <div className="mx-auto max-w-md space-y-5">
                {!activeMember ? (
                  <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
                    <Wallet className="mx-auto h-10 w-10 text-[#5CB2C7]" />
                    <h2 className="mt-3 text-lg font-bold text-[#0B5374]">No Loyalty Pass Yet</h2>
                    <p className="mt-1 text-sm text-[#0B5374]/70">
                      Switch to Staff tab to enroll your first customer.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Member Switcher for Preview */}
                    <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 shadow-sm">
                      <span className="text-xs font-semibold text-[#0B5374]/70">Previewing Pass:</span>
                      <select
                        value={activeMember.id}
                        onChange={(e) => setSelectedMemberId(e.target.value)}
                        className="rounded-lg bg-[#E3EBF0] px-2.5 py-1 text-xs font-bold text-[#0B5374] outline-none"
                      >
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.stamps}/{goal} stamps)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Digital Stamp Card */}
                    <div className="overflow-hidden rounded-3xl bg-[#0B5374] text-white shadow-xl">
                      <div className="flex items-center justify-between bg-[#5CB2C7]/20 px-6 py-4">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#99DBE5] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B5374]">
                            <Award className="h-3 w-3" /> {activeMember.tier} Member
                          </span>
                          <h2 className="mt-1.5 text-xl font-extrabold">{activeMember.name}</h2>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-2xl font-black text-[#EAB308]">
                            {activeMember.stamps}/{goal}
                          </p>
                          <p className="text-[11px] text-[#99DBE5]">Stamps Collected</p>
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="grid grid-cols-4 gap-3 rounded-2xl bg-white/10 p-4">
                          {Array.from({ length: goal }).map((_, idx) => {
                            const filled = idx < activeMember.stamps;
                            const isReward = idx === goal - 1;
                            return (
                              <div
                                key={idx}
                                className={`flex aspect-square items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                                  filled
                                    ? "border-[#EAB308] bg-[#EAB308] text-[#0B5374] shadow-md"
                                    : "border-dashed border-[#99DBE5]/50 text-[#99DBE5]"
                                }`}
                              >
                                {isReward ? (
                                  <Gift className="h-4 w-4" />
                                ) : filled ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  idx + 1
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <p className="mt-4 text-center text-xs font-medium text-[#99DBE5]">
                          Reward: <span className="font-bold text-white">{shop?.rewardTitle}</span>
                        </p>

                        {/* QR Code for Counter Scan */}
                        {qrDataUrl && (
                          <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white p-3.5 text-[#0B5374]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={qrDataUrl} alt="Member QR" className="h-20 w-20 rounded-xl" />
                            <div className="flex-1">
                              <p className="text-xs font-bold uppercase tracking-wider text-[#5CB2C7]">
                                Show at Counter
                              </p>
                              <p className="font-mono text-sm font-extrabold">{activeMember.phone}</p>
                              <p className="mt-1 text-[11px] text-[#0B5374]/70">
                                Total Visits: {activeMember.totalVisits} • Rewards: {activeMember.rewardsEarned}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Slide to Pay & Collect Receipt (Tetes Coffee style) */}
                    <div className="rounded-3xl bg-white p-5 shadow-sm">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#5CB2C7]">
                            Quick Demo Checkout
                          </p>
                          <p className="text-sm font-bold text-[#0B5374]">
                            Iced Latte + Sea Salt Cookie
                          </p>
                        </div>
                        <span className="font-mono text-lg font-black text-[#0B5374]">₹340</span>
                      </div>

                      <SlideToAction
                        label="Slide to Pay & Collect Stamp"
                        loading={stamping}
                        onComplete={() => handleAwardStamp(activeMember, 1, 340)}
                      />

                      {activeMember.stamps >= goal && (
                        <button
                          onClick={() => handleRedeem(activeMember)}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#99DBE5] py-3 text-sm font-extrabold text-[#0B5374] transition hover:brightness-95"
                        >
                          <Gift className="h-4 w-4" /> Claim Free Reward Now!
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ==================== TAB 2: SHOP QR HUB (CANDOUR STYLE) ==================== */}
            {activeTab === "hub" && (
              <div className="mx-auto max-w-md space-y-4">
                <div className="rounded-3xl bg-[#0B5374] p-6 text-white shadow-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAB308] text-[#0B5374]">
                      <Store className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold">{shop?.name}</h2>
                      <p className="text-xs text-[#99DBE5]">{shop?.tagline}</p>
                    </div>
                  </div>
                </div>

                {/* 1-Tap Wi-Fi Card */}
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#99DBE5]/50 text-[#0B5374]">
                        <Wifi className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#0B5374]">
                          {wifiConnected ? "Connected to Shop Wi-Fi" : "Join Free Shop Wi-Fi"}
                        </h3>
                        <p className="font-mono text-xs text-[#5CB2C7]">
                          {shop?.wifiSsid} • Pass: {shop?.wifiPass}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(shop?.wifiPass || "");
                        setWifiConnected(true);
                        showToast("Wi-Fi password copied & connected!");
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        wifiConnected
                          ? "bg-[#99DBE5] text-[#0B5374]"
                          : "bg-[#EAB308] text-[#0B5374]"
                      }`}
                    >
                      {wifiConnected ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {wifiConnected ? "Connected" : "Connect"}
                    </button>
                  </div>
                </div>

                {/* Spin-to-Win Mini Game while waiting */}
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB308]/20 text-[#0B5374]">
                        <Gamepad2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#0B5374]">Wait-Time Spin & Win</h3>
                        <p className="text-xs text-[#0B5374]/65">Play while your order is prepared</p>
                      </div>
                    </div>
                    <button
                      disabled={spinning}
                      onClick={() => {
                        setSpinning(true);
                        const prizes = ["+1 Bonus Stamp", "10% Off Next Visit", "Free Cookie Bite", "Try Again Tomorrow"];
                        setTimeout(() => {
                          setSpinResult(prizes[Math.floor(Math.random() * prizes.length)]);
                          setSpinning(false);
                        }, 800);
                      }}
                      className="rounded-xl bg-[#0B5374] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {spinning ? "Spinning..." : "Spin Wheel"}
                    </button>
                  </div>
                  {spinResult && (
                    <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#99DBE5]/40 px-4 py-2.5 text-xs font-bold text-[#0B5374]">
                      <Sparkles className="h-4 w-4 text-[#EAB308]" /> Result: {spinResult}
                    </div>
                  )}
                </div>

                {/* Honest Feedback Box (Smart Sentiment Routing) */}
                <form onSubmit={handleSubmitFeedback} className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <MessageSquareHeart className="h-5 w-5 text-[#5CB2C7]" />
                    <h3 className="text-sm font-bold text-[#0B5374]">Honest Feedback</h3>
                  </div>
                  <p className="mt-1 text-xs text-[#0B5374]/65">
                    4–5★ routes to Google Reviews; 1–3★ goes privately to the Owner.
                  </p>

                  <div className="mt-3 flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFbRating(star)}
                        className="rounded-xl bg-[#E3EBF0] p-2 transition hover:scale-105"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= fbRating ? "fill-[#EAB308] text-[#EAB308]" : "text-[#0B5374]/30"
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Tell us what you loved or what we can improve..."
                    rows={3}
                    className="mt-3 w-full rounded-2xl border border-[#99DBE5] bg-[#E3EBF0]/40 p-3 text-sm text-[#0B5374] outline-none focus:border-[#0B5374]"
                  />

                  <button
                    type="submit"
                    disabled={fbSubmitting || fbComment.trim().length < 3}
                    className="mt-3 w-full rounded-xl bg-[#EAB308] py-3 text-sm font-bold text-[#0B5374] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {fbSubmitting ? "Sending..." : "Send Feedback"}
                  </button>
                </form>
              </div>
            )}

            {/* ==================== TAB 3: STAFF COUNTER ==================== */}
            {activeTab === "staff" && (
              <div className="grid gap-5 md:grid-cols-2">
                {/* Quick Enroll */}
                <form onSubmit={handleRegisterMember} className="rounded-3xl bg-white p-6 shadow-sm">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B5374]">
                    <Plus className="h-5 w-5 text-[#5CB2C7]" /> Enroll New Customer
                  </h2>
                  <p className="mt-1 text-xs text-[#0B5374]/65">
                    New customers automatically get +1 welcome stamp.
                  </p>
                  <div className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Customer Full Name"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B5374]"
                    />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="10-digit Mobile Number"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))}
                      className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#0B5374]"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B5374] py-3 text-sm font-bold text-white hover:bg-[#0B5374]/90"
                    >
                      Register & Issue Pass
                    </button>
                  </div>
                </form>

                {/* Quick Stamp Counter */}
                <div className="rounded-3xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-[#0B5374]">Counter Stamp Issue</h2>
                    <input
                      type="number"
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                      className="w-24 rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/50 px-3 py-1.5 text-right font-mono text-sm font-bold text-[#0B5374]"
                      placeholder="₹ Bill"
                    />
                  </div>
                  <div className="relative mt-3">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-[#5CB2C7]" />
                    <input
                      type="text"
                      placeholder="Search by name or phone..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 py-2.5 pl-9 pr-3 text-sm outline-none"
                    />
                  </div>

                  <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                    {filteredMembers.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-2xl border border-[#E3EBF0] bg-[#E3EBF0]/30 p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#0B5374]">{m.name}</p>
                          <p className="font-mono text-xs text-[#0B5374]/65">
                            {m.phone} • {m.stamps}/{goal} stamps
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            disabled={stamping}
                            onClick={() => handleAwardStamp(m, 1, Number(billAmount) || 0)}
                            className="rounded-xl bg-[#EAB308] px-3 py-1.5 text-xs font-extrabold text-[#0B5374]"
                          >
                            +1 Stamp
                          </button>
                          {m.stamps >= goal && (
                            <button
                              disabled={stamping}
                              onClick={() => handleRedeem(m)}
                              className="rounded-xl bg-[#5CB2C7] px-3 py-1.5 text-xs font-extrabold text-white"
                            >
                              Redeem
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 4: OWNER CRM ==================== */}
            {activeTab === "owner" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Users className="h-5 w-5 text-[#5CB2C7]" />
                    <p className="mt-2 font-mono text-2xl font-black text-[#0B5374]">{members.length}</p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">Loyalty Members</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Award className="h-5 w-5 text-[#EAB308]" />
                    <p className="mt-2 font-mono text-2xl font-black text-[#0B5374]">
                      {members.filter((m) => m.tier === "GOLD").length}
                    </p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">Gold Tier VIPs</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Heart className="h-5 w-5 text-[#5CB2C7]" />
                    <p className="mt-2 font-mono text-2xl font-black text-[#0B5374]">
                      {members.reduce((acc, m) => acc + m.totalVisits, 0)}
                    </p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">Repeat Visits</p>
                  </div>
                  <div className="rounded-3xl bg-[#0B5374] p-5 text-white shadow-sm">
                    <Gift className="h-5 w-5 text-[#EAB308]" />
                    <p className="mt-2 font-mono text-2xl font-black">
                      ₹{members.reduce((acc, m) => acc + m.totalSpent, 0).toLocaleString()}
                    </p>
                    <p className="text-xs font-semibold text-[#99DBE5]">Tracked Revenue</p>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  {/* Recent Stamp Ledger */}
                  <div className="rounded-3xl bg-white p-6 shadow-sm">
                    <h3 className="text-base font-extrabold text-[#0B5374]">Recent Stamp Ledger</h3>
                    <div className="mt-4 space-y-2.5">
                      {ledger.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-2xl bg-[#E3EBF0]/45 px-4 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#0B5374]">{item.member.name}</p>
                            <p className="text-[#0B5374]/65">{item.note}</p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 font-mono font-bold ${
                              item.delta > 0
                                ? "bg-[#99DBE5] text-[#0B5374]"
                                : "bg-[#EAB308] text-[#0B5374]"
                            }`}
                          >
                            {item.delta > 0 ? `+${item.delta}` : item.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Feedback Inbox */}
                  <div className="rounded-3xl bg-white p-6 shadow-sm">
                    <h3 className="text-base font-extrabold text-[#0B5374]">Feedback & Review Router</h3>
                    <div className="mt-4 space-y-2.5">
                      {feedback.map((f) => (
                        <div key={f.id} className="rounded-2xl bg-[#E3EBF0]/45 p-3.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#EAB308]">
                              {"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}
                            </span>
                            <span className="rounded-full bg-[#99DBE5]/60 px-2 py-0.5 text-[10px] font-bold text-[#0B5374]">
                              {f.routedTo}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[#0B5374]">{f.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating Pill Bottom Navigation (Inspired by Study Videos) */}
      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0B5374] p-1.5 text-white shadow-2xl ring-1 ring-[#99DBE5]/40">
        {[
          { key: "pass" as TabKey, label: "Pass", icon: Wallet },
          { key: "hub" as TabKey, label: "QR Hub", icon: QrCode },
          { key: "staff" as TabKey, label: "Staff", icon: Users },
          { key: "owner" as TabKey, label: "Owner", icon: BarChart3 },
        ].map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[#EAB308] text-[#0B5374]"
                  : "text-[#99DBE5] hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tear-Off Receipt Modal */}
      <TearOffReceiptModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        shopName={shop?.name || "Corner Club"}
        memberName={activeMember?.name || "Guest"}
        receiptCode={receiptData.code}
        stampsAdded={receiptData.stampsAdded}
        currentStamps={receiptData.currentStamps}
        goal={goal}
        amount={receiptData.amount}
      />
    </div>
  );
}
