'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCueApp } from '@/context/CueAppContext';
import { getSupabaseClient } from '@/services/supabaseClient';
import { AgentVoiceTour } from '@/components/agent/AgentVoiceTour';
import {
  Users,
  Award,
  Wallet,
  UserPlus,
  Sun,
  Moon,
  Power,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Search,
  Sparkles,
  Calendar,
  DollarSign,
  ChevronRight,
  History,
  User,
  Building,
  CreditCard,
  Share2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

type AgentTab = 'djs' | 'earnings' | 'payouts' | 'profile';

interface ReferralDisplayItem {
  id: string;
  djId: string;
  djName?: string;
  djHandle?: string;
  djAvatar?: string;
  bountyAmount: number;
  platformEarningsThreshold: number;
  platformEarningsAccumulated: number;
  djGrossEarningsAccumulated: number;
  bountyStatus: 'locked' | 'unlocked' | 'paid';
  progressPercent: number;
  city?: string;
}

interface PolicyData {
  defaultBountyAmount: number;
  defaultQualificationThreshold: number;
  defaultRevSharePercent: number;
}

interface AgentProfileData {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  agentCode: string;
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
  };
  metrics: {
    totalDjsOnboarded: number;
    totalDjsActivated: number;
    lockedBountyBalance: number;
    availablePayoutBalance: number;
    lifetimeEarnings: number;
  };
}

function AgentDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams ? (searchParams.get('tab') as AgentTab | null) : null;
  const { themeMode, toggleThemeMode } = useCueApp();

  const [activeTab, setActiveTab] = useState<AgentTab>(tabParam || 'djs');

  useEffect(() => {
    if (tabParam && (tabParam === 'djs' || tabParam === 'earnings' || tabParam === 'payouts' || tabParam === 'profile')) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);
  const [loading, setLoading] = useState(true);
  const [agentData, setAgentData] = useState<AgentProfileData | null>(null);
  const [policy, setPolicy] = useState<PolicyData>({
    defaultBountyAmount: 3000,
    defaultQualificationThreshold: 6000,
    defaultRevSharePercent: 20,
  });
  const [referrals, setReferrals] = useState<ReferralDisplayItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Onboard modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [onboardDjName, setOnboardDjName] = useState('');
  const [onboardPhone, setOnboardPhone] = useState('');
  const [onboardEmail, setOnboardEmail] = useState('');
  const [onboardCity, setOnboardCity] = useState('Lagos');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    djName: string;
    handle: string;
    passcode: string;
    cueUrl: string;
    phone: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Bank details form state in Profile tab
  const [bankNameInput, setBankNameInput] = useState('');
  const [accountNumberInput, setAccountNumberInput] = useState('');
  const [accountNameInput, setAccountNameInput] = useState('');
  const [isSavingBank, setIsSavingBank] = useState(false);
  const [bankSaveSuccess, setBankSaveSuccess] = useState(false);
  const [bankSaveError, setBankSaveError] = useState('');

  const fetchAgentStats = async () => {
    try {
      setLoading(true);

      // Determine active agent ID from Supabase Auth session or fallback
      let activeAgentId = 'agent-001';
      let sessionName: string | null = null;
      let sessionEmail: string | null = null;

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          activeAgentId = session.user.id;
          sessionName = session.user.user_metadata?.name || null;
          sessionEmail = session.user.email || null;
        }
      }

      const res = await fetch(`/api/agent/stats?agentId=${encodeURIComponent(activeAgentId)}`);
      const data = await res.json();
      if (data.success && data.agent) {
        setAgentData(data.agent);
        if (data.agent.bankDetails) {
          setBankNameInput(data.agent.bankDetails.bankName || '');
          setAccountNumberInput(data.agent.bankDetails.accountNumber || '');
          setAccountNameInput(data.agent.bankDetails.accountName || '');
        }
        if (data.policy) {
          setPolicy(data.policy);
        }
        setReferrals(data.referrals || []);
      } else {
        // Newly registered agent initial zero-state fallback
        const codeSuffix = activeAgentId.slice(0, 4).toUpperCase();
        setAgentData({
          id: activeAgentId,
          fullName: sessionName || 'Field Officer',
          email: sessionEmail || '',
          phone: '',
          agentCode: `QMA-${codeSuffix}`,
          metrics: {
            totalDjsOnboarded: 0,
            totalDjsActivated: 0,
            lockedBountyBalance: 0,
            availablePayoutBalance: 0,
            lifetimeEarnings: 0,
          },
        });
        setReferrals([]);
      }
    } catch (err) {
      console.warn('Failed to load agent stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentStats();
  }, []);

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardDjName || !onboardPhone || !onboardEmail) return;

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/agent/onboard-dj', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agentData?.id || 'agent-001',
          djName: onboardDjName,
          phone: onboardPhone,
          email: onboardEmail,
          city: onboardCity,
          customBountyAmount: policy.defaultBountyAmount,
          customPlatformThreshold: policy.defaultQualificationThreshold,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setSuccessInfo({
          djName: json.dj.name,
          handle: json.dj.handle,
          passcode: json.dj.temporaryPasscode,
          cueUrl: json.dj.cueUrl,
          phone: onboardPhone,
        });
        // Refresh roster
        fetchAgentStats();
      } else {
        alert(json.error || 'Failed to onboard DJ');
      }
    } catch (err) {
      console.error(err);
      alert('Error onboarding DJ');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyCredentialSheet = () => {
    if (!successInfo) return;
    const text = `🎧 Welcome ${successInfo.djName} to Q My DJ!\nYour live booth is active:\n🔗 Live Link: ${successInfo.cueUrl}\n🔑 Booth Passcode: ${successInfo.passcode}\nSign in to manage your live queue & cash out tips!`;
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentData?.id) return;
    setIsSavingBank(true);
    setBankSaveError('');
    setBankSaveSuccess(false);

    try {
      const res = await fetch('/api/agent/bank-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agentData.id,
          bankName: bankNameInput,
          accountNumber: accountNumberInput,
          accountName: accountNameInput,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBankSaveSuccess(true);
        setAgentData((prev) =>
          prev
            ? {
                ...prev,
                bankDetails: {
                  bankName: bankNameInput,
                  accountNumber: accountNumberInput,
                  accountName: accountNameInput,
                },
              }
            : null
        );
        setTimeout(() => setBankSaveSuccess(false), 3000);
      } else {
        setBankSaveError(data.error || 'Failed to update bank details');
      }
    } catch (err) {
      console.error(err);
      setBankSaveError('Network error saving bank details');
    } finally {
      setIsSavingBank(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
  };

  const heroBgImage =
    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1600&auto=format&fit=crop';

  const filteredReferrals = referrals.filter((r) =>
    (r.djName || r.djId).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalDjs = agentData?.metrics.totalDjsOnboarded ?? 0;
  const activatedDjs = agentData?.metrics.totalDjsActivated ?? 0;
  const availablePayout = agentData?.metrics.availablePayoutBalance ?? 0;
  const lockedBounty = agentData?.metrics.lockedBountyBalance ?? 0;

  return (
    <div className="min-h-[100dvh] bg-[var(--dj-bg-main)] text-[var(--dj-text-primary)] flex flex-col font-sans antialiased transition-colors">
      {/* 1. HEADER (Matches DJ Workstation Header) */}
      <header className="h-14 px-3 sm:px-6 bg-[var(--dj-bg-header)] border-b border-[var(--dj-border)] flex items-center justify-between gap-2 sm:gap-3 sticky top-0 z-30">
        {/* Left: Brand & Portal Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="relative w-7 h-7 rounded-full overflow-hidden border border-[var(--dj-border)] bg-zinc-950 flex items-center justify-center shrink-0">
              <Image
                src="/brand-logo-transparent.png"
                alt="QueMyDJ"
                width={28}
                height={28}
                className="object-contain p-0.5"
              />
            </div>
            <span className="font-semibold text-[14px] sm:text-[15px] tracking-[-0.02em] text-[var(--dj-text-primary)] shrink-0">
              QueMyDJ
            </span>
          </Link>

          <span className="hidden md:block h-4 w-px bg-[var(--dj-border)] shrink-0" />

          <span className="hidden md:inline text-[13px] font-medium text-[var(--dj-text-secondary)] truncate">
            Field Officer Portal · {agentData?.agentCode || 'QMA-001'}
          </span>
        </div>

        {/* Right: Theme & Account */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-lg hover:bg-[var(--dj-bg-control)] text-[var(--dj-text-secondary)] hover:text-[var(--dj-text-primary)] border border-[var(--dj-border)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {themeMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => router.push('/login')}
            aria-label="Sign out"
            title="Sign out"
            className="w-8 h-8 rounded-lg hover:bg-rose-500/10 text-[var(--dj-text-secondary)] hover:text-rose-500 border border-[var(--dj-border)] hover:border-rose-500/30 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 2. MATCHING EDITORIAL HERO BANNER (1:1 Square Poster Layout) */}
      <section className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-4 flex justify-center">
        <div className="relative w-full max-w-[380px] aspect-square rounded-2xl overflow-hidden border border-[var(--dj-border)] bg-zinc-950 text-white flex flex-col justify-between p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          {/* Atmospheric background */}
          <div
            className="absolute inset-0 bg-cover bg-center scale-105"
            style={{ backgroundImage: `url('${heroBgImage}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/70 via-zinc-950/30 to-zinc-950/95" />

          {/* Top Bar: Agent Badge & Onboard Action */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-zinc-950/70 backdrop-blur-md border border-white/15 text-[11px] font-mono uppercase tracking-wider text-zinc-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Certified Field Officer</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setSuccessInfo(null);
                setIsModalOpen(true);
              }}
              className="h-8 px-3 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 text-[12px] font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register DJ</span>
            </button>
          </div>

          {/* Bottom Anchor: Officer Identity & Monthly Commission Metrics */}
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/25 shrink-0 bg-zinc-900 flex items-center justify-center">
                <Users className="w-6 h-6 text-zinc-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-300 truncate">
                  {agentData?.agentCode || 'LAG-AGY-01'} · Month-End Payroll
                </div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-white leading-tight truncate mt-0.5">
                  {agentData?.fullName || 'Field Officer'}
                </h1>
                <p className="text-[12px] text-zinc-300 truncate mt-0.5">
                  Performance bounties · Monthly recurring payout
                </p>
              </div>
            </div>

            {/* 3 Metrics Columns */}
            <div className="grid grid-cols-3 pt-3.5 border-t border-white/15">
              <div>
                <div className="text-[11px] text-zinc-400">Roster</div>
                <div className="text-[17px] font-semibold font-mono tabular-nums text-white mt-0.5">
                  {totalDjs} DJs
                </div>
              </div>
              <div className="border-l border-white/15 pl-4">
                <div className="text-[11px] text-zinc-400">Active (Earned)</div>
                <div className="text-[17px] font-semibold font-mono tabular-nums text-white mt-0.5">
                  {activatedDjs}
                </div>
              </div>
              <div className="border-l border-white/15 pl-4">
                <div className="text-[11px] text-zinc-400">Available</div>
                <div className="text-[17px] font-semibold font-mono tabular-nums text-emerald-400 mt-0.5">
                  ₦{availablePayout.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. NAVIGATION BAR */}
      <div className="bg-[var(--dj-bg-header)] border-y border-[var(--dj-border)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <nav aria-label="Agent views" className="flex items-center gap-2 sm:gap-6 overflow-x-auto scrollbar-none -mb-px">
            <button
              type="button"
              onClick={() => setActiveTab('djs')}
              className={`py-3 text-[12px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 sm:gap-2 cursor-pointer border-b-2 ${
                activeTab === 'djs'
                  ? 'border-[var(--dj-text-primary)] text-[var(--dj-text-primary)]'
                  : 'border-transparent text-[var(--dj-text-muted)] hover:text-[var(--dj-text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>DJs Roster</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono tabular-nums leading-none bg-[var(--dj-bg-control)]">
                {totalDjs}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('earnings')}
              className={`py-3 text-[12px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 sm:gap-2 cursor-pointer border-b-2 ${
                activeTab === 'earnings'
                  ? 'border-[var(--dj-text-primary)] text-[var(--dj-text-primary)]'
                  : 'border-transparent text-[var(--dj-text-muted)] hover:text-[var(--dj-text-primary)]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Milestones</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payouts')}
              className={`py-3 text-[12px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 sm:gap-2 cursor-pointer border-b-2 ${
                activeTab === 'payouts'
                  ? 'border-[var(--dj-text-primary)] text-[var(--dj-text-primary)]'
                  : 'border-transparent text-[var(--dj-text-muted)] hover:text-[var(--dj-text-primary)]'
              }`}
            >
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Monthly Settlement</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`py-3 text-[12px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 sm:gap-2 cursor-pointer border-b-2 ${
                activeTab === 'profile'
                  ? 'border-[var(--dj-text-primary)] text-[var(--dj-text-primary)]'
                  : 'border-transparent text-[var(--dj-text-muted)] hover:text-[var(--dj-text-primary)]'
              }`}
            >
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Profile</span>
            </button>
          </nav>
        </div>
      </div>

      {/* 4. MAIN CONTENT AREA */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {/* Tab 1: DJ Roster */}
        {activeTab === 'djs' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search DJ name or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] text-[var(--dj-text-primary)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="text-xs text-[var(--dj-text-secondary)]">
                Showing <span className="font-semibold">{filteredReferrals.length}</span> assigned DJs
              </div>
            </div>

            {filteredReferrals.length === 0 ? (
              <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                  <UserPlus className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold">No DJs in your roster yet</h3>
                <p className="text-xs text-[var(--dj-text-secondary)] max-w-sm mx-auto">
                  Go out to your local clubs or lounges and onboard your first resident DJ. You will earn an onboarding bounty plus recurring cuts from platform fees!
                </p>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold hover:bg-emerald-600 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Onboard First DJ</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredReferrals.map((r) => {
                  const isUnlocked = r.bountyStatus === 'unlocked' || r.bountyStatus === 'paid';
                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-4 flex flex-col justify-between space-y-4 hover:border-zinc-500/30 transition-all shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-zinc-900 border border-[var(--dj-border)] flex items-center justify-center font-bold text-xs text-white">
                            🎧
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[var(--dj-text-primary)]">
                              {r.djName || r.djId}
                            </h4>
                            <p className="text-[11px] text-[var(--dj-text-secondary)]">
                              Bounty: ₦{r.bountyAmount.toLocaleString()} · Recurring active
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold ${
                            isUnlocked
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {isUnlocked ? 'Unlocked' : 'In Progress'}
                        </span>
                      </div>

                      {/* Milestone Progress Bar */}
                      <div className="space-y-1.5 bg-[var(--dj-bg-control)] p-3 rounded-xl">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[var(--dj-text-secondary)]">Activation Progress</span>
                          <span className="font-mono font-bold">
                            ₦{r.platformEarningsAccumulated.toLocaleString()} / ₦
                            {r.platformEarningsThreshold.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[var(--dj-border)] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isUnlocked ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${r.progressPercent}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-[var(--dj-text-muted)]">
                          {isUnlocked
                            ? `✅ DJ activation target achieved. ₦${r.bountyAmount.toLocaleString()} bounty released for monthly payout!`
                            : `DJ is active. Bounty unlocks once DJ reaches the target qualification volume.`}
                        </p>
                      </div>

                      {/* Field Officer Support Buttons */}
                      <div className="flex items-center justify-between pt-1 border-t border-[var(--dj-border)] text-xs">
                        <span className="text-[11px] text-[var(--dj-text-secondary)]">Field Action</span>
                        <div className="flex items-center gap-2">
                          <a
                            href={`https://wa.me/?text=Hey%20DJ,%20remember%20to%20set%20up%20your%20Q%20My%20DJ%20booth%20tonight!`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border border-[var(--dj-border)] hover:bg-[var(--dj-bg-control)] text-emerald-400 flex items-center gap-1 text-[11px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Milestone & Earnings Breakdown */}
        {activeTab === 'earnings' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-5 space-y-1.5">
                <div className="text-xs text-[var(--dj-text-secondary)]">Available For Payout</div>
                <div className="text-2xl font-bold font-mono text-emerald-400">
                  ₦{availablePayout.toLocaleString()}
                </div>
                <p className="text-[11px] text-[var(--dj-text-muted)]">
                  Unlocked bounties + recurring platform revenue cuts.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-5 space-y-1.5">
                <div className="text-xs text-[var(--dj-text-secondary)]">Locked in Escrow</div>
                <div className="text-2xl font-bold font-mono text-amber-400">
                  ₦{lockedBounty.toLocaleString()}
                </div>
                <p className="text-[11px] text-[var(--dj-text-muted)]">
                  Awaiting DJs to reach the activation threshold.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-5 space-y-1.5">
                <div className="text-xs text-[var(--dj-text-secondary)]">Lifetime Agent Earnings</div>
                <div className="text-2xl font-bold font-mono text-[var(--dj-text-primary)]">
                  ₦{(agentData?.metrics.lifetimeEarnings ?? 0).toLocaleString()}
                </div>
                <p className="text-[11px] text-[var(--dj-text-muted)]">
                  Total lifetime income generated via Q My DJ.
                </p>
              </div>
            </div>

            {/* Financial Rule Explainer Box */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                How Field Officer Earnings Work
              </h4>
              <p className="text-xs text-[var(--dj-text-secondary)] leading-relaxed">
                As a certified Field Officer, you earn two ways for every DJ you recruit:
              </p>
              <ul className="text-xs text-[var(--dj-text-secondary)] space-y-1.5 pl-3 list-disc">
                <li>
                  <strong>₦{policy.defaultBountyAmount.toLocaleString()} Onboarding Bounty:</strong> Earn a flat ₦{policy.defaultBountyAmount.toLocaleString()} bonus for each DJ you onboard once they complete their activation target on the platform.
                </li>
                <li>
                  <strong>Recurring Performance Commission:</strong> Continue earning recurring commissions every time your onboarded DJs play live sets and receive crowd song requests.
                </li>
                <li>
                  <strong>Monthly Salary Payout:</strong> All accumulated bounties and commissions are bundled and paid out directly to your registered bank account on the last day of each month.
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Tab 3: Monthly Settlement / Payouts */}
        {activeTab === 'payouts' && (
          <div className="space-y-6">
            {/* Account & Settlement Summary Card */}
            <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">Month-End Payroll Details</h3>
                  <p className="text-xs text-[var(--dj-text-secondary)]">
                    Disbursed directly to your verified Nigerian bank account via Paystack Transfers.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Active Settlement
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-[var(--dj-bg-control)] space-y-1">
                  <div className="text-[11px] text-[var(--dj-text-secondary)]">Settlement Bank</div>
                  <div className="text-sm font-semibold">
                    {agentData?.bankDetails?.bankName || (
                      <span className="text-amber-400 font-normal text-xs">Pending Bank Verification</span>
                    )}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--dj-bg-control)] space-y-1">
                  <div className="text-[11px] text-[var(--dj-text-secondary)]">Account Number</div>
                  <div className="text-sm font-mono font-semibold">
                    {agentData?.bankDetails?.accountNumber || (
                      <span className="text-zinc-500 font-normal text-xs">—</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Month Active Cycle Card */}
              <div className="p-4 rounded-xl border border-[var(--dj-border)] bg-[var(--dj-bg-card-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">Upcoming Month-End Disbursal</div>
                    <div className="text-[11px] text-[var(--dj-text-secondary)]">
                      Batched settlement runs automatically on the last day of each month.
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[var(--dj-text-muted)]">Net Disbursal</div>
                    <div className="text-base font-bold font-mono text-emerald-400">
                      ₦{availablePayout.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Sub-breakdown for Current Month */}
                <div className="pt-3 border-t border-[var(--dj-border)] grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-[var(--dj-text-muted)] block">Unlocked Bounties</span>
                    <span className="font-mono font-semibold text-[var(--dj-text-primary)]">
                      ₦{((agentData?.metrics.totalDjsActivated ?? 0) * policy.defaultBountyAmount).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--dj-text-muted)] block">Platform Cut Rev-Share</span>
                    <span className="font-mono font-semibold text-[var(--dj-text-primary)]">
                      ₦{Math.max(0, availablePayout - ((agentData?.metrics.totalDjsActivated ?? 0) * policy.defaultBountyAmount)).toLocaleString()}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-[var(--dj-text-muted)] block">Pay Date</span>
                    <span className="font-mono font-semibold text-emerald-400">30th of this Month</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Earnings History & Breakdown */}
            <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-bold">Monthly Earnings Breakdown</h3>
                </div>
                <span className="text-xs text-[var(--dj-text-secondary)]">Past & Projected Cycles</span>
              </div>

              {/* Table / List of Cycles */}
              <div className="space-y-2.5">
                {/* Active Month (In Progress) */}
                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--dj-text-primary)]">November 2026 (Current Cycle)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-semibold">
                        {availablePayout > 0 ? 'Accumulating' : 'Active Cycle'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--dj-text-secondary)]">
                      {agentData?.metrics.totalDjsActivated ?? 0} activated DJs · ₦{lockedBounty.toLocaleString()} still locked in escrow
                    </p>
                  </div>
                  <div className="flex items-center sm:text-right gap-4 sm:gap-6 justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-[var(--dj-border)]">
                    <div>
                      <div className="text-[10px] text-[var(--dj-text-muted)]">Projected Salary</div>
                      <div className="text-sm font-bold font-mono text-emerald-400">
                        ₦{availablePayout.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Performance Tip */}
            <div className="p-3 rounded-xl bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)] flex items-start gap-2.5 text-[11px] text-[var(--dj-text-secondary)]">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong>Monthly Salary Payout Tip:</strong> Disbursals are bundled and sent as a single salary payment on the final day of each calendar month directly into your bank account.
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: Agent Profile & Settlement Setup */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            {/* Officer Identity & Field Credentials */}
            <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 text-2xl font-bold">
                    {(agentData?.fullName || 'FO').charAt(0)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold tracking-tight text-[var(--dj-text-primary)]">
                        {agentData?.fullName || 'Field Officer'}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <ShieldCheck className="w-3 h-3" />
                        Certified Agent
                      </span>
                    </div>
                    <p className="text-xs text-[var(--dj-text-secondary)]">
                      {agentData?.email} · {agentData?.phone || 'No phone provided'}
                    </p>
                  </div>
                </div>

                <div className="bg-[var(--dj-bg-control)] px-4 py-2.5 rounded-xl border border-[var(--dj-border)] flex items-center justify-between sm:justify-end gap-3">
                  <div>
                    <span className="text-[10px] text-[var(--dj-text-muted)] block uppercase tracking-wider font-semibold">Field Agent ID</span>
                    <span className="font-mono font-bold text-sm text-emerald-400">{agentData?.agentCode || 'LAG-AGY-01'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (agentData?.agentCode) {
                        navigator.clipboard.writeText(agentData.agentCode);
                        setCopiedInvite(true);
                        setTimeout(() => setCopiedInvite(false), 2000);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-[var(--dj-bg-card)] hover:bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)] text-zinc-400 hover:text-white"
                    title="Copy Agent Code"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Quick Policy summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--dj-border)]">
                <div className="p-3 rounded-xl bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)]">
                  <span className="text-[10px] text-[var(--dj-text-muted)] block">Activation Bounty</span>
                  <span className="text-sm font-bold font-mono text-[var(--dj-text-primary)]">₦{policy.defaultBountyAmount.toLocaleString()}</span>
                  <span className="text-[10px] text-[var(--dj-text-secondary)] block mt-0.5">Per verified resident DJ</span>
                </div>
                <div className="p-3 rounded-xl bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)]">
                  <span className="text-[10px] text-[var(--dj-text-muted)] block">Monthly Rev-Share</span>
                  <span className="text-sm font-bold font-mono text-emerald-400">{policy.defaultRevSharePercent}%</span>
                  <span className="text-[10px] text-[var(--dj-text-secondary)] block mt-0.5">Of platform commission</span>
                </div>
                <div className="p-3 rounded-xl bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)]">
                  <span className="text-[10px] text-[var(--dj-text-muted)] block">Settlement Schedule</span>
                  <span className="text-sm font-bold text-[var(--dj-text-primary)]">Month-End Batched</span>
                  <span className="text-[10px] text-[var(--dj-text-secondary)] block mt-0.5">Direct Paystack transfer</span>
                </div>
              </div>
            </div>

            {/* Verified Settlement Bank Account (Paystack Disbursals) */}
            <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold">Verified Nigerian Bank Settlement</h3>
                </div>
                <span className="text-xs text-[var(--dj-text-secondary)]">Direct Deposit</span>
              </div>

              <p className="text-xs text-[var(--dj-text-secondary)] leading-relaxed">
                Provide your active Nigerian commercial bank account. All unlocked DJ bounties and monthly recurring revenue-shares are batched and disbursed directly to this account on the final day of each calendar month.
              </p>

              <form onSubmit={handleSaveBankDetails} className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--dj-text-primary)]">Select Bank *</label>
                    <select
                      required
                      value={bankNameInput}
                      onChange={(e) => setBankNameInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] text-[var(--dj-text-primary)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="">Select your bank</option>
                      <option value="Guaranty Trust Bank">Guaranty Trust Bank (GTBank)</option>
                      <option value="Access Bank">Access Bank</option>
                      <option value="Zenith Bank">Zenith Bank</option>
                      <option value="First Bank of Nigeria">First Bank of Nigeria</option>
                      <option value="United Bank for Africa">United Bank for Africa (UBA)</option>
                      <option value="Stanbic IBTC Bank">Stanbic IBTC Bank</option>
                      <option value="Kuda Bank">Kuda Bank (Microfinance)</option>
                      <option value="OPay">OPay Digital Services</option>
                      <option value="Palmpay">Palmpay</option>
                      <option value="Moniepoint">Moniepoint MFB</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--dj-text-primary)]">10-Digit NUBAN Account Number *</label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      placeholder="e.g. 0123456789"
                      value={accountNumberInput}
                      onChange={(e) => setAccountNumberInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] text-[var(--dj-text-primary)] font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                    </input>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-[var(--dj-text-primary)]">Verified Account Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Account holder name as registered with bank"
                      value={accountNameInput}
                      onChange={(e) => setAccountNameInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] text-[var(--dj-text-primary)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {bankSaveError && (
                  <p className="text-xs text-rose-500 font-medium">{bankSaveError}</p>
                )}
                {bankSaveSuccess && (
                  <p className="text-xs text-emerald-400 font-medium">✓ Settlement bank details successfully updated!</p>
                )}

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={isSavingBank}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold text-xs transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    {isSavingBank ? 'Saving...' : 'Save Settlement Account'}
                  </button>
                </div>
              </form>
            </div>

            {/* Recruitment Pitch & DJ Invitation Tools */}
            <div className="rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold">DJ Recruitment & WhatsApp Pitch Kit</h3>
              </div>
              <p className="text-xs text-[var(--dj-text-secondary)]">
                Recruit resident and club DJs into your portfolio using your dedicated officer referral link or one-tap WhatsApp pitch.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* Recruitment Link */}
                <div className="p-4 rounded-xl border border-[var(--dj-border)] bg-[var(--dj-bg-card-subtle)] space-y-2">
                  <span className="text-[11px] font-semibold text-[var(--dj-text-primary)] block">Your Referral Link</span>
                  <div className="p-2.5 rounded-lg bg-[var(--dj-bg-control)] text-xs font-mono text-zinc-300 truncate border border-[var(--dj-border)]">
                    https://qmydj.com/join?ref={agentData?.agentCode || 'OFFICER'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `https://qmydj.com/join?ref=${agentData?.agentCode || 'OFFICER'}`;
                      navigator.clipboard.writeText(url);
                      setCopiedInvite(true);
                      setTimeout(() => setCopiedInvite(false), 2000);
                    }}
                    className="w-full py-2 rounded-lg bg-[var(--dj-bg-card)] hover:bg-[var(--dj-bg-header)] border border-[var(--dj-border)] text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedInvite ? 'Copied Link!' : 'Copy Recruitment Link'}</span>
                  </button>
                </div>

                {/* Instant WhatsApp Pitch */}
                <div className="p-4 rounded-xl border border-[var(--dj-border)] bg-[var(--dj-bg-card-subtle)] space-y-2">
                  <span className="text-[11px] font-semibold text-[var(--dj-text-primary)] block">One-Tap WhatsApp Pitch</span>
                  <p className="text-[11px] text-[var(--dj-text-secondary)]">
                    Share a pre-formatted message directly to DJs explaining live crowd tipping and request management.
                  </p>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Hey DJ! 🎧 Check out QueMyDJ — it lets guests at your club tip you and send music requests directly from their phones to your booth. Create your free booth here: https://qmydj.com/join?ref=${agentData?.agentCode || 'OFFICER'}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Send Pitch via WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Field Support & Session Sign Out */}
            <div className="p-4 rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-bold text-[var(--dj-text-primary)]">QueMyDJ Field Operations Desk</span>
                <p className="text-[11px] text-[var(--dj-text-secondary)]">
                  Need assistance with DJ payouts, club verification, or custom promotional banners?
                </p>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href="https://wa.me/2348000000000?text=Hello%20QueMyDJ%20Field%20Ops,%20I%20am%20an%20active%20agent%20seeking%20support"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[var(--dj-bg-control)] hover:bg-[var(--dj-bg-card-subtle)] border border-[var(--dj-border)] text-xs font-medium text-[var(--dj-text-primary)] flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Contact Field Ops</span>
                </a>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 5. ONBOARD DJ MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--dj-border)] bg-[var(--dj-bg-header)] p-6 space-y-5 shadow-2xl text-[var(--dj-text-primary)]">
            {!successInfo ? (
              <>
                <div className="flex items-center justify-between border-b border-[var(--dj-border)] pb-3">
                  <div>
                    <h3 className="text-base font-bold">Onboard New DJ</h3>
                    <p className="text-xs text-[var(--dj-text-secondary)]">
                      Create booth account & generate instant credentials
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="p-1 rounded-lg hover:bg-[var(--dj-bg-control)] text-zinc-400"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleOnboardSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">DJ Stage Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. DJ Spinall"
                      value={onboardDjName}
                      onChange={(e) => setOnboardDjName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">DJ WhatsApp / Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 08012345678"
                      value={onboardPhone}
                      onChange={(e) => setOnboardPhone(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">DJ Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. spinall@gmail.com"
                      value={onboardEmail}
                      onChange={(e) => setOnboardEmail(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Resident City / Club Hub</label>
                    <select
                      value={onboardCity}
                      onChange={(e) => setOnboardCity(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-xs bg-[var(--dj-bg-card)] border border-[var(--dj-border)] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="Lagos">Lagos</option>
                      <option value="Abuja">Abuja</option>
                      <option value="Port Harcourt">Port Harcourt</option>
                      <option value="Ibadan">Ibadan</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs hover:bg-emerald-600 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? 'Provisioning Account...' : 'Create Account & Link Referral'}
                  </button>
                </form>
              </>
            ) : (
              /* Success View - Ready to hand over to DJ */
              <div className="space-y-5 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div>
                  <h3 className="text-lg font-bold">DJ Account Live!</h3>
                  <p className="text-xs text-[var(--dj-text-secondary)]">
                    Share these credentials directly with {successInfo.djName}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[var(--dj-bg-control)] text-left space-y-2.5 text-xs font-mono">
                  <div>
                    <span className="text-[11px] text-[var(--dj-text-muted)]">DJ Handle:</span>
                    <div className="font-bold text-white">@{successInfo.handle}</div>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--dj-text-muted)]">Booth Passcode:</span>
                    <div className="font-bold text-emerald-400 text-base">{successInfo.passcode}</div>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--dj-text-muted)]">Live Cue Link:</span>
                    <div className="truncate text-zinc-300">{successInfo.cueUrl}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={copyCredentialSheet}
                    className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Copied to Clipboard!' : 'Copy DJ Welcome Pack'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setSuccessInfo(null);
                    }}
                    className="w-full py-2 text-xs text-[var(--dj-text-muted)] hover:text-white"
                  >
                    Done & Back to Roster
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <AgentVoiceTour agentId={agentData?.id} />
    </div>
  );
}

export default function AgentDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--dj-bg-root)]" />}>
      <AgentDashboardContent />
    </Suspense>
  );
}
