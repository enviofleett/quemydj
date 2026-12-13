'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, X, ChevronRight, ChevronLeft, Sparkles, Play } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  script: string;
}

const AGENT_TOUR_STEPS: TourStep[] = [
  {
    id: 'payout-bank',
    title: '1. Link Your Payout Bank',
    script:
      'Start by linking your bank account so your flat-fee bounties and recurring commissions can be settled straight to you via Paystack.',
  },
  {
    id: 'onboard-dj',
    title: '2. Onboard a DJ',
    script:
      "Tap Onboard DJ to register a new DJ with their name, email, and phone. Once they're active and start taking paid requests, your referral is tracked automatically.",
  },
  {
    id: 'track-commissions',
    title: '3. Track Bounties & Commissions',
    script:
      "Watch your Locked Bounties unlock as your DJs hit their activation threshold, plus earn recurring commissions from the platform's share on every song they play.",
  },
];

interface AgentVoiceTourProps {
  agentId?: string;
}

export const AgentVoiceTour: React.FC<AgentVoiceTourProps> = ({ agentId }) => {
  const [showOptIn, setShowOptIn] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const storageKey = agentId ? `quemydj_agent_tour_done_${agentId}` : 'quemydj_agent_tour_done';

  useEffect(() => {
    if (!agentId || typeof window === 'undefined') return;
    try {
      const done = localStorage.getItem(storageKey);
      if (!done) {
        const timer = setTimeout(() => setShowOptIn(true), 900);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [agentId, storageKey]);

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
    setIsActive(false);
    setShowOptIn(false);
    markDone();
  }, [stopSpeech, markDone]);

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

  useEffect(() => {
    if (!isActive) return;
    const step = AGENT_TOUR_STEPS[stepIndex];
    if (!step) return;
    speakText(step.script);
    return () => {
      stopSpeech();
    };
  }, [isActive, stepIndex, speakText, stopSpeech]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const startTour = () => {
    setShowOptIn(false);
    setStepIndex(0);
    setIsActive(true);
    markDone();
  };

  if (showOptIn && !isActive) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-zinc-950 text-white border border-emerald-500/40 shadow-2xl p-4 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Welcome to the Agent Portal!</h4>
              <p className="text-[11px] text-zinc-300 leading-snug mt-0.5">
                Want a quick 40-second voice tour on onboarding DJs &amp; earning referral commissions?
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

  const step = AGENT_TOUR_STEPS[stepIndex];
  const isLast = stepIndex === AGENT_TOUR_STEPS.length - 1;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-zinc-950 text-white border border-emerald-500/50 shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
          Agent Voice Tour • {stepIndex + 1} / {AGENT_TOUR_STEPS.length}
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
