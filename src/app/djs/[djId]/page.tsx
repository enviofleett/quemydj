'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCueApp } from '@/context/CueAppContext';
import {
  ChevronLeft,
  MapPin,
  Clock,
  Music2,
  DollarSign,
  AlertCircle,
  Radio,
  Share2,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';

export default function DJProfilePage({ params }: { params: Promise<{ djId: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { djs, requests } = useCueApp();

  const dj = djs.find((d) => d.id === resolvedParams.djId) || djs[0];
  const session = dj.liveSession;
  const isAccepting = session?.isAcceptingRequests ?? false;

  // Recent requests played or waiting for this DJ
  const djRequests = requests.filter((r) => r.djId === dj.id);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-2 pb-16 space-y-6">
      {/* Back button */}
      <div className="flex items-center justify-between">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131b26] border border-[#233044] text-xs font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Discover</span>
        </Link>

        <button
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
            alert('DJ Session link copied to clipboard!');
          }}
          className="p-2 rounded-xl bg-[#131b26] border border-[#233044] text-slate-300 hover:text-white"
          title="Share link"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Hero Banner & DJ Identity Card */}
      <div className="relative rounded-3xl overflow-hidden bg-[#101724] border border-[#233044] shadow-2xl">
        <div className="h-44 sm:h-56 w-full relative">
          <img
            src={dj.bannerUrl}
            alt={dj.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101724] via-[#101724]/60 to-black/30" />

          {/* Live Status Pill in Hero */}
          <div className="absolute top-4 left-4">
            {session ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 backdrop-blur-md border border-white/20 text-xs font-bold text-white shadow-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>LIVE SESSION NOW</span>
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-black/80 border border-white/10 text-xs font-semibold text-slate-300">
                Offline / Not Performing
              </span>
            )}
          </div>
        </div>

        {/* Profile Info Overlay */}
        <div className="px-6 pb-6 pt-2 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-4">
            <div className="flex items-end gap-4">
              <img
                src={dj.avatarUrl}
                alt={dj.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-[#101724] object-cover shadow-2xl bg-black"
              />
              <div className="space-y-0.5 pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {dj.name}
                  </h1>
                  <span className="text-xs bg-amber-500/20 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                    ★ {dj.rating}
                  </span>
                </div>
                <div className="text-xs text-slate-400 font-mono">{dj.handle}</div>
              </div>
            </div>

            {/* Quick Action in Header */}
            {session && (
              <div className="self-start sm:self-auto">
                <Link
                  href={isAccepting ? `/request/${session.id}` : '#'}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 ${
                    isAccepting
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-black shadow-emerald-500/25'
                      : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-75'
                  }`}
                  onClick={(e) => {
                    if (!isAccepting) e.preventDefault();
                  }}
                >
                  <Music2 className="w-4 h-4" />
                  <span>{isAccepting ? `Request a Song (₦${session.basePrice.toLocaleString()})` : 'Requests Paused'}</span>
                </Link>
              </div>
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            {dj.bio}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-[#1d293c]">
            <span className="text-xs font-semibold text-slate-400">Genres:</span>
            {dj.genres.map((g) => (
              <span
                key={g}
                className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#182333] text-slate-200 border border-[#27374f]"
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Active Session Details Box */}
      {session ? (
        <div className="rounded-2xl bg-[var(--dj-bg-card)] border border-[var(--dj-border)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--dj-text-primary)]">
                {session.title}
              </h2>
              <p className="text-xs text-[var(--dj-text-muted)] mt-0.5">
                {dj.currentVenue.name} · {dj.currentVenue.city}
                {session.startTime && session.endTime ? ` · ${session.startTime} – ${session.endTime}` : ''}
              </p>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                isAccepting
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {isAccepting ? 'Requests Open' : 'Paused'}
            </span>
          </div>

          <div className="flex items-center justify-between py-3 border-y border-[var(--dj-border)] text-xs">
            <div>
              <span className="text-[11px] text-[var(--dj-text-muted)] block">Base Request</span>
              <span className="text-base font-bold font-mono text-[var(--dj-text-primary)]">
                ₦{session.basePrice.toLocaleString()}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[var(--dj-text-muted)] block">Protection</span>
              <span className="text-xs font-semibold text-emerald-400">
                100% Refunded if Declined
              </span>
            </div>
          </div>

          {session.announcement && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
              {session.announcement}
            </div>
          )}

          {isAccepting ? (
            <Link
              href={`/booth?dj=${encodeURIComponent(dj.id)}`}
              className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <Music2 className="w-4 h-4" />
              <span>Request a Song · ₦{session.basePrice.toLocaleString()}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <p className="text-xs text-[var(--dj-text-muted)] text-center py-2">
              {dj.name} is not taking requests right now. Check back shortly.
            </p>
          )}
        </div>
      ) : (
        <div className="bg-[#111722] border border-[#233044] rounded-2xl p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-slate-500 mx-auto" />
          <h2 className="text-base font-bold text-white">DJ is Currently Offline</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {dj.name} does not have an active live session at this time. Song requests are only allowed during active verified sets.
          </p>
        </div>
      )}

      {/* Live Session Queue Snapshot for Guests */}
      <div className="bg-[#101622] border border-[#233044] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span>Session Queue Activity</span>
            <span className="text-xs text-slate-400 font-normal">
              ({djRequests.length} recent submissions)
            </span>
          </h3>
          <span className="text-[11px] text-slate-400">Updated in real-time</span>
        </div>

        {djRequests.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No requests have been submitted yet. Be the first to start the party!
          </p>
        ) : (
          <div className="space-y-2">
            {djRequests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="p-3 rounded-xl bg-[#151e2b] border border-[#233044] flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={req.song.coverUrl}
                    alt={req.song.title}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{req.song.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{req.song.artist}</div>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                      req.status === 'playing'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                        : req.status === 'accepted'
                        ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                        : req.status === 'played'
                        ? 'bg-slate-700/30 text-slate-400 border-slate-700'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}
                  >
                    {req.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
