'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { EditorialNav } from '@/components/landing/EditorialNav';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#11110F] flex flex-col font-[family-name:var(--font-dm-sans)] selection:bg-[#C7F464] selection:text-[#11110F] overflow-x-hidden">
      {/* SECTION A — NAVIGATION */}
      <EditorialNav />

      <main className="flex-1">
        {/* SECTION B — HERO */}
        <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-14 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Side: Editorial Copy & CTAs */}
            <div className="lg:col-span-7 flex flex-col justify-between py-2 lg:py-4">
              <div>
                <p className="font-[family-name:var(--font-dm-mono)] text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#77766E] mb-5 sm:mb-6">
                  INFLUENCE THE DJ&apos;S PLAYLIST LIVE
                </p>

                <h1 className="font-[family-name:var(--font-anton)] text-[3.5rem] sm:text-[5.25rem] xl:text-[6.75rem] leading-[0.92] tracking-[-0.01em] uppercase text-[#11110F] mb-6 sm:mb-8">
                  <span className="block">THE NIGHT</span>
                  <span className="block">IS YOURS.</span>
                  <span className="inline-block bg-[#C7F464] text-[#11110F] px-3 sm:px-4 py-1 mt-1.5 border border-[#11110F]">
                    SHAPE THE PLAYLIST.
                  </span>
                </h1>

                <p className="text-base sm:text-lg lg:text-xl text-[#77766E] max-w-xl leading-relaxed mb-8 sm:mb-10">
                  At clubs, lounges, and social events, you don&apos;t just listen—you influence the
                  DJ&apos;s playlist. Connect to the live booth, request your tracks, and steer the
                  soundtrack of the night.
                </p>

                {/* Primary Hero CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 mb-10 sm:mb-14">
                  <Link
                    href="/booth"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#11110F] text-[#F4F1EA] hover:bg-[#C7F464] hover:text-[#11110F] border border-[#11110F] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium transition-colors"
                  >
                    <span>FIND A LIVE DJ</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/dj/workstation"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#EAE7DE] text-[#11110F] hover:bg-[#11110F] hover:text-[#F4F1EA] border border-[#11110F] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium transition-colors"
                  >
                    <span>I&apos;M A DJ</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Three Small Editorial Indicators */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#DAD8D0]">
                <div className="font-[family-name:var(--font-dm-mono)] text-xs tracking-[0.08em] text-[#11110F]">
                  <span className="text-[#77766E] mr-2">01 —</span>
                  Connect at the venue
                </div>
                <div className="font-[family-name:var(--font-dm-mono)] text-xs tracking-[0.08em] text-[#11110F]">
                  <span className="text-[#77766E] mr-2">02 —</span>
                  Influence the playlist
                </div>
                <div className="font-[family-name:var(--font-dm-mono)] text-xs tracking-[0.08em] text-[#11110F]">
                  <span className="text-[#77766E] mr-2">03 —</span>
                  Hear your track drop
                </div>
              </div>
            </div>

            {/* Right Side: Immersive DJ Nightclub Photography */}
            <div className="lg:col-span-5 relative min-h-[380px] sm:min-h-[480px] lg:min-h-[580px] bg-[#11110F] border border-[#11110F] overflow-hidden group">
              <img
                src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=85&w=1400&auto=format&fit=crop"
                alt="DJ performing live in a nightclub booth"
                className="absolute inset-0 w-full h-full object-cover object-center grayscale-[15%] contrast-[1.06] group-hover:scale-[1.02] transition-transform duration-700"
              />
              {/* Acid-lime editorial stamp */}
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 bg-[#C7F464] text-[#11110F] border border-[#11110F] px-3 py-1.5 font-[family-name:var(--font-dm-mono)] text-[10px] sm:text-xs uppercase tracking-[0.16em] font-medium">
                LIVE BOOTH // DIRECT LINE
              </div>
              <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 bg-[#11110F]/90 text-[#F4F1EA] px-3.5 py-2 font-[family-name:var(--font-dm-mono)] text-[10px] uppercase tracking-[0.16em]">
                SOUNDTRACK BY THE CROWD
              </div>
            </div>
          </div>
        </section>

        {/* SECTION D — HOW IT WORKS */}
        <section
          id="how-it-works"
          className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24 lg:py-28"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-12 sm:mb-16">
            <div className="lg:col-span-6">
              <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.2em] text-[#77766E] mb-4">
                01 / THE EXPERIENCE
              </p>
              <h2 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl lg:text-7xl leading-[0.94] uppercase text-[#11110F]">
                <span className="block">YOU HEAR IT.</span>
                <span className="block">YOU CALL IT.</span>
              </h2>
            </div>
            <div className="lg:col-span-6 flex items-end">
              <p className="text-base sm:text-xl text-[#77766E] leading-relaxed max-w-xl">
                The best nights at clubs, lounges, and social events happen when the crowd shapes
                the music. QueMyDJ lets guests directly influence the DJ&apos;s live playlist.
              </p>
            </div>
          </div>

          {/* Three Editorial Columns with Fine Dividing Lines */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#DAD8D0]">
            <div className="pt-8 pb-8 md:pr-8 border-b md:border-b-0 md:border-r border-[#DAD8D0]">
              <span className="font-[family-name:var(--font-anton)] text-5xl sm:text-6xl text-[#11110F] block mb-5">
                01
              </span>
              <h3 className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold text-[#11110F] mb-3">
                Find the booth.
              </h3>
              <p className="text-sm sm:text-base text-[#77766E] leading-relaxed">
                Connect to the DJ booth at your club, lounge, or social event.
              </p>
            </div>

            <div className="pt-8 pb-8 md:px-8 border-b md:border-b-0 md:border-r border-[#DAD8D0]">
              <span className="font-[family-name:var(--font-anton)] text-5xl sm:text-6xl text-[#11110F] block mb-5">
                02
              </span>
              <h3 className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold text-[#11110F] mb-3">
                Influence the set.
              </h3>
              <p className="text-sm sm:text-base text-[#77766E] leading-relaxed">
                Pick your track, add a shoutout, and send it straight to the DJ&apos;s playlist.
              </p>
            </div>

            <div className="pt-8 pb-8 md:pl-8">
              <span className="font-[family-name:var(--font-anton)] text-5xl sm:text-6xl text-[#11110F] block mb-5">
                03
              </span>
              <h3 className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold text-[#11110F] mb-3">
                Feel the moment.
              </h3>
              <p className="text-sm sm:text-base text-[#77766E] leading-relaxed">
                Watch your request move up the queue and hear it drop live.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION E — THE EXPERIENCE (Full-Width Split on Charcoal) */}
        <section id="about" className="w-full bg-[#11110F] text-[#F4F1EA] border-y border-[#11110F]">
          <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Large Nightlife / Crowd Photography */}
            <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[460px] lg:min-h-[600px] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#2A2A26]">
              <img
                src="https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=85&w=1400&auto=format&fit=crop"
                alt="Nightlife crowd enjoying live DJ music"
                className="w-full h-full object-cover object-center"
              />
            </div>

            {/* Right: Editorial Statement */}
            <div className="lg:col-span-6 px-5 sm:px-10 lg:px-14 py-14 sm:py-20 lg:py-24 flex flex-col justify-center">
              <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.2em] text-[#C7F464] mb-5">
                CROWD CULTURE
              </p>
              <h2 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl lg:text-7xl leading-[0.94] uppercase text-[#F4F1EA] mb-6 sm:mb-8">
                <span className="block">THE CROWD</span>
                <span className="block">IS PART OF</span>
                <span className="block text-[#C7F464]">THE SET.</span>
              </h2>
              <p className="text-base sm:text-lg text-[#DAD8D0] leading-relaxed max-w-lg mb-8 sm:mb-10">
                QueMyDJ gives guests at clubs, lounges, and social events a direct line to
                influence the DJ&apos;s playlist. No more waving at the booth—send your track,
                steer the vibe, and make the night yours.
              </p>
              <div>
                <Link
                  href="/booth"
                  className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#C7F464] text-[#11110F] hover:bg-[#F4F1EA] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium transition-colors"
                >
                  <span>GET IN THE MIX.</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION F — FOR DJS */}
        <section
          id="for-djs"
          className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24 lg:py-28 border-b border-[#DAD8D0]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-12 sm:mb-16">
            <div className="lg:col-span-6">
              <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.2em] text-[#77766E] mb-4">
                02 / FOR THE DJS
              </p>
              <h2 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl lg:text-7xl leading-[0.94] uppercase text-[#11110F]">
                RUN YOUR BOOTH.
              </h2>
            </div>
            <div className="lg:col-span-6 flex items-end">
              <p className="text-base sm:text-xl text-[#77766E] leading-relaxed max-w-xl">
                Let your crowd influence your playlist without losing control of your set. Screen
                incoming guest requests, curate the energy, and keep clubs, lounges, and events
                moving.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[#EAE7DE] border border-[#DAD8D0] p-5 sm:p-8 lg:p-10">
            <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[400px] h-full overflow-hidden border border-[#11110F]">
              <img
                src="https://images.unsplash.com/photo-1572575156811-2ae050d748d8?q=85&w=1400&auto=format&fit=crop"
                alt="DJ scratching and mixing on a console"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            </div>

            <div className="lg:col-span-6 py-2 lg:pl-4">
              <h3 className="font-[family-name:var(--font-anton)] text-3xl sm:text-5xl leading-[0.95] uppercase text-[#11110F] mb-5">
                <span className="block">YOUR SET.</span>
                <span className="block">YOUR TERMS.</span>
              </h3>
              <p className="text-base text-[#11110F] leading-relaxed mb-6">
                Stay locked into your mix while your workstation handles the floor. Set your own
                rates per track, review incoming requests, accept or decline songs to match your
                energy, manage your live queue, share your booth QR pass, and track session
                earnings in one place.
              </p>
              <ul className="space-y-2.5 mb-8 font-[family-name:var(--font-dm-mono)] text-xs text-[#77766E] uppercase tracking-[0.08em]">
                <li>— Live request queue &amp; accept/decline controls</li>
                <li>— Priority drops &amp; crowd shoutouts</li>
                <li>— Session QR booth pass &amp; earnings wallet</li>
              </ul>
              <Link
                href="/dj/workstation"
                className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#11110F] text-[#F4F1EA] hover:bg-[#C7F464] hover:text-[#11110F] border border-[#11110F] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium transition-colors"
              >
                <span>EXPLORE THE DJ EXPERIENCE.</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION G — FOR VENUES */}
        <section
          id="for-venues"
          className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24 lg:py-28"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.2em] text-[#77766E] mb-4">
                03 / FOR VENUES &amp; LOUNGES
              </p>
              <h2 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl leading-[0.95] uppercase text-[#11110F] mb-6">
                MAKE YOUR PLACE THE SPOT.
              </h2>
              <p className="text-base sm:text-lg text-[#77766E] leading-relaxed mb-6">
                Turn guests into active participants at your club, lounge, or social event. Venue
                operators and managers can connect resident DJs with the room, set rates per track,
                and earn automated commissions on every request.
              </p>
              <Link
                href="/venue"
                className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#C7F464] text-[#11110F] hover:bg-[#11110F] hover:text-[#F4F1EA] border border-[#11110F] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium transition-colors"
              >
                <span>PARTNER WITH US.</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 relative min-h-[300px] sm:min-h-[420px] h-full overflow-hidden border border-[#11110F]">
              <img
                src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=85&w=1400&auto=format&fit=crop"
                alt="Contemporary lounge and nightlife venue atmosphere"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* SECTION H — BRAND HIGHLIGHTS (Acid-Lime Full-Width Section) */}
        <section className="w-full bg-[#C7F464] text-[#11110F] border-y border-[#11110F] py-16 sm:py-24">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12">
            <h2 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl lg:text-7xl uppercase leading-[0.94] mb-10 sm:mb-14">
              BUILT FOR THE CULTURE.
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#11110F]">
              <div className="pt-6 pb-6 md:pr-8 border-b md:border-b-0 md:border-r border-[#11110F]">
                <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.16em] mb-2">
                  01 / GUEST-INFLUENCED SETS
                </p>
                <p className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold">
                  Crowd-powered playlists for clubs, lounges &amp; events
                </p>
              </div>
              <div className="pt-6 pb-6 md:px-8 border-b md:border-b-0 md:border-r border-[#11110F]">
                <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.16em] mb-2">
                  02 / REAL-TIME QUEUE
                </p>
                <p className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold">
                  Live request tracking &amp; DJ screening
                </p>
              </div>
              <div className="pt-6 pb-6 md:pl-8">
                <p className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.16em] mb-2">
                  03 / CREATOR &amp; VENUE SPLITS
                </p>
                <p className="font-[family-name:var(--font-space)] text-xl sm:text-2xl font-bold">
                  Automated payouts for DJs &amp; venues
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION I — FINAL CTA */}
        <section className="w-full bg-[#11110F] text-[#F4F1EA] py-20 sm:py-28 lg:py-32">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 text-center">
            <h2 className="font-[family-name:var(--font-anton)] text-5xl sm:text-7xl lg:text-8xl uppercase leading-[0.92] mb-6 sm:mb-8">
              <span className="block">DON&apos;T JUST</span>
              <span className="block">ATTEND THE NIGHT.</span>
              <span className="block text-[#C7F464]">MAKE IT YOURS.</span>
            </h2>
            <p className="text-base sm:text-xl text-[#DAD8D0] max-w-xl mx-auto mb-10">
              Connect with the booth at your next club, lounge, or social event and influence the
              playlist.
            </p>
            <Link
              href="/booth"
              className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#C7F464] text-[#11110F] hover:bg-[#F4F1EA] font-[family-name:var(--font-dm-mono)] text-xs sm:text-sm uppercase tracking-[0.16em] font-medium transition-colors"
            >
              <span>GET STARTED.</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* SECTION J — FOOTER */}
      <footer className="w-full bg-[#F4F1EA] text-[#11110F] border-t border-[#DAD8D0] py-10 sm:py-14">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <Link href="/" className="font-[family-name:var(--font-anton)] text-2xl tracking-wide">
              QueMyDJ
            </Link>
            <p className="font-[family-name:var(--font-dm-mono)] text-[11px] uppercase tracking-[0.12em] text-[#77766E] mt-1">
              Powered by Zenbeatz — All rights reserved.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-7 gap-y-3 font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.12em]"
          >
            <a href="#how-it-works" className="hover:text-[#77766E] transition-colors">
              How It Works
            </a>
            <a href="#for-djs" className="hover:text-[#77766E] transition-colors">
              For DJs
            </a>
            <a href="#for-venues" className="hover:text-[#77766E] transition-colors">
              For Venues
            </a>
            <a href="#about" className="hover:text-[#77766E] transition-colors">
              About
            </a>
            <a href="mailto:hello@quemydj.com" className="hover:text-[#77766E] transition-colors">
              Contact
            </a>
            <Link href="/login" className="hover:text-[#77766E] transition-colors">
              Login
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
