'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCueApp } from '@/context/CueAppContext';
import { VenueVoiceTour } from '@/components/venue/VenueVoiceTour';
import {
  Building2,
  DollarSign,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  ChevronRight,
  Landmark,
  Calendar,
  Users,
  CheckCircle2,
  Sparkles,
  Layers,
  ArrowDownLeft,
  Moon,
  Sun,
  Sliders,
  Check,
  Headphones,
  Lock,
  FileText,
  CreditCard,
  LogOut,
  Power,
  Pencil,
  X,
  ChevronDown,
  Search,
  AlertCircle,
  HelpCircle,
  ShieldAlert,
  UserPlus,
  Radio,
  Percent,
  Mail,
  Zap,
  Disc3,
  Flame,
  Star,
  User,
  ExternalLink,
  Receipt,
  Download,
  Copy,
  BadgeCheck
} from 'lucide-react';

interface BankOption {
  name: string;
  code: string;
  slug: string;
}

interface SavedVenueBank {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  verified: boolean;
  subaccountCode?: string;
  recipientCode?: string;
}

// Dedicated Naira (₦) Vector Icon matching Lucide icon specifications (24x24 viewBox, stroke-width 2, stroke-linecap round)
function NairaIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* N vertical bars and diagonal */}
      <path d="M6 4v16" />
      <path d="M18 4v16" />
      <path d="M6 4l12 16" />
      {/* Double currency crossbars */}
      <path d="M4 10h16" />
      <path d="M4 14h16" />
    </svg>
  );
}

interface AuthedVenueIdentity {
  id: string;
  name: string;
  city: string;
  address: string;
  email: string;
  commissionSplit: {
    venuePercentage: number;
    djPercentage: number;
    platformPercentage: number;
  };
  paystackSubaccountCode?: string;
  paystackRecipientCode?: string;
}

