'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'For DJs', href: '#for-djs' },
  { label: 'For Venues', href: '#for-venues' },
  { label: 'About', href: '#about' },
];

export function EditorialNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F4F1EA]/95 backdrop-blur-sm border-b border-[#DAD8D0]">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 h-18 sm:h-20 flex items-center justify-between">
        {/* Left: QueMyDJ Logo/Wordmark */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#11110F] flex items-center justify-center overflow-hidden">
            <img
              src="/brand-logo-transparent.png"
              alt="QueMyDJ Logo"
              className="w-full h-full object-contain p-1.5"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-[family-name:var(--font-anton)] text-xl sm:text-2xl tracking-wide text-[#11110F] leading-none">
              QueMyDJ
            </span>
            <span className="font-[family-name:var(--font-dm-mono)] text-[9px] tracking-[0.18em] text-[#77766E] uppercase mt-0.5">
              Powered by Zenbeatz
            </span>
          </div>
        </Link>

        {/* Middle: Editorial Links */}
        <nav className="hidden lg:flex items-center gap-9" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.14em] text-[#11110F] hover:text-[#77766E] transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-[#11110F] hover:after:w-full after:transition-all after:duration-200"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Log In & Get Started */}
        <div className="hidden lg:flex items-center gap-3">
          <Link
            href="/login"
            className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.12em] px-4 py-2.5 text-[#11110F] hover:bg-[#EAE7DE] transition-colors"
          >
            Log In
          </Link>
          <Link
            href="/booth"
            className="font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.12em] font-medium px-5 py-2.5 bg-[#C7F464] text-[#11110F] border border-[#11110F] hover:bg-[#11110F] hover:text-[#C7F464] transition-colors"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2 text-[#11110F] border border-[#DAD8D0] bg-[#EAE7DE] hover:bg-[#DAD8D0] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DAD8D0] bg-[#F4F1EA] px-5 py-6 space-y-5">
          <nav className="flex flex-col space-y-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="font-[family-name:var(--font-space)] text-lg font-semibold text-[#11110F] py-2 border-b border-[#DAD8D0]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.12em] px-4 py-3.5 border border-[#11110F] text-[#11110F] bg-[#EAE7DE]"
            >
              Log In
            </Link>
            <Link
              href="/booth"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center font-[family-name:var(--font-dm-mono)] text-xs uppercase tracking-[0.12em] font-medium px-4 py-3.5 bg-[#C7F464] text-[#11110F] border border-[#11110F]"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
