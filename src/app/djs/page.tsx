'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useCueApp } from '@/context/CueAppContext';
import {
  Search,
  MapPin,
  Navigation,
  Radio,
  Share2,
  Check,
  ExternalLink,
  Disc3,
} from 'lucide-react';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m away`;
  return `${(meters / 1000).toFixed(1)}km away`;
}

const GENRE_FILTERS = ['All', 'Afrobeats', 'Amapiano', 'Hip-Hop', 'House', 'R&B', 'Reggaeton'];

export default function DjDirectoryPage() {
  const { djs, userLocation, setUserLocation } = useCueApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [liveOnly, setLiveOnly] = useState(false);
  const [sortByNearest, setSortByNearest] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasUserCoords = userCoords !== null;

  const handleEnableNearMe = () => {
    setLocationError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setUserLocation({
          ...userLocation,
          hasPermission: true,
        });
        setSortByNearest(true);
        setLocating(false);
      },
      () => {
        setLocationError('Location permission denied. Enable GPS in your browser or PWA settings.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleShareProfile = async (djId: string, djName: string) => {
    const url = `${window.location.origin}/djs/${djId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${djName} on QueMyDJ`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(djId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const directoryDjs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = djs
      .map((dj) => {
        const djLat = dj.currentVenue?.lat;
        const djLng = dj.currentVenue?.lng;
        const distanceMeters =
          userCoords && typeof djLat === 'number' && typeof djLng === 'number' && (djLat !== 0 || djLng !== 0)
            ? haversineMeters(userCoords.lat, userCoords.lng, djLat, djLng)
            : null;
        return { dj, distanceMeters };
      })
      .filter(({ dj }) => {
        const matchesSearch =
          !q ||
          dj.name.toLowerCase().includes(q) ||
          dj.handle.toLowerCase().includes(q) ||
          (dj.currentVenue?.name || '').toLowerCase().includes(q) ||
          (dj.currentVenue?.city || '').toLowerCase().includes(q) ||
          (dj.genres || []).some((g) => g.toLowerCase().includes(q));

        const matchesGenre =
          selectedGenre === 'All' ||
          (dj.genres || []).some((g) => g.toLowerCase().includes(selectedGenre.toLowerCase()));

        const isLive = Boolean(dj.liveSession?.isAcceptingRequests);
        const matchesLive = !liveOnly || isLive;

        return matchesSearch && matchesGenre && matchesLive;
      });

    if (sortByNearest && hasUserCoords) {
      list.sort((a, b) => {
        if (a.distanceMeters === null && b.distanceMeters === null) return 0;
        if (a.distanceMeters === null) return 1;
        if (b.distanceMeters === null) return -1;
        return a.distanceMeters - b.distanceMeters;
      });
    }

    return list;
  }, [djs, searchQuery, selectedGenre, liveOnly, sortByNearest, hasUserCoords, userCoords]);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-5 overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-500">
              QueMyDJ Directory
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--dj-text-primary)] mt-0.5">
            Find &amp; Book DJs Near You
          </h1>
          <p className="text-xs sm:text-sm text-[var(--dj-text-muted)] mt-1">
            Browse live DJs, see how close they are in meters, and jump straight into their booth.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEnableNearMe}
          disabled={locating}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
            hasUserCoords && sortByNearest
              ? 'bg-emerald-500 text-zinc-950 border-emerald-400 shadow-sm'
              : 'bg-[var(--dj-bg-card)] text-[var(--dj-text-primary)] border-[var(--dj-border)] hover:border-emerald-500/60'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>
            {locating
              ? 'Locating...'
              : hasUserCoords && sortByNearest
                ? 'Sorted: Nearest First'
                : 'Near Me (Show Distance)'}
          </span>
        </button>
      </div>

      {locationError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400">
          {locationError}
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--dj-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search DJ name, @handle, city, or genre..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--dj-bg-card)] border border-[var(--dj-border)] text-xs text-[var(--dj-text-primary)] placeholder:text-[var(--dj-text-muted)] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setLiveOnly((v) => !v)}
            className={`h-10 px-4 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              liveOnly
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                : 'bg-[var(--dj-bg-card)] border-[var(--dj-border)] text-[var(--dj-text-secondary)] hover:text-[var(--dj-text-primary)]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Live Now Only</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {GENRE_FILTERS.map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                selectedGenre === genre
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-500 font-bold'
                  : 'bg-[var(--dj-bg-card)] border-[var(--dj-border)] text-[var(--dj-text-secondary)] hover:text-[var(--dj-text-primary)]'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Grid */}
      {directoryDjs.length === 0 ? (
        <div className="p-10 rounded-2xl border border-dashed border-[var(--dj-border)] text-center space-y-2">
          <Disc3 className="w-8 h-8 text-[var(--dj-text-muted)] mx-auto opacity-50" />
          <p className="text-sm font-semibold text-[var(--dj-text-primary)]">No DJs match your filter</p>
          <p className="text-xs text-[var(--dj-text-muted)]">
            Try clearing your search or switching genres.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {directoryDjs.map(({ dj, distanceMeters }) => {
            const isLive = Boolean(dj.liveSession?.isAcceptingRequests);
            const basePrice = dj.liveSession?.basePrice || 5000;

            return (
              <div
                key={dj.id}
                className="rounded-2xl bg-[var(--dj-bg-card)] border border-[var(--dj-border)] overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-colors"
              >
                <div>
                  {/* Cover Banner */}
                  <div className="relative h-24 bg-zinc-900 overflow-hidden">
                    <img
                      src={
                        dj.bannerUrl ||
                        'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1200&auto=format&fit=crop'
                      }
                      alt=""
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                          isLive
                            ? 'bg-emerald-500/90 text-zinc-950'
                            : 'bg-black/60 text-white/90 border border-white/15'
                        }`}
                      >
                        {isLive ? 'Live Now' : 'Available'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleShareProfile(dj.id, dj.name)}
                        title="Share DJ Profile"
                        className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center backdrop-blur-md cursor-pointer"
                      >
                        {copiedId === dj.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Overlapping Avatar + Identity */}
                  <div className="px-4 pb-4">
                    <div className="flex items-end justify-between -mt-8 mb-2.5 relative z-10">
                      <img
                        src={dj.avatarUrl || '/brand-logo-circle.png'}
                        alt={dj.name}
                        className="w-16 h-16 rounded-full object-cover border-[3px] border-[var(--dj-bg-card)] bg-zinc-900 shadow-md"
                      />
                      {distanceMeters !== null && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono font-bold text-[10px]">
                          {formatDistance(distanceMeters)}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div>
                        <h3 className="text-base font-bold text-[var(--dj-text-primary)] truncate leading-tight">
                          {dj.name}
                        </h3>
                        <p className="text-xs text-[var(--dj-text-muted)] truncate">{dj.handle}</p>
                      </div>

                      {dj.bio && (
                        <p className="text-xs text-[var(--dj-text-secondary)] line-clamp-2 leading-relaxed">
                          {dj.bio}
                        </p>
                      )}

                      <div className="flex items-center gap-1 text-[11px] text-[var(--dj-text-muted)]">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          {dj.currentVenue?.city || 'Lagos'}
                          {dj.currentVenue?.name ? ` · ${dj.currentVenue.name}` : ''}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {(dj.genres || []).slice(0, 3).map((g) => (
                          <span
                            key={g}
                            className="px-2 py-0.5 rounded-full bg-[var(--dj-bg-control)] text-[10px] font-medium text-[var(--dj-text-secondary)]"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer: Rate + Full-Width CTA */}
                <div className="px-4 py-3 border-t border-[var(--dj-border)] space-y-2.5 bg-[var(--dj-bg-card-subtle)]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[var(--dj-text-muted)]">Base Rate</span>
                    <span className="font-bold font-mono text-[var(--dj-text-primary)]">
                      ₦{basePrice.toLocaleString()}/track
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/djs/${dj.id}`}
                      className="flex-1 h-9 px-3 rounded-xl border border-[var(--dj-border)] bg-[var(--dj-bg-card)] hover:border-emerald-500/50 text-[var(--dj-text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>View Profile</span>
                    </Link>
                    {isLive && (
                      <Link
                        href={`/booth?dj=${encodeURIComponent(dj.id)}`}
                        className="flex-1 h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>Open Booth</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