export default function VenueOwnerPortalPage() {
  const router = useRouter();
  const { activeVenue, requests, djs, refreshDjs, currentUser } = useCueApp();

  // State: Authenticated venue identity directly from Supabase Auth & `public.venues`
  const [authedVenue, setAuthedVenue] = useState<AuthedVenueIdentity | null>(null);

  // State: Navigation tabs
  const [activeTab, setActiveTab] = useState<'revenue' | 'djs' | 'settlement' | 'settings'>('revenue');

  // State: Time filter for Revenue view ('day' | 'week' | 'month')
  const [timeFilter, setTimeFilter] = useState<'day' | 'week' | 'month'>('day');

  // State: Bank Account & Payout configuration (blank by default for new venue owners)
  const [savedBank, setSavedBank] = useState<SavedVenueBank | null>(null);

  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBankCode, setSelectedBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [bankSaveNotice, setBankSaveNotice] = useState<string | null>(null);
  const [bankModalError, setBankModalError] = useState<string | null>(null);

  const openBankModal = () => {
    setBankModalError(null);
    if (savedBank) {
      setSelectedBankCode(savedBank.bankCode || '');
      setAccountNumber(savedBank.accountNumber || '');
      setAccountName(savedBank.accountName || '');
    } else {
      setSelectedBankCode('');
      setAccountNumber('');
      setAccountName('');
    }
    setIsBankModalOpen(true);
  };

  // State: Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  // State: Terms & Conditions modal / preview
  const [showTermsModal, setShowTermsModal] = useState(false);

  // State: DJ Registration & Onboarding modal
  const [showRegisterDjModal, setShowRegisterDjModal] = useState(false);
  const [newDjName, setNewDjName] = useState('');
  const [newDjHandle, setNewDjHandle] = useState('');
  const [newDjEmail, setNewDjEmail] = useState('');
  const [newDjPhone, setNewDjPhone] = useState('');
  const [newDjBasePrice, setNewDjBasePrice] = useState(5000);
  const [newDjPasscode, setNewDjPasscode] = useState('');
  const [newDjGenres, setNewDjGenres] = useState('Afrobeats, Amapiano');
  const [platformCommissionPct, setPlatformCommissionPct] = useState(30);
  const [newDjVenueShare, setNewDjVenueShare] = useState(20);
  const [isRegisteringDj, setIsRegisteringDj] = useState(false);
  const [registerDjError, setRegisterDjError] = useState<string | null>(null);
  const [djSuccessNotice, setDjSuccessNotice] = useState<string | null>(null);

  // Available banks list
  const [banksList, setBanksList] = useState<BankOption[]>([
    { name: 'Access Bank', code: '044', slug: 'access-bank' },
    { name: 'Guaranty Trust Bank (GTBank)', code: '058', slug: 'gtbank' },
    { name: 'Zenith Bank', code: '057', slug: 'zenith-bank' },
    { name: 'First Bank of Nigeria', code: '011', slug: 'first-bank' },
    { name: 'United Bank for Africa (UBA)', code: '033', slug: 'uba' },
    { name: 'Kuda Bank', code: '50211', slug: 'kuda-bank' },
    { name: 'Opay (Paycom)', code: '999992', slug: 'opay' },
    { name: 'Moniepoint MFB', code: '50515', slug: 'moniepoint' },
    { name: 'Stanbic IBTC Bank', code: '221', slug: 'stanbic-ibtc' },
  ]);

  // Load banks list dynamically and hydrate venue identity + saved payout bank from Supabase
  useEffect(() => {
    fetch('/api/paystack/banks')
      .then((res) => res.json())
      .then((data) => {
        if (data.banks && Array.isArray(data.banks) && data.banks.length > 0) {
          setBanksList(data.banks);
        }
      })
      .catch(() => {});

    fetch('/api/admin/splits/default')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const pct = data?.defaultSplit?.platformPercentage;
        if (typeof pct === 'number' && pct >= 0 && pct < 100) {
          setPlatformCommissionPct(pct);
          const pool = Math.max(0, 100 - pct);
          setNewDjVenueShare((prev) => Math.min(prev, pool));
        }
        const defPrice = data?.defaultSplit?.defaultTrackPrice;
        if (typeof defPrice === 'number' && defPrice >= 500) {
          setNewDjBasePrice(defPrice);
        }
      })
      .catch(() => {});

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    const hydrateFromUser = async (u: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      if (cancelled) return;
      const meta = u.user_metadata || {};
      const fallbackName =
        (typeof meta.name === 'string' && meta.name.trim()) ||
        (u.email ? u.email.split('@')[0] : '') ||
        'My Venue';
      const fallbackCity =
        (typeof meta.city === 'string' && meta.city.trim()) || 'Lagos';

      setAuthedVenue((prev) => ({
        id: u.id,
        name: prev?.name || fallbackName,
        city: prev?.city || fallbackCity,
        address: prev?.address || '',
        email: u.email || prev?.email || '',
        commissionSplit: prev?.commissionSplit || {
          venuePercentage: 20,
          djPercentage: 50,
          platformPercentage: 30,
        },
        paystackSubaccountCode: prev?.paystackSubaccountCode,
        paystackRecipientCode: prev?.paystackRecipientCode,
      }));

      const metaBank = meta.venue_payout_bank as SavedVenueBank | undefined;
      if (metaBank && metaBank.accountNumber) {
        setSavedBank(metaBank);
      }

      // Hydrate from `public.venues` record in Supabase
      try {
        const vRes = await fetch(`/api/venue?venueId=${encodeURIComponent(u.id)}`);
        if (vRes.ok && !cancelled) {
          const vData = await vRes.json();
          const row = Array.isArray(vData?.venues) ? vData.venues[0] : null;
          if (row) {
            setAuthedVenue({
              id: u.id,
              name: row.name || fallbackName,
              city: row.city || fallbackCity,
              address: row.address || '',
              email: row.ownerEmail || u.email || '',
              commissionSplit: row.commissionSplit || {
                venuePercentage: 20,
                djPercentage: 50,
                platformPercentage: 30,
              },
              paystackSubaccountCode: row.paystackSubaccountCode || undefined,
              paystackRecipientCode: row.paystackRecipientCode || undefined,
            });
            if (row.bankDetails?.accountNumber || row.paystackSubaccountCode) {
              setSavedBank((prev) => ({
                bankName: prev?.bankName || row.bankDetails?.bankName || 'Verified Bank',
                bankCode: prev?.bankCode || row.bankDetails?.bankCode || '',
                accountNumber: prev?.accountNumber || row.bankDetails?.accountNumber || '',
                accountName: prev?.accountName || row.bankDetails?.accountName || '',
                verified: true,
                subaccountCode: prev?.subaccountCode || row.paystackSubaccountCode || undefined,
                recipientCode: prev?.recipientCode || row.paystackRecipientCode || undefined,
              }));
            }
          }
        }
      } catch {}
    };

    (async () => {
      try {
        const { getSupabaseClient } = await import('@/services/supabaseClient');
        const supabase = getSupabaseClient();
        if (!supabase) return;
        const { data } = await supabase.auth.getUser();
        if (data?.user && !cancelled) {
          await hydrateFromUser(data.user);
        }
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user && !cancelled) {
            hydrateFromUser(session.user);
          }
        });
        unsubscribe = () => sub.subscription.unsubscribe();
      } catch {}
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Resolved managed venue for the logged-in venue operator (zero hardcoded mock venues)
  const managedVenue = {
    id: authedVenue?.id || (currentUser?.isRegistered ? currentUser.id : activeVenue.id),
    name:
      authedVenue?.name ||
      (currentUser?.isRegistered ? currentUser.name : activeVenue.name) ||
      '',
    city: authedVenue?.city || activeVenue.city || 'Lagos',
    address: authedVenue?.address || activeVenue.address || '',
    email: authedVenue?.email || currentUser?.phoneOrEmail || '',
    commissionSplit: authedVenue?.commissionSplit ||
      activeVenue.commissionSplit || {
        venuePercentage: 20,
        djPercentage: 50,
        platformPercentage: 30,
      },
    paystackSubaccountCode:
      savedBank?.subaccountCode ||
      savedBank?.recipientCode ||
      authedVenue?.paystackSubaccountCode ||
      activeVenue.paystackSubaccountCode,
  };

  // Resident DJs belonging strictly to this venue
  const venueDjs = managedVenue.name
    ? djs.filter(
        (d) =>
          Boolean(d.currentVenue?.name) &&
          d.currentVenue.name.trim().toLowerCase() === managedVenue.name.trim().toLowerCase()
      )
    : [];

  // Active resident DJ on deck for this venue (null if none registered yet)
  const activeDj =
    venueDjs.find((d) => d.liveSession?.isAcceptingRequests) || venueDjs[0] || null;

  // Real requests belonging strictly to this venue or its resident DJs, filtered by real time window
  const venueDjIds = new Set(venueDjs.map((d) => d.id));
  const nowMs = Date.now();
  const windowMs =
    timeFilter === 'day'
      ? 24 * 60 * 60 * 1000
      : timeFilter === 'week'
        ? 7 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

  const venueRequests = requests.filter((r) => {
    const belongsToVenue =
      (managedVenue.id && r.venueId === managedVenue.id) ||
      (managedVenue.name &&
        Boolean(r.venueName) &&
        r.venueName.trim().toLowerCase() === managedVenue.name.trim().toLowerCase()) ||
      venueDjIds.has(r.djId);
    if (!belongsToVenue) return false;
    const createdMs = r.createdAt ? new Date(r.createdAt).getTime() : nowMs;
    return Number.isNaN(createdMs) ? true : nowMs - createdMs <= windowMs;
  });

  const totalGrossSpend = venueRequests.reduce((acc, r) => acc + (r.total || r.amount || 0), 0);
  const venueCut = Math.round(totalGrossSpend * (managedVenue.commissionSplit.venuePercentage / 100));
  const djCut = Math.round(totalGrossSpend * (managedVenue.commissionSplit.djPercentage / 100));
  const platformFee = Math.round(totalGrossSpend * (managedVenue.commissionSplit.platformPercentage / 100));
  const totalRequestsCount = venueRequests.length;
  const playedRequestsCount = venueRequests.filter((r) => r.status === 'played').length;
  const fulfillmentText =
    totalRequestsCount === 0
      ? '—'
      : `${Math.round((playedRequestsCount / totalRequestsCount) * 100)}%`;

  // Handle bank resolution & save
  const handleResolveAndSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankModalError(null);

    if (!selectedBankCode) {
      setBankModalError('Please select a clearing bank.');
      return;
    }
    if (accountNumber.length !== 10) {
      setBankModalError('Please enter a valid 10-digit NUBAN account number.');
      return;
    }
    if (!accountName.trim()) {
      setBankModalError('Verified account holder name is required.');
      return;
    }

    setIsResolving(true);
    try {
      const bank = banksList.find((b) => b.code === selectedBankCode) || {
        name: 'Verified Commercial Bank',
        code: selectedBankCode,
        slug: 'bank',
      };

      const subRes = await fetch('/api/paystack/recipient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'venue',
          bankCode: selectedBankCode,
          bankName: bank.name,
          accountNumber,
          accountName: accountName.trim(),
          businessName: managedVenue.name || accountName.trim(),
          email: managedVenue.email || undefined,
        }),
      });
      const subData = await subRes.json().catch(() => ({}));
      if (!subRes.ok) {
        setBankModalError(
          subData?.error || 'Paystack could not register this bank account. Please check details.'
        );
        return;
      }

      const subaccountCode: string | undefined =
        subData.subaccountCode || subData.subaccount_code || undefined;
      const recipientCode: string | undefined =
        subData.recipientCode || subData.recipient_code || undefined;

      const nextBank: SavedVenueBank = {
        bankName: subData.bankName || bank.name,
        bankCode: subData.bankCode || bank.code,
        accountNumber: subData.accountNumber || accountNumber,
        accountName: (subData.accountName || accountName).toUpperCase(),
        verified: true,
        ...(subaccountCode ? { subaccountCode } : {}),
        ...(recipientCode ? { recipientCode } : {}),
      };
      setSavedBank(nextBank);

      const supabase = (await import('@/services/supabaseClient')).getSupabaseClient();
      let authedUserId = managedVenue.id || undefined;
      let authedEmail = managedVenue.email || undefined;
      let authedName = managedVenue.name || accountName.trim();
      if (supabase) {
        const { data: uData } = await supabase.auth
          .updateUser({ data: { venue_payout_bank: nextBank } })
          .catch(() => ({ data: null }));
        if (uData?.user) {
          authedUserId = uData.user.id;
          authedEmail = uData.user.email || authedEmail;
          authedName = uData.user.user_metadata?.name || authedName;
        }
      }

      // Persist Paystack subaccount & recipient to `public.venues` so live commission splits work
      if (authedUserId) {
        await fetch('/api/venue', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            venueId: authedUserId,
            venueName: authedName,
            ownerName: authedName,
            ownerEmail: authedEmail,
            bankDetails: nextBank,
            paystackSubaccountCode: subaccountCode,
            paystackRecipientCode: recipientCode,
          }),
        }).catch(() => {});
      }

      setIsBankModalOpen(false);
      setBankSaveNotice(
        subaccountCode
          ? `Settlement bank & Paystack subaccount (${subaccountCode}) saved!`
          : recipientCode
            ? `Settlement bank & Paystack recipient (${recipientCode}) saved!`
            : 'Settlement bank account updated successfully.'
      );
      setTimeout(() => setBankSaveNotice(null), 4000);
    } catch {
      setBankModalError('Network error while registering bank account with Paystack.');
    } finally {
      setIsResolving(false);
    }
  };

  // Handle password change via Supabase Auth
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordNotice('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordNotice('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice('New passwords do not match.');
      return;
    }
    try {
      const { getSupabaseClient } = await import('@/services/supabaseClient');
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          setPasswordNotice(error.message || 'Could not update password.');
          return;
        }
      }
      setPasswordNotice('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordNotice(null), 3000);
    } catch {
      setPasswordNotice('Failed to update password. Please try again.');
    }
  };

  const handleVenueSignOut = async () => {
    try {
      const { getSupabaseClient } = await import('@/services/supabaseClient');
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch {}
    router.push('/login?role=venue');
  };

  return (
    <div className="flex flex-col flex-1 bg-white dark:bg-[#0c0d10] text-zinc-950 dark:text-zinc-100 min-h-[100dvh] transition-colors duration-200">
      {/* 1. STANDALONE VENUE HEADER */}
      <header className="px-4 sm:px-6 h-14 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-[#0c0d10]/95 backdrop-blur-xl z-30 transition-colors">
        {/* Left: Brand Identity & Custom Venue Selector */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-black flex items-center justify-center shadow-xs">
              <Image
                src="/brand-logo-transparent.png"
                alt="QueMyDJ"
                width={28}
                height={28}
                className="object-contain p-0.5"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-[14px] tracking-tight text-zinc-950 dark:text-white leading-tight">
                QueMyDJ
              </span>
              <span className="text-[8.5px] font-semibold text-zinc-400 uppercase tracking-wider -mt-0.5">
                Venue Host
              </span>
            </div>
          </Link>

          <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0 mx-0.5" />

          {/* Authenticated Venue Badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100/80 dark:bg-zinc-800/80 border border-zinc-200/60 dark:border-zinc-700/60 text-[12px] font-semibold text-zinc-800 dark:text-zinc-200 max-w-[170px] sm:max-w-[220px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="truncate">{managedVenue.name || 'Venue Portal'}</span>
          </div>
        </div>

        {/* Right: Venue Live Status & Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Active Revenue Pill */}
          <div className="hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
            <span>₦{venueCut.toLocaleString()}</span>
          </div>

          {/* Standalone Sign Out Button */}
          <button
            type="button"
            onClick={handleVenueSignOut}
            title="Sign Out of Venue Portal"
            className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-zinc-400 hover:text-rose-500 hover:border-rose-300 dark:hover:border-rose-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 2. TAB CONTENT */}
      <main className="px-5 pt-3 pb-24 space-y-4">
        {/* TAB 1: REVENUE (Renamed from Live Spend with Day/Week/Month Filter) */}
        {activeTab === 'revenue' && (
          <>
            {/* ATMOSPHERIC EDITORIAL HERO BANNER */}
            <section className="relative w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white flex flex-col justify-between p-5 shadow-[0_8px_30px_rgba(0,0,0,0.18)] min-h-[300px]">
              {/* Full-bleed atmospheric club photography */}
              <div
                className="absolute inset-0 bg-cover bg-center scale-105 pointer-events-none"
                style={{
                  backgroundImage: `url('https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1600&auto=format&fit=crop')`,
                }}
              />
              {/* Balanced top & bottom editorial vignette */}
              <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/40 to-zinc-950/95 pointer-events-none" />

              {/* Top Bar with Live Tag and Split Pill */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-zinc-950/70 backdrop-blur-md border border-white/15 text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{timeFilter === 'day' ? "Tonight's Commission" : `${timeFilter === 'week' ? 'Weekly' : 'Monthly'} Commission`}</span>
                </span>
                <span className="text-[11px] font-mono text-zinc-300 font-semibold bg-zinc-950/70 backdrop-blur-md border border-white/15 px-2.5 py-1 rounded-full">
                  {managedVenue.commissionSplit.venuePercentage}% Split
                </span>
              </div>

              {/* Bottom Anchor: Large Host Earnings + 3-way Split Grid */}
              <div className="relative z-10 space-y-3.5 mt-8">
                <div>
                  <div className="text-[11px] text-zinc-300 uppercase tracking-wider font-mono font-medium">
                    {timeFilter === 'day' ? 'Live Venue Earnings' : `Cumulative ${timeFilter.toUpperCase()} Revenue`}
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-emerald-400 tracking-tight tabular-nums mt-0.5">
                    ₦{venueCut.toLocaleString()}
                  </div>
                </div>

                {/* Translucent Frosted Glass Split Breakdown */}
                <div className="pt-3 border-t border-white/15 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-zinc-950/60 backdrop-blur-md border border-white/10">
                    <span className="text-[10px] text-zinc-400 block font-medium">Gross Room Spend</span>
                    <span className="text-xs font-bold text-white tabular-nums mt-0.5 block">
                      ₦{totalGrossSpend.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-zinc-950/60 backdrop-blur-md border border-white/10">
                    <span className="text-[10px] text-zinc-400 block font-medium">DJ Share ({managedVenue.commissionSplit.djPercentage}%)</span>
                    <span className="text-xs font-bold text-emerald-400 tabular-nums mt-0.5 block">
                      ₦{djCut.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-zinc-950/60 backdrop-blur-md border border-white/10">
                    <span className="text-[10px] text-zinc-400 block font-medium">Platform ({managedVenue.commissionSplit.platformPercentage}%)</span>
                    <span className="text-xs font-bold text-zinc-300 tabular-nums mt-0.5 block">
                      ₦{platformFee.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* TIME RANGE FILTER: Positioned cleanly beneath the banner */}
            <div className="p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 grid grid-cols-3 gap-1">
              {[
                { id: 'day', label: 'Today (Live)' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTimeFilter(item.id as typeof timeFilter)}
                  className={`h-8 rounded-lg text-[12px] font-semibold transition-all flex items-center justify-center cursor-pointer ${
                    timeFilter === item.id
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* ACTIVE RESIDENT DJ IN THE BUILDING */}
            <div className="rounded-2xl p-4 bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Active Resident DJ
                </span>
                {activeDj ? (
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    On Deck
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400 font-medium">No DJ assigned</span>
                )}
              </div>

              {activeDj ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-zinc-900 to-zinc-700 flex items-center justify-center text-white font-bold text-sm ring-1 ring-black/[0.06] dark:ring-white/10 shadow-sm flex-shrink-0">
                        {activeDj.name?.replace(/DJ\s*/i, '').slice(0, 2).toUpperCase() || 'DJ'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                          {activeDj.name}
                        </h3>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {activeDj.handle}
                        </p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white block tabular-nums">
                        ₦{(activeDj.liveSession?.basePrice || 5000).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-zinc-400 block">base/song</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Accepted</span>
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 mt-0.5 block">{totalRequestsCount}</span>
                    </div>
                    <div className="border-x border-zinc-100 dark:border-zinc-800">
                      <span className="text-[10px] text-zinc-400 block">Queue</span>
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 mt-0.5 block">{venueRequests.filter(r => r.status === 'waiting').length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Fulfillment</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">{fulfillmentText}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center space-y-2">
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    No resident DJ registered yet
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Open the Resident DJs tab to add your venue&apos;s first DJ.
                  </p>
                </div>
              )}
            </div>

            {/* LIVE VIP REQUESTS FEED */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Live Table Requests Stream
                </span>
                <span className="text-[11px] text-zinc-400 tabular-nums font-mono">{venueRequests.length} total</span>
              </div>

              {venueRequests.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-900/40 border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-2">
                  <Headphones className="w-8 h-8 text-zinc-400 mx-auto opacity-40" />
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">No requests submitted yet</p>
                  <p className="text-[11px] text-zinc-400">Incoming requests will stream here live as clubgoers place them.</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
                  {venueRequests.map((req) => (
                    <div key={req.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-zinc-900 dark:text-white truncate">
                          {req.song?.title || 'Club Anthem'}{' '}
                          <span className="text-xs font-normal text-zinc-400">
                            • {req.song?.artist || req.djName || 'Resident DJ'}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5">
                          <span>Guest: <strong className="text-zinc-700 dark:text-zinc-300">{req.guestName || 'VIP Guest'}</strong></span>
                          <span>•</span>
                          <span className={`uppercase font-mono font-semibold text-[10px] ${
                            req.status === 'played' ? 'text-emerald-500' : 'text-amber-500'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-xs font-bold text-zinc-900 dark:text-white tabular-nums">
                          ₦{(req.total || req.amount || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          +₦{Math.round((req.total || req.amount || 0) * (managedVenue.commissionSplit.venuePercentage / 100)).toLocaleString()} club cut
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 2: RESIDENT DJS */}
        {activeTab === 'djs' && (
          <div className="space-y-4">
            {djSuccessNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[12px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{djSuccessNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDjSuccessNotice(null)}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* HEADER WITH ONBOARD BUTTON */}
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Resident DJ Roster</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {venueDjs.length} registered performers for this club
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewDjPasscode('');
                  setRegisterDjError(null);
                  const pool = Math.max(0, 100 - platformCommissionPct);
                  setNewDjVenueShare(
                    Math.min(
                      pool,
                      Math.max(0, managedVenue.commissionSplit?.venuePercentage ?? 20)
                    )
                  );
                  setShowRegisterDjModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#27382b] hover:bg-[#1e2c21] text-white text-xs font-bold flex items-center gap-1.5 transition-all border border-[#445d49]/70 shadow-[0_2px_10px_rgba(30,44,33,0.3)] hover:shadow-[0_4px_14px_rgba(30,44,33,0.4)] cursor-pointer shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
                <span>Register DJ</span>
              </button>
            </div>

            {/* DJ LIST WITH PREMIUM VIP CARDS */}
            <div className="space-y-3">
              {venueDjs.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-900/40 border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-2">
                  <Headphones className="w-8 h-8 text-zinc-400 mx-auto opacity-40" />
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    No resident DJs registered yet
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Click &ldquo;Register DJ&rdquo; above to add performers to your venue roster.
                  </p>
                </div>
              ) : venueDjs.map((dj) => {
                const isOnDeck = activeDj?.id === dj.id;
                // Calculate DJ-specific request volume and venue commission
                const djRequests = requests.filter((r) => r.djId === dj.id);
                const djGross = djRequests.reduce((sum, r) => sum + (r.amount || 0), 0);
                const venueCut = Math.round(djGross * ((managedVenue.commissionSplit?.venuePercentage || 20) / 100));
                const djInitials = dj.name?.replace(/DJ\s*/i, '').slice(0, 2).toUpperCase() || 'DJ';

                return (
                  <div
                    key={dj.id}
                    className={`relative rounded-2xl transition-all duration-200 overflow-hidden ${
                      isOnDeck
                        ? 'bg-gradient-to-br from-[#27382b] via-[#1e2c21] to-[#152018] text-white p-4 border border-[#445d49]/60 shadow-[0_8px_28px_-6px_rgba(30,44,33,0.45)]'
                        : 'bg-white dark:bg-zinc-900/70 p-4 border border-zinc-200/80 dark:border-zinc-800/80 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    {/* Top ambient highlight for ON DECK */}
                    {isOnDeck && (
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
                    )}

                    {/* SPEAKER ACOUSTIC TRANSDUCER & SOUNDWAVE BACKGROUND DESIGN (ON DECK ONLY) */}
                    {isOnDeck && (
                      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none" aria-hidden="true">
                        {/* Soft acoustic dispersion lighting */}
                        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-emerald-400/[0.08] blur-2xl" />
                        <div className="absolute -bottom-10 left-10 w-36 h-36 rounded-full bg-emerald-500/[0.06] blur-2xl" />

                        {/* Physical acoustic transducer & speaker cone diaphragm (Top-Right) */}
                        <svg
                          className="absolute -top-12 -right-12 w-56 h-56 text-white/[0.07] animate-speaker-cone"
                          viewBox="0 0 200 200"
                          fill="none"
                        >
                          {/* Outer Speaker Chassis / Surround Rim */}
                          <circle cx="100" cy="100" r="95" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                          <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="0.75" />
                          
                          {/* Rubber Surround Roll */}
                          <circle cx="100" cy="100" r="80" stroke="currentColor" strokeWidth="2" opacity="0.6" />
                          <circle cx="100" cy="100" r="72" stroke="currentColor" strokeWidth="0.75" strokeDasharray="6 3" />
                          
                          {/* Acoustic Cone Ribs */}
                          <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="1" strokeDasharray="4 2" />
                          <circle cx="100" cy="100" r="54" stroke="currentColor" strokeWidth="0.75" />
                          <circle cx="100" cy="100" r="44" stroke="currentColor" strokeWidth="1.2" strokeDasharray="8 3" />
                          
                          {/* Subwoofer Voice Coil & Dust Cap */}
                          <circle cx="100" cy="100" r="32" stroke="currentColor" strokeWidth="1.5" className="fill-white/[0.04]" />
                          <circle cx="100" cy="100" r="16" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
                          <circle cx="100" cy="100" r="6" fill="currentColor" />

                          {/* Sound wave radiates */}
                          <path d="M 25 100 A 75 75 0 0 1 175 100" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 4" />
                          <path d="M 100 25 A 75 75 0 0 1 100 175" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 4" />
                        </svg>

                        {/* Speaker Grille Micro-perforations Pattern */}
                        <div
                          className="absolute inset-0 opacity-[0.035]"
                          style={{
                            backgroundImage: `radial-gradient(circle at center, #ffffff 1px, transparent 1px)`,
                            backgroundSize: '12px 12px',
                          }}
                        />
                      </div>
                    )}

                    {/* TOP SECTION: AVATAR, NAME, BOOTH STATUS, AND REVENUE */}
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xs shadow-inner ${
                              isOnDeck
                                ? 'bg-[#314535] text-white ring-2 ring-emerald-400/40 shadow-[0_2px_10px_rgba(0,0,0,0.25)]'
                                : 'bg-gradient-to-tr from-zinc-800 to-zinc-700 text-zinc-100 ring-1 ring-black/[0.06] dark:ring-white/10'
                            }`}
                          >
                            {isOnDeck ? (
                              <Disc3 className="w-5 h-5 text-emerald-300 animate-[spin_8s_linear_infinite]" />
                            ) : (
                              <span className="tracking-tight">{djInitials}</span>
                            )}
                          </div>
                          {isOnDeck && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-[#1e2c21] flex items-center justify-center shadow-sm">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                            </span>
                          )}
                        </div>

                        {/* DJ Stage & Booth credentials */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4
                              className={`text-sm font-bold tracking-tight truncate ${
                                isOnDeck ? 'text-white' : 'text-zinc-900 dark:text-white'
                              }`}
                            >
                              {dj.name}
                            </h4>

                            {isOnDeck ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-white/15 text-white border border-white/20 backdrop-blur-sm shadow-sm whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                                LIVE ON DECK
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60 whitespace-nowrap">
                                OFF DUTY
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[11px]">
                            <span className={isOnDeck ? 'text-white/80 font-medium' : 'text-zinc-400 font-medium'}>
                              {dj.handle}
                            </span>
                            {(dj as { email?: string }).email && (
                              <>
                                <span className={isOnDeck ? 'text-white/40' : 'text-zinc-300 dark:text-zinc-600'}>•</span>
                                <span className={isOnDeck ? 'text-white/75 truncate' : 'text-zinc-500 dark:text-zinc-400 truncate'}>
                                  {(dj as { email?: string }).email}
                                </span>
                              </>
                            )}
                            {(dj as { phone?: string }).phone && (
                              <>
                                <span className={isOnDeck ? 'text-white/40' : 'text-zinc-300 dark:text-zinc-600'}>•</span>
                                <span className={isOnDeck ? 'text-white/75' : 'text-zinc-500 dark:text-zinc-400'}>
                                  {(dj as { phone?: string }).phone}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-[10px] font-mono">
                            <span
                              className={`px-1.5 py-0.5 rounded-md ${
                                isOnDeck
                                  ? 'bg-white/15 text-emerald-300'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              Club {managedVenue.commissionSplit?.venuePercentage ?? 20}%
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md ${
                                isOnDeck
                                  ? 'bg-white/10 text-white/90'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                              }`}
                            >
                              DJ {managedVenue.commissionSplit?.djPercentage ?? 50}%
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md ${
                                isOnDeck
                                  ? 'bg-white/10 text-white/70'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              Platform {managedVenue.commissionSplit?.platformPercentage ?? 30}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* CLUB EARNINGS BADGE */}
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-bold font-mono tracking-tight ${
                            venueCut > 0
                              ? isOnDeck
                                ? 'text-white font-extrabold'
                                : 'text-emerald-500 dark:text-emerald-400'
                              : isOnDeck
                              ? 'text-white/90'
                              : 'text-zinc-400'
                          }`}
                        >
                          ₦{venueCut.toLocaleString()}
                        </div>
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider block ${
                            isOnDeck ? 'text-white/70' : 'text-zinc-400'
                          }`}
                        >
                          Club Cut
                        </span>
                      </div>
                    </div>

                    {/* BOTTOM METRICS BAR */}
                    <div
                      className={`relative z-10 mt-3.5 pt-3 flex items-center justify-between text-xs border-t ${
                        isOnDeck
                          ? 'border-white/15 text-white'
                          : 'border-zinc-100 dark:border-zinc-800/60 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[11px] uppercase tracking-wider font-medium ${isOnDeck ? 'text-white/70' : 'text-zinc-400'}`}>
                          Rate:
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            isOnDeck ? 'text-white' : 'text-zinc-900 dark:text-white'
                          }`}
                        >
                          ₦{(dj.liveSession?.basePrice || 5000).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className={`text-[11px] uppercase tracking-wider font-medium ${isOnDeck ? 'text-white/70' : 'text-zinc-400'}`}>
                          Requests:
                        </span>
                        <span
                          className={`font-bold ${
                            isOnDeck ? 'text-white' : 'text-zinc-900 dark:text-white'
                          }`}
                        >
                          {djRequests.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Star className={`w-3.5 h-3.5 ${isOnDeck ? 'fill-amber-300 text-amber-300' : 'fill-amber-400 text-amber-400'}`} />
                        <span className={`font-bold ${isOnDeck ? 'text-white' : 'text-amber-400'}`}>
                          {djRequests.length > 0 && dj.rating ? dj.rating : 'New'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SETTLEMENT & PAYOUT RAILS */}
        {activeTab === 'settlement' && (
          <div className="space-y-4">
            {bankSaveNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[12px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{bankSaveNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBankSaveNotice(null)}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* TOTAL SETTLED PAYOUTS HERO CARD (Military Green Tone matching Active DJ card) */}
            <div className="relative rounded-2xl bg-gradient-to-br from-[#27382b] via-[#1e2c21] to-[#152018] text-white p-5 border border-[#445d49]/60 shadow-[0_8px_28px_-6px_rgba(30,44,33,0.45)] overflow-hidden space-y-4">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
              
              {/* Speaker diaphragm ambient background */}
              <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-emerald-400/[0.08] blur-2xl pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-white border border-white/20 backdrop-blur-sm shadow-sm whitespace-nowrap">
                  <BadgeCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                  Direct Paystack Clearing
                </span>
                <span className="text-[11px] font-mono text-white/70 whitespace-nowrap">
                  Weekly Auto-Payouts
                </span>
              </div>

              <div className="relative z-10">
                <span className="text-[11px] text-white/70 uppercase tracking-wider font-medium block">
                  Total Settled to Bank Account
                </span>
                <div className="text-3xl font-black text-white tracking-tight tabular-nums mt-0.5 font-mono">
                  ₦0
                </div>
                <p className="text-[11px] text-white/60 mt-1">
                  {savedBank
                    ? `Transferred directly to ${savedBank.bankName} (${savedBank.accountNumber.slice(-4)})`
                    : 'Link your settlement bank account below to receive payouts'}
                </p>
              </div>

              {/* Quick payout highlights strip */}
              <div className="relative z-10 pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-white/60 uppercase tracking-wider block">Next Scheduled Payout</span>
                  <span className="font-bold text-white mt-0.5 block">Monday 06:00 AM WAT</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-white/60 uppercase tracking-wider block">Pending Processing</span>
                  <span className="font-bold text-emerald-300 font-mono mt-0.5 block">₦{venueCut.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* SETTLEMENT BANK ACCOUNT CARD */}
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Settlement Destination
                </span>
                <button
                  type="button"
                  onClick={openBankModal}
                  className="px-2.5 py-1 rounded-lg bg-[#27382b] hover:bg-[#1e2c21] text-white text-[11px] font-bold flex items-center gap-1 transition-all border border-[#445d49]/70 cursor-pointer"
                >
                  <Pencil className="w-2.5 h-2.5 text-emerald-300" />
                  <span>Edit Bank</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                    {savedBank ? savedBank.bankName : 'No bank account linked'}
                  </h4>
                  <p className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-300 mt-0.5">
                    {savedBank
                      ? `Account: ${savedBank.accountNumber} • ${savedBank.accountName}`
                      : 'Click Edit Bank to link your settlement account'}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Landmark className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* PAYSTACK PAYOUTS HISTORY */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                  Paystack Payout Records
                </h4>
                <span className="text-[11px] text-zinc-400">
                  Past 30 Days
                </span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
                {([] as Array<{ id: string; date: string; amount: number; reference: string; status: string; period: string }>).length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    No payout records yet. Settled Paystack transfers will appear here automatically.
                  </div>
                ) : ([] as Array<{ id: string; date: string; amount: number; reference: string; status: string; period: string }>).map((payout) => (
                  <div key={payout.id} className="p-3.5 flex items-center justify-between hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="text-xs font-bold text-zinc-900 dark:text-white">
                            ₦{payout.amount.toLocaleString()}
                          </h5>
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                            <Check className="w-2.5 h-2.5" />
                            {payout.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {payout.period}
                        </p>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {payout.reference} • {payout.date}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-mono font-bold text-zinc-700 dark:text-zinc-300 block">
                        GTBank
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        ••••9104
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AUDIT & SECURITY NOTICE */}
            <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              <span>
                All payouts are routed via Paystack Dedicated Subaccounts and reconciled directly into your corporate bank ledger.
              </span>
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS & PROFILE (Standalone Venue Management) */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            {passwordNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[12px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{passwordNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordNotice(null)}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* VENUE IDENTITY HERO CARD (Military Green VIP Palette) */}
            <div className="relative rounded-2xl bg-gradient-to-br from-[#27382b] via-[#1e2c21] to-[#152018] text-white p-5 border border-[#445d49]/60 shadow-[0_8px_28px_-6px_rgba(30,44,33,0.45)] overflow-hidden space-y-4">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
              
              <div className="relative z-10 flex items-center gap-3.5">
                <div className="w-13 h-13 rounded-2xl bg-[#314535] border border-white/20 flex items-center justify-center text-white font-bold text-base flex-shrink-0 shadow-md">
                  <Building2 className="w-6 h-6 text-emerald-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-white tracking-tight">
                      {managedVenue.name || 'Venue Partner'}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-300 bg-white/10 px-2 py-0.5 rounded-full border border-white/15">
                      <ShieldCheck className="w-2.5 h-2.5" />
                      VERIFIED
                    </span>
                  </div>
                  <p className="text-xs text-white/70 mt-0.5">
                    {managedVenue.city} • Registered Venue Host Account
                  </p>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-2 gap-2 pt-3 border-t border-white/15 text-xs">
                <div>
                  <span className="text-[10px] text-white/60 uppercase tracking-wider block font-medium">Operator Portal ID</span>
                  <span className="font-mono font-bold text-white mt-0.5 block">
                    {managedVenue.id ? managedVenue.id.slice(0, 12) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-white/60 uppercase tracking-wider block font-medium">Assigned Subaccount</span>
                  <span className="font-mono font-bold text-emerald-300 mt-0.5 block">
                    {managedVenue.paystackSubaccountCode || 'Not configured'}
                  </span>
                </div>
              </div>
            </div>

            {/* SETTLEMENT BANK ACCOUNT DETAILS CARD */}
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Settlement Bank Account
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openBankModal}
                  className="px-2.5 py-1 rounded-lg bg-[#27382b] hover:bg-[#1e2c21] text-white text-[11px] font-bold flex items-center gap-1 transition-all border border-[#445d49]/70 cursor-pointer"
                >
                  <Pencil className="w-2.5 h-2.5 text-emerald-300" />
                  <span>Manage Bank</span>
                </button>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-700/60 space-y-1">
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white">
                  {savedBank ? savedBank.bankName : 'No bank account linked'}
                </h4>
                <p className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                  {savedBank
                    ? `${savedBank.accountNumber} • ${savedBank.accountName}`
                    : 'Click Manage Bank to link your settlement account'}
                </p>
                <p className="text-[10px] text-zinc-400 pt-0.5">
                  Automated direct clearing via Paystack subaccount rails
                </p>
              </div>
            </div>

            {/* SECURITY & PASSWORD UPDATE FORM */}
            <form onSubmit={handleChangePassword} className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                  Update Account Password
                </h4>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3 bg-zinc-100 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-700/80 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 chars"
                      className="w-full h-10 px-3 bg-zinc-100 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-700/80 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Confirm New
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full h-10 px-3 bg-zinc-100 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-700/80 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#27382b] hover:bg-[#1e2c21] text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1 border border-[#445d49]/70 shadow-sm"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>

            {/* LEGAL & TERMS AND CONDITIONS */}
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-black/[0.08] dark:border-zinc-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-2.5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                  Terms &amp; Compliance Policy
                </h4>
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Venue Operator Agreement covers standard revenue sharing, dispute arbitrations, non-interference in DJ set selections, and weekly automated settlement terms.
              </p>

              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="w-full py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Read Full Venue Operator Agreement</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>

            {/* LOG OUT BUTTON */}
            <button
              type="button"
              onClick={handleVenueSignOut}
              className="w-full h-11 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Venue Portal</span>
            </button>
          </div>
        )}
      </main>

      {/* 4. MODAL: EDIT BANK ACCOUNT */}
      {isBankModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                  Update Payout Bank Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBankModalOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResolveAndSaveBank} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Select Clearing Bank
                </label>
                <select
                  value={selectedBankCode}
                  onChange={async (e) => {
                    const code = e.target.value;
                    setSelectedBankCode(code);
                    if (accountNumber.length === 10 && code) {
                      setIsResolving(true);
                      try {
                        const res = await fetch('/api/paystack/resolve-account', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ accountNumber, bankCode: code }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          if (data.accountName) setAccountName(data.accountName);
                        }
                      } catch {}
                      setIsResolving(false);
                    }
                  }}
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-transparent dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="">Select clearing bank...</option>
                  {banksList.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  10-Digit NUBAN Account Number
                </label>
                <input
                  type="text"
                  maxLength={10}
                  required
                  value={accountNumber}
                  onChange={async (e) => {
                    const num = e.target.value.replace(/\D/g, '');
                    setAccountNumber(num);
                    if (num.length === 10 && selectedBankCode) {
                      setIsResolving(true);
                      try {
                        const res = await fetch('/api/paystack/resolve-account', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ accountNumber: num, bankCode: selectedBankCode }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          if (data.accountName) {
                            setAccountName(data.accountName);
                          }
                        }
                      } catch {}
                      setIsResolving(false);
                    }
                  }}
                  placeholder="0123456789"
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-transparent dark:border-zinc-700 rounded-xl text-xs font-mono text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Verified Account Holder / Registered Business Name
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Auto-resolved from Paystack"
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-transparent dark:border-zinc-700 rounded-xl text-xs font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {bankModalError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[11px] text-red-600 dark:text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{bankModalError}</span>
                </div>
              )}

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Account will receive weekly automated Paystack transfers.</span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBankModalOpen(false)}
                  className="flex-1 h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolving || accountNumber.length < 10}
                  className="flex-1 h-10 rounded-xl bg-zinc-950 dark:bg-emerald-500 hover:bg-zinc-800 dark:hover:bg-emerald-400 disabled:opacity-50 text-white dark:text-black text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isResolving ? 'Verifying...' : 'Save & Confirm Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: FULL TERMS & OPERATOR AGREEMENT */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                  Venue Operator Terms &amp; Standard Agreement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                <strong>1. Revenue Split &amp; Platform Clearance:</strong> The Venue agrees to host QueMyDJ as an authorized music request coordination provider. All request fees are split pursuant to the configured agreement (standard 20% Venue / 70% Resident DJ / 10% Platform) and routed via Paystack Dedicated Subaccounts.
              </p>
              <p>
                <strong>2. Unplayed Track Guarantee:</strong> Any guest request declined by the DJ or unplayed before session closure is automatically refunded. The Venue does not accrue earnings on refunded requests.
              </p>
              <p>
                <strong>3. Automated Settlement:</strong> Accrued venue earnings are automatically transferred directly to the verified settlement bank account every Monday at 06:00 AM WAT.
              </p>
              <p>
                <strong>4. Creative Autonomy:</strong> The Resident DJ retains full editorial autonomy to reject off-vibe submissions without penalty.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full h-10 rounded-xl bg-zinc-950 dark:bg-emerald-500 hover:bg-zinc-800 dark:hover:bg-emerald-400 text-white dark:text-black text-xs font-bold transition-colors cursor-pointer"
            >
              Close &amp; Accept
            </button>
          </div>
        </div>
      )}

      {/* REGISTER / ONBOARD RESIDENT DJ MODAL */}
      {showRegisterDjModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Register Resident DJ</h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Add DJ to {managedVenue.name || 'your venue'} roster</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterDjModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setRegisterDjError(null);
                if (!newDjName.trim()) {
                  setRegisterDjError('DJ stage name is required.');
                  return;
                }
                if (!newDjEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newDjEmail.trim())) {
                  setRegisterDjError('Please enter a valid DJ email address to send their invite.');
                  return;
                }

                const availablePool = Math.max(0, 100 - platformCommissionPct);
                if (newDjVenueShare < 0 || newDjVenueShare > availablePool) {
                  setRegisterDjError(
                    `Club share must be between 0% and ${availablePool}% (Platform retains ${platformCommissionPct}%).`
                  );
                  return;
                }

                setIsRegisteringDj(true);
                try {
                  const res = await fetch('/api/venue/invite-dj', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      venueId: managedVenue.id,
                      venueName: managedVenue.name || 'Live Venue',
                      venueCity: managedVenue.city || 'Lagos',
                      venueAddress: managedVenue.address || 'Main Lounge',
                      venueOwnerEmail: managedVenue.email,
                      djName: newDjName.trim(),
                      djHandle: newDjHandle.trim(),
                      djEmail: newDjEmail.trim().toLowerCase(),
                      djPhone: newDjPhone.trim(),
                      basePrice: Number(newDjBasePrice) || 5000,
                      venueSharePercent: Number(newDjVenueShare),
                      genres: newDjGenres
                        .split(',')
                        .map((g: string) => g.trim())
                        .filter(Boolean),
                    }),
                  });

                  const data = await res.json().catch(() => ({}));
                  if (!res.ok) {
                    setRegisterDjError(data?.error || 'Could not register and invite DJ.');
                    return;
                  }

                  if (data?.split) {
                    setAuthedVenue((prev) =>
                      prev
                        ? {
                            ...prev,
                            commissionSplit: {
                              venuePercentage: data.split.venuePercentage,
                              djPercentage: data.split.djPercentage,
                              platformPercentage: data.split.platformPercentage,
                            },
                          }
                        : prev
                    );
                  }

                  await refreshDjs();

                  const splitNote = data?.split
                    ? ` (${data.split.venuePercentage}% Club / ${data.split.djPercentage}% DJ)`
                    : '';
                  setDjSuccessNotice(
                    `${newDjName.trim()} invited! Password-setup magic link sent to ${newDjEmail.trim().toLowerCase()}${splitNote}.`
                  );
                  setShowRegisterDjModal(false);
                  setNewDjName('');
                  setNewDjHandle('');
                  setNewDjEmail('');
                  setNewDjPhone('');
                } catch {
                  setRegisterDjError('Network error while inviting DJ. Please try again.');
                } finally {
                  setIsRegisteringDj(false);
                }
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  DJ Stage Name
                </label>
                <input
                  type="text"
                  required
                  value={newDjName}
                  onChange={(e) => {
                    setNewDjName(e.target.value);
                    if (!newDjHandle) {
                      setNewDjHandle(`@dj${e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')}`);
                    }
                  }}
                  placeholder="e.g. DJ Spinall, DJ Kaywise"
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Handle
                  </label>
                  <input
                    type="text"
                    value={newDjHandle}
                    onChange={(e) => setNewDjHandle(e.target.value)}
                    placeholder="@djname"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Base Song Rate (₦)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="500"
                    required
                    value={newDjBasePrice}
                    onChange={(e) => setNewDjBasePrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-mono text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    DJ Contact / Invite Email <span className="text-emerald-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-3.5" />
                    <input
                      type="email"
                      required
                      value={newDjEmail}
                      onChange={(e) => setNewDjEmail(e.target.value)}
                      placeholder="dj@email.com"
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    DJ Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newDjPhone}
                    onChange={(e) => setNewDjPhone(e.target.value)}
                    placeholder="e.g. +234 803 000 0000"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* VENUE / DJ 70% COMMISSION SPLIT CONTROL */}
              {(() => {
                const availablePool = Math.max(0, 100 - platformCommissionPct);
                const clampedClub = Math.min(availablePool, Math.max(0, Number(newDjVenueShare) || 0));
                const computedDj = Math.max(0, availablePool - clampedClub);
                return (
                  <div className="p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">
                        Commission Split ({availablePool}% Venue + DJ Pool)
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                        Platform: {platformCommissionPct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min={0}
                        max={availablePool}
                        step={1}
                        value={clampedClub}
                        onChange={(e) => setNewDjVenueShare(Number(e.target.value))}
                        className="flex-1 accent-emerald-600 cursor-pointer"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={availablePool}
                          step={1}
                          value={clampedClub}
                          onChange={(e) => {
                            const val = Math.min(
                              availablePool,
                              Math.max(0, Number(e.target.value) || 0)
                            );
                            setNewDjVenueShare(val);
                          }}
                          className="w-14 h-8 px-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-mono font-bold text-center text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-bold text-zinc-500">%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px] font-mono pt-1">
                      <div className="py-1 px-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200/60 dark:border-emerald-800/60 font-bold text-emerald-700 dark:text-emerald-300">
                        Club: {clampedClub}%
                      </div>
                      <div className="py-1 px-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 font-bold text-zinc-800 dark:text-zinc-200">
                        DJ: {computedDj}%
                      </div>
                      <div className="py-1 px-1.5 rounded-lg bg-zinc-100/80 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400">
                        QueMyDJ: {platformCommissionPct}%
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Music Genres
                </label>
                <input
                  type="text"
                  value={newDjGenres}
                  onChange={(e) => setNewDjGenres(e.target.value)}
                  placeholder="Afrobeats, Amapiano, Hip-Hop"
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {registerDjError && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[11px] text-red-600 dark:text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{registerDjError}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isRegisteringDj || !newDjName.trim() || !newDjEmail.trim()}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#27382b] to-[#1e2c21] hover:from-[#314535] hover:to-[#27382b] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-[#445d49]/80 shadow-[0_4px_16px_rgba(30,44,33,0.35)]"
                >
                  <UserPlus className="w-4 h-4 text-emerald-300" />
                  <span>{isRegisteringDj ? 'Inviting & Activating DJ...' : 'Confirm & Invite DJ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. BOTTOM NAVIGATION BAR (Standalone Venue Navigation: Revenue, DJs, Settlement, Profile) */}
      <footer className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-white/95 dark:bg-[#0c0d10]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-zinc-800 h-16 px-4 flex items-center justify-around z-30">
        <button
          data-tour="venue-tab-revenue"
          onClick={() => setActiveTab('revenue')}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'revenue' ? 'text-zinc-950 dark:text-white' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
          }`}
        >
          <NairaIcon className="w-5 h-5" />
          <span>Revenue</span>
        </button>

        <button
          data-tour="venue-tab-djs"
          onClick={() => setActiveTab('djs')}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'djs' ? 'text-zinc-950 dark:text-white' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
          }`}
        >
          <Headphones className="w-5 h-5" />
          <span>Resident DJs</span>
        </button>

        <button
          data-tour="venue-tab-settlement"
          onClick={() => setActiveTab('settlement')}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'settlement' ? 'text-zinc-950 dark:text-white' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
          }`}
        >
          <Landmark className="w-5 h-5" />
          <span>Settlement</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'settings' ? 'text-zinc-950 dark:text-white' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Profile</span>
        </button>
      </footer>
      <VenueVoiceTour venueId={managedVenue.id} />
    </div>
  );
}
