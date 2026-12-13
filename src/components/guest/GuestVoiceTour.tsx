'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, VolumeX, X, ChevronRight, ChevronLeft, Sparkles, Play } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  targetSelector?: string;
  script: string;
}

const GUEST_TOUR_STEPS: TourStep[] = [
  {
    id: 'connect-dj',
    title: '1. Connect to Your DJ',
    targetSelector: '[data-tour="booth-connect"]',
    script:
      "First, let's get you connected to the DJ booth. Tap Scan QR to scan the code on your table or at the DJ booth, or tap Switch anytime to search for another live DJ by name or handle.",
  },
  {
    id: 'request-song',
    title: '2. Request a Song & Shoutout',
    targetSelector: '[data-tour="booth-request-btn"]',
    script:
      "Once you're connected, tap Request a Song to search for any track. You can add an optional Shoutout or Dedication for the DJ to announce, or add a little extra tip to boost your vibe, then pay in seconds.",
  },
  {
    id: 'track-confirm',
    title: '3. Track Queue & Confirm Heard',
    targetSelector: '#your-requests-section',
    script:
      'Scroll down to Your Requests to watch your song move from In Queue to Now Playing. Once you hear your track drop, tap Confirm Heard so the DJ gets paid right away.',
  },
  {
    id: 'refund-guarantee',
    title: '4. 100% Refund Guarantee',
    targetSelector: '#your-requests-section',
    script:
      "Don't worry if the DJ can't fit your song into the set. If a request is declined or not played, your money is automatically refunded straight back into your QueMyDJ Wallet—zero stress.",
  },
  {
    id: 'night-wallet',
    title: '5. Your Night Wallet',
    targetSelector: 'a[href="/wallet"]',
    script:
      'Finally, tap Wallet at the bottom to top up once and request songs with one tap all night—no need to enter your card every time. And any unused balance stays yours, or you can withdraw it back to your bank anytime.',
  },
];

interface GuestVoiceTourProps {
  userId?: string;
  isRegistered?: boolean;
}

export const GuestVoiceTour: React.FC<GuestVoiceTourProps> = ({ userId, isRegistered }) => {
  const [showOptIn, setShowOptIn] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  const storageKey = userId ? `quemydj_guest_tour_done_${userId}` : 'quemydj_guest_tour_done_anon';

  // Show opt-in prompt once for newly registered guests
  useEffect(() => {
    if (!isRegistered || typeof window === 'undefined') return;
    try {
      const done = localStorage.getItem(storageKey);
      if (!done) {
        const timer = setTimeout(() => setShowOptIn(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [isRegistered, storageKey]);

  const clearHighlight = useCallback(() => {
    if (highlightedElRef.current) {
      highlightedElRef.current.style.outline = '';
      highlightedElRef.current.style.outlineOffset = '';
      highlightedElRef.current.style.borderRadius = '';
      highlightedElRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const markDone = useCallback(() => {
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {}
  }, [storageKey]);

  const endTour = useCallback(() => {
    stopSpeech();
    clearHighlight();
    setIsActive(false);
    setShowOptIn(false);
    markDone();
  }, [stopSpeech, clearHighlight, markDone]);

  const speakText = useCallback(
    (text: string) => {
      if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en/i.test(v.lang) && /natural|samantha|google|daniel/i.test(v.name)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
    },
    [isMuted]
  );

  // Highlight target element & speak current step
  useEffect(() => {
    if (!isActive) return;
    const step = GUEST_TOUR_STEPS[stepIndex];
    if (!step) return;

    clearHighlight();
    if (step.targetSelector && typeof document !== 'undefined') {
      const el = document.querySelector(step.targetSelector) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.outline = '2px solid #10b981';
        el.style.outlineOffset = '4px';
        highlightedElRef.current = el;
      }
    }

    speakText(step.script);

    return () => {
      stopSpeech();
    };
  }, [isActive, stepIndex, clearHighlight, speakText, stopSpeech]);

  useEffect(() => {
    return () => {
      stopSpeech();
      clearHighlight();
    };
  }, [stopSpeech, clearHighlight]);

  const startTour = () => {
    setShowOptIn(false);
    setStepIndex(0);
    setIsActive(true);
    markDone();
  };

  if (showOptIn && !isActive) {
    return (
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-zinc-950 text-white border border-emerald-500/40 shadow-2xl p-4 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Welcome to QueMyDJ!</h4>
              <p className="text-[11px] text-zinc-300 leading-snug mt-0.5">
                Want a quick 45-second voice tour on requesting songs, shoutouts &amp; instant refunds?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={endTour}
            aria-label="Dismiss tour"
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={endTour}
            className="flex-1 h-9 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Skip for Now
          </button>
          <button
            type="button"
            onClick={startTour}
            className="flex-1 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Voice Tour</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isActive) return null;

  const step = GUEST_TOUR_STEPS[stepIndex];
  const isLast = stepIndex === GUEST_TOUR_STEPS.length - 1;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-zinc-950 text-white border border-emerald-500/50 shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
          Voice Tour • {stepIndex + 1} / {GUEST_TOUR_STEPS.length}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const nextMuted = !isMuted;
              setIsMuted(nextMuted);
              if (nextMuted) {
                stopSpeech();
              } else {
                speakText(step.script);
              }
            }}
            aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={endTour}
            aria-label="Close voice tour"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-white">{step.title}</h4>
        <p className="text-xs text-zinc-300 leading-relaxed mt-1">{step.script}</p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="h-9 px-3 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              endTour();
            } else {
              setStepIndex((i) => i + 1);
            }
          }}
          className="flex-1 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>{isLast ? 'Finish Tour' : 'Next'}</span>
          {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
