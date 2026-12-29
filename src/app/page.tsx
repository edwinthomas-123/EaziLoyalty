"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Activity,
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Gamepad2,
  Gift,
  Heart,
  MessageSquareHeart,
  Plus,
  QrCode,
  Search,
  Star,
  Store,
  Users,
  UtensilsCrossed,
  Wallet,
  Wifi,
} from "lucide-react";
import { SlideToAction } from "@/components/SlideToAction";
import { TearOffReceiptModal } from "@/components/TearOffReceiptModal";
import { PlayableSudokuModal } from "@/components/PlayableSudoku";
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

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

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

  // Tetes Coffee Tear-Off Receipt Modal
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState({
    code: "EZL-0482",
    stampsAdded: 2,
    amount: 340,
    currentStamps: 0,
  });

  // Candour Corner Club exact Wi-Fi / Wallet / Sudoku / Feedback states
  const [showWifiForm, setShowWifiForm] = useState(false);
  const [wifiConnected, setWifiConnected] = useState(false);
  const [wifiName, setWifiName] = useState("");
  const [wifiEmail, setWifiEmail] = useState("");
  const [birthMonth, setBirthMonth] = useState("July");
  const [birthDay, setBirthDay] = useState("6");
  const [offersOptIn, setOffersOptIn] = useState(true);
  const [walletAdded, setWalletAdded] = useState(false);
  const [sudokuOpen, setSudokuOpen] = useState(false);

  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);

  // Staff / New Member form
  const [searchQuery, setSearchQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [billAmount, setBillAmount] = useState("340");
  const [stamping, setStamping] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{ status: string; dbLatencyMs: number } | null>(null);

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
    fetch("/api/health").then((r) => r.json()).then(setHealthStatus).catch(() => null);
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

  const handleAwardStamp = async (member: LoyaltyMember, count = 2, amount = 340) => {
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
      setReceiptData({ code, stampsAdded: count, amount, currentStamps: data.member.stamps });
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
        body: JSON.stringify({ memberId: member.id, action: "REDEEM", receiptCode: code }),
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

  const handleJoinWifi = (e: React.FormEvent) => {
    e.preventDefault();
    navigator.clipboard?.writeText(shop?.wifiPass || "");
    setWifiConnected(true);
    setShowWifiForm(false);
    showToast(`Connected to ${shop?.wifiSsid}! Birthday reward saved (${birthMonth} ${birthDay}).`);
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
          ? "5★ love! Routed to Google Review link."
          : "Sent privately to the shop owner inbox."
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error sending feedback");
    } finally {
      setFbSubmitting(false);
    }
  };

  const filteredMembers = useMemo(
    () => members.filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.phone.includes(searchQuery)),
    [members, searchQuery]
  );

  const goal = shop?.rewardGoal ?? 8;

  return (
    <div className="min-h-screen bg-[#E3EBF0] pb-28">
      <header className="sticky top-0 z-30 border-b border-[#99DBE5]/60 bg-[#0B5374] text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAB308] font-black text-[#0B5374]">EL</div>
            <div>
              <h1 className="text-base font-extrabold leading-tight">EaziLoyalty</h1>
              <p className="text-[11px] text-[#99DBE5]">
                {shop?.name || "Corner Club"} • Candour + Tetes Coffee Experience
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-white/10 p-1 text-xs font-semibold">
            {(["pass", "hub", "staff", "owner"] as TabKey[]).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`rounded-full px-3 py-1 capitalize transition ${
                  activeTab === t ? "bg-[#EAB308] text-[#0B5374]" : "text-white/80 hover:text-white"
                }`}
              >
                {t === "hub" ? "QR Hub" : t}
              </button>
            ))}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-[#0B5374] px-5 py-2.5 text-xs font-bold text-white shadow-xl ring-2 ring-[#EAB308]">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pb-12 pt-16 sm:pt-14">
        <OfflineBanner onRetry={loadData} />

        {loading ? (
          <SkeletonCards />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <>
            {/* ==================== TAB 1: TETES COFFEE CHECKOUT & STAMP PASS ==================== */}
            {activeTab === "pass" && activeMember && (
              <div className="mx-auto max-w-md space-y-5">
                {/* Preview Member Switcher */}
                <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 shadow-sm">
                  <span className="text-xs font-semibold text-[#0B5374]/70">Preview Member:</span>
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

                {/* Exact Tetes Coffee Checkout Card */}
                <div className="overflow-hidden rounded-[2rem] bg-white p-5 shadow-xl">
                  <div className="relative flex h-48 flex-col justify-between overflow-hidden rounded-3xl p-4 text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/tetes-coffee.jpg" alt="Iced Palm Latte, Flat White and Sea Salt Cookie" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B5374]/85 via-[#0B5374]/20 to-black/15" />
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="rounded-full bg-[#0B5374]/70 px-3 py-1 text-xs font-bold backdrop-blur">{shop?.name}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-[#0B5374] shadow">
                        <Clock className="h-3.5 w-3.5 text-[#EAB308]" /> Ready in 8 min
                      </span>
                    </div>
                    <div className="relative z-10">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-[#99DBE5]">Today&apos;s Barista Order</p>
                      <h2 className="mt-0.5 text-xl font-black drop-shadow">Iced Palm Latte &amp; Cookie</h2>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <div>
                        <p className="font-bold text-[#0B5374]">Iced palm latte</p>
                        <p className="text-xs text-[#0B5374]/55">Large, less sweet</p>
                      </div>
                      <span className="font-mono font-bold">₹180.00</span>
                    </div>
                    <div className="flex justify-between">
                      <div>
                        <p className="font-bold text-[#0B5374]">Flat white</p>
                        <p className="text-xs text-[#0B5374]/55">Oat milk</p>
                      </div>
                      <span className="font-mono font-bold">₹120.00</span>
                    </div>
                    <div className="flex justify-between">
                      <div>
                        <p className="font-bold text-[#0B5374]">Sea salt cookie</p>
                        <p className="text-xs text-[#0B5374]/55">Warmed up</p>
                      </div>
                      <span className="font-mono font-bold">₹40.00</span>
                    </div>
                  </div>

                  <div className="my-4 flex items-baseline justify-between border-t border-[#E3EBF0] pt-4">
                    <div>
                      <p className="text-sm font-black text-[#0B5374]">Total</p>
                      <p className="text-xs text-[#0B5374]/55">Card ending 5634</p>
                    </div>
                    <p className="font-mono text-2xl font-black text-[#0B5374]">₹340.00</p>
                  </div>

                  <SlideToAction
                    label="Slide to pay"
                    loading={stamping}
                    onComplete={() => handleAwardStamp(activeMember, 2, 340)}
                  />
                </div>

                {/* Digital Wallet Stamp Pass */}
                <div className="overflow-hidden rounded-3xl bg-[#0B5374] p-6 text-white shadow-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#99DBE5] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0B5374]">
                        <Award className="h-3 w-3" /> {activeMember.tier} Pass
                      </span>
                      <h3 className="mt-1.5 text-xl font-black">{activeMember.name}</h3>
                    </div>
                    <p className="font-mono text-2xl font-black text-[#EAB308]">
                      {activeMember.stamps}/{goal}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2.5 rounded-2xl bg-white/10 p-3.5">
                    {Array.from({ length: goal }).map((_, idx) => {
                      const filled = idx < activeMember.stamps;
                      return (
                        <div
                          key={idx}
                          className={`flex aspect-square items-center justify-center rounded-full border-2 text-xs font-bold ${
                            filled ? "border-[#EAB308] bg-[#EAB308] text-[#0B5374]" : "border-dashed border-[#99DBE5]/50 text-[#99DBE5]"
                          }`}
                        >
                          {idx === goal - 1 ? <Gift className="h-4 w-4" /> : filled ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  {qrDataUrl && (
                    <div className="mt-4 flex items-center gap-3.5 rounded-2xl bg-white p-3 text-[#0B5374]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrDataUrl} alt="Member QR" className="h-16 w-16 rounded-lg" />
                      <div className="flex-1 text-xs">
                        <p className="font-extrabold uppercase tracking-wider text-[#5CB2C7]">Wallet Pass QR</p>
                        <p className="font-mono font-black">{activeMember.phone}</p>
                        <button
                          onClick={() => {
                            setWalletAdded(true);
                            showToast("Pass added to Wallet preview!");
                          }}
                          className="mt-1 font-bold text-[#0B5374] underline"
                        >
                          {walletAdded ? "Added to Wallet ✓" : "Add to Apple / Google Wallet"}
                        </button>
                      </div>
                    </div>
                  )}

                  {activeMember.stamps >= goal && (
                    <button
                      onClick={() => handleRedeem(activeMember)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EAB308] py-3 text-sm font-black text-[#0B5374]"
                    >
                      <Gift className="h-4 w-4" /> Redeem Free Reward
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 2: EXACT CANDOUR CORNER CLUB QR HUB ==================== */}
            {activeTab === "hub" && (
              <div className="mx-auto max-w-md space-y-4">
                <div className="overflow-hidden rounded-[2rem] bg-[#0B5374] text-white shadow-xl">
                  <div className="bg-gradient-to-br from-[#5CB2C7] to-[#0B5374] px-6 py-7">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAB308] text-[#0B5374]">
                        <Store className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black">CORNER CLUB</h2>
                        <p className="text-xs text-[#99DBE5]">Food • Coffee • Smoothies</p>
                      </div>
                    </div>
                    <p className="mt-4 rounded-2xl bg-white/10 px-4 py-2.5 text-xs font-semibold">
                      {activeMember?.stamps ?? 0} / {goal} stamps towards a free coffee
                    </p>
                  </div>

                  <div className="space-y-2.5 p-5">
                    <button
                      onClick={() => setActiveTab("pass")}
                      className="flex w-full items-center justify-between rounded-2xl bg-[#EAB308] px-4 py-3.5 text-sm font-extrabold text-[#0B5374]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Heart className="h-4 w-4" /> Start earning rewards
                      </span>
                      <span>→</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = process.env.NEXT_PUBLIC_EAZIORDER_URL;
                        if (url) window.open(url, "_blank", "noopener,noreferrer");
                        else showToast("Menu URL not linked yet — configure NEXT_PUBLIC_EAZIORDER_URL or use your shop catalog.");
                      }}
                      className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-[#0B5374]"
                    >
                      <span className="flex items-center gap-2.5">
                        <UtensilsCrossed className="h-4 w-4 text-[#5CB2C7]" /> View Menu &amp; Builders
                      </span>
                      <span>→</span>
                    </button>
                    <button
                      onClick={() => setShowWifiForm(true)}
                      className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-[#0B5374]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Wifi className="h-4 w-4 text-[#5CB2C7]" /> {wifiConnected ? "Connected to Club Wi-Fi ✓" : "Connect to Wi-Fi"}
                      </span>
                      <span className="text-xs font-semibold text-[#5CB2C7]">{shop?.wifiSsid}</span>
                    </button>
                    <button
                      onClick={() => setSudokuOpen(true)}
                      className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-[#0B5374]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Gamepad2 className="h-4 w-4 text-[#EAB308]" /> Play Sudoku
                      </span>
                      <span className="rounded-full bg-[#99DBE5]/50 px-2 py-0.5 text-[10px] font-extrabold">Play</span>
                    </button>
                    <div className="flex items-center justify-center pt-2 text-xs text-[#99DBE5]">
                      <Camera className="mr-1.5 h-4 w-4" /> Follow {shop?.instagram || "@cornerclub.eazi"}
                    </div>
                  </div>
                </div>

                {/* Exact Candour "Join the Wi-Fi" Form */}
                {showWifiForm && (
                  <form onSubmit={handleJoinWifi} className="rounded-3xl bg-white p-6 shadow-xl">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-[#0B5374]">Join the Wi-Fi</h3>
                      <button type="button" onClick={() => setShowWifiForm(false)} className="text-xs font-bold text-[#5CB2C7]">
                        Close
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-[#0B5374]/65">Add your name and email to start earning rewards.</p>
                    <div className="mt-4 space-y-3">
                      <input required placeholder="Your name" value={wifiName} onChange={(e) => setWifiName(e.target.value)} className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 text-sm outline-none" />
                      <input required type="email" placeholder="Email address" value={wifiEmail} onChange={(e) => setWifiEmail(e.target.value)} className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 text-sm outline-none" />
                      <div className="grid grid-cols-2 gap-2">
                        <select value={birthMonth} onChange={(e) => setBirthMonth(e.target.value)} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3 py-2 text-xs font-bold">
                          {MONTHS.map((m) => <option key={m}>{m}</option>)}
                        </select>
                        <input type="number" min={1} max={31} value={birthDay} onChange={(e) => setBirthDay(e.target.value)} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3 py-2 font-mono text-xs font-bold" />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#0B5374]/80">
                        <input type="checkbox" checked={offersOptIn} onChange={(e) => setOffersOptIn(e.target.checked)} className="accent-[#0B5374]" />
                        Email me offers &amp; birthday gifts
                      </label>
                      <button type="submit" className="w-full rounded-xl bg-[#EAB308] py-3 text-sm font-black text-[#0B5374]">
                        Join Wi-Fi &amp; Start Earning Rewards
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWifiConnected(true);
                          setShowWifiForm(false);
                          showToast(`Connected to ${shop?.wifiSsid}`);
                        }}
                        className="w-full rounded-xl bg-[#E3EBF0] py-2.5 text-xs font-bold text-[#0B5374]"
                      >
                        Just the Wi-Fi
                      </button>
                    </div>
                  </form>
                )}

                {/* Honest Feedback Box */}
                <form onSubmit={handleSubmitFeedback} className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <MessageSquareHeart className="h-5 w-5 text-[#5CB2C7]" />
                    <h3 className="text-sm font-extrabold text-[#0B5374]">Honest Feedback</h3>
                  </div>
                  <p className="mt-1 text-xs text-[#0B5374]/65">Speak freely — 4–5★ goes to Google Review, 1–3★ goes privately to Owner.</p>
                  <div className="mt-3 flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} type="button" onClick={() => setFbRating(star)} className="rounded-xl bg-[#E3EBF0] p-2">
                        <Star className={`h-5 w-5 ${star <= fbRating ? "fill-[#EAB308] text-[#EAB308]" : "text-[#0B5374]/30"}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Tell us what you loved, or what we could do better..."
                    rows={3}
                    className="mt-3 w-full rounded-2xl border border-[#99DBE5] bg-[#E3EBF0]/40 p-3 text-sm outline-none"
                  />
                  <button type="submit" disabled={fbSubmitting || fbComment.trim().length < 3} className="mt-3 w-full rounded-xl bg-[#0B5374] py-3 text-sm font-bold text-white disabled:opacity-50">
                    {fbSubmitting ? "Sending..." : "Send Feedback"}
                  </button>
                </form>
              </div>
            )}

            {/* ==================== TAB 3: STAFF COUNTER ==================== */}
            {activeTab === "staff" && (
              <div className="grid gap-5 md:grid-cols-2">
                <form onSubmit={handleRegisterMember} className="rounded-3xl bg-white p-6 shadow-sm">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B5374]">
                    <Plus className="h-5 w-5 text-[#5CB2C7]" /> Enroll New Customer
                  </h2>
                  <div className="mt-4 space-y-3">
                    <input required placeholder="Customer Full Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 text-sm" />
                    <input required maxLength={10} placeholder="10-digit Mobile Number" value={newPhone} onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))} className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 px-3.5 py-2.5 font-mono text-sm" />
                    <button type="submit" className="w-full rounded-xl bg-[#0B5374] py-3 text-sm font-bold text-white">Register &amp; Issue Pass</button>
                  </div>
                </form>

                <div className="rounded-3xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-[#0B5374]">Counter Stamp Issue</h2>
                    <input type="number" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} className="w-24 rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/50 px-3 py-1.5 text-right font-mono text-sm font-bold" />
                  </div>
                  <div className="relative mt-3">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-[#5CB2C7]" />
                    <input placeholder="Search name or phone..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/40 py-2.5 pl-9 pr-3 text-sm" />
                  </div>
                  <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto">
                    {filteredMembers.map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-2xl bg-[#E3EBF0]/40 p-3">
                        <div>
                          <p className="text-sm font-bold">{m.name}</p>
                          <p className="font-mono text-xs text-[#0B5374]/65">{m.phone} • {m.stamps}/{goal} stamps</p>
                        </div>
                        <button disabled={stamping} onClick={() => handleAwardStamp(m, 1, Number(billAmount) || 0)} className="rounded-xl bg-[#EAB308] px-3 py-1.5 text-xs font-extrabold text-[#0B5374]">
                          +1 Stamp
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 4: OWNER CRM & PRODUCTION OPS ==================== */}
            {activeTab === "owner" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Users className="h-5 w-5 text-[#5CB2C7]" />
                    <p className="mt-2 font-mono text-2xl font-black">{members.length}</p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">Loyalty Members</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Award className="h-5 w-5 text-[#EAB308]" />
                    <p className="mt-2 font-mono text-2xl font-black">{members.filter((m) => m.tier === "GOLD").length}</p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">Gold Tier VIPs</p>
                  </div>
                  <div className="rounded-3xl bg-white p-5 shadow-sm">
                    <Activity className="h-5 w-5 text-[#5CB2C7]" />
                    <p className="mt-2 font-mono text-2xl font-black">
                      {healthStatus ? `${healthStatus.dbLatencyMs}ms` : "OK"}
                    </p>
                    <p className="text-xs font-semibold text-[#0B5374]/60">DB Health Latency</p>
                  </div>
                  <div className="rounded-3xl bg-[#0B5374] p-5 text-white shadow-sm">
                    <Gift className="h-5 w-5 text-[#EAB308]" />
                    <p className="mt-2 font-mono text-2xl font-black">₹{members.reduce((acc, m) => acc + m.totalSpent, 0).toLocaleString()}</p>
                    <p className="text-xs font-semibold text-[#99DBE5]">Tracked Revenue</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <a href="/api/backup" className="inline-flex items-center gap-2 rounded-xl bg-[#EAB308] px-4 py-2.5 text-xs font-black text-[#0B5374]">
                    <Download className="h-4 w-4" /> Download JSON DB Backup
                  </a>
                  <a href="/api/health" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#0B5374] shadow-sm">
                    <Activity className="h-4 w-4 text-[#5CB2C7]" /> Live Health Endpoint
                  </a>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-3xl bg-white p-6 shadow-sm">
                    <h3 className="text-base font-extrabold">Recent Stamp Ledger</h3>
                    <div className="mt-4 space-y-2.5">
                      {ledger.map((item) => (
                        <div key={item.id} className="flex items-center justify-between rounded-2xl bg-[#E3EBF0]/45 px-4 py-2.5 text-xs">
                          <div>
                            <p className="font-bold">{item.member.name}</p>
                            <p className="text-[#0B5374]/65">{item.note}</p>
                          </div>
                          <span className="rounded-full bg-[#99DBE5] px-2.5 py-1 font-mono font-bold">
                            {item.delta > 0 ? `+${item.delta}` : item.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-3xl bg-white p-6 shadow-sm">
                    <h3 className="text-base font-extrabold">Feedback Router Inbox</h3>
                    <div className="mt-4 space-y-2.5">
                      {feedback.map((f) => (
                        <div key={f.id} className="rounded-2xl bg-[#E3EBF0]/45 p-3.5 text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold text-[#EAB308]">{"★".repeat(f.rating)}</span>
                            <span className="rounded-full bg-[#99DBE5]/60 px-2 py-0.5 text-[10px] font-bold">{f.routedTo}</span>
                          </div>
                          <p className="mt-1.5">{f.comment}</p>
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

      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0B5374] p-1.5 text-white shadow-2xl ring-1 ring-[#99DBE5]/40">
        {[
          { key: "pass" as TabKey, label: "Pass", icon: Wallet },
          { key: "hub" as TabKey, label: "QR Hub", icon: QrCode },
          { key: "staff" as TabKey, label: "Staff", icon: Users },
          { key: "owner" as TabKey, label: "Owner", icon: BarChart3 },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === key ? "bg-[#EAB308] text-[#0B5374]" : "text-[#99DBE5] hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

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

      <PlayableSudokuModal
        open={sudokuOpen}
        onClose={() => setSudokuOpen(false)}
        onWin={() => showToast("Sudoku solved! Free cookie bite unlocked.")}
      />
    </div>
  );
}
