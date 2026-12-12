'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, Lock, CheckCircle2, AlertTriangle, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react';
import { getSupabaseClient } from '@/services/supabaseClient';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const resetToken = searchParams?.get('token') || '';
  const isInviteSetup = searchParams?.get('mode') === 'invite';
  const invitedVenue = searchParams?.get('venue') || '';
  const redirectTarget = searchParams?.get('redirect');
  const safeRedirect =
    redirectTarget && redirectTarget.startsWith('/')
      ? redirectTarget
      : isInviteSetup
        ? '/dj/workstation'
        : '/login';

  const [email, setEmail] = useState('');
  const [resolvedUserType, setResolvedUserType] = useState<'admin' | 'user'>(
    searchParams?.get('userType') === 'admin' ? 'admin' : 'user'
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isVerifyingToken, setIsVerifyingToken] = useState(Boolean(resetToken));
  const [tokenInvalid, setTokenInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const queryEmail = searchParams?.get('email');
    if (queryEmail) {
      setEmail(queryEmail);
    }

    if (resetToken) {
      setIsVerifyingToken(true);
      fetch(`/api/auth/reset-password?token=${encodeURIComponent(resetToken)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.valid && data.email) {
            setEmail(data.email);
            if (data.userType === 'admin' || data.userType === 'user') {
              setResolvedUserType(data.userType);
            }
            setTokenInvalid(false);
          } else {
            setTokenInvalid(true);
            setError(data.error || 'This password reset link is invalid or has expired.');
          }
        })
        .catch(() => {
          // Allow submission to perform server-side check
        })
        .finally(() => {
          setIsVerifyingToken(false);
        });
      return;
    }

    // Legacy fallback: Listen to Supabase auth state if user came from recovery link hash token
    const supabase = getSupabaseClient();
    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user?.email) {
          setEmail(session.user.email);
        }
      }).catch(() => {});

      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY' || session?.user?.email) {
          if (session?.user?.email) {
            setEmail(session.user.email);
          }
        }
      });

      return () => {
        authListener.subscription.unsubscribe();
      };
    }
  }, [searchParams, resetToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      // 1. If active Supabase session from recovery token, update directly via client
      const supabase = getSupabaseClient();
      let clientUpdated = false;

      if (supabase && !resetToken) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          const { error: updateErr } = await supabase.auth.updateUser({
            password: newPassword,
          });
          if (!updateErr) {
            clientUpdated = true;
          }
        }
      }

      // 2. Update password via backend service client (validates signed resetToken if present)
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email || undefined,
          newPassword,
          userType: resolvedUserType,
          resetToken: resetToken || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok && !clientUpdated) {
        throw new Error(data.error || 'Failed to update password');
      }

      // Automatically sign the user into Supabase so they enter their dashboard seamlessly
      let finalDestination = safeRedirect;
      if (supabase && email && resolvedUserType !== 'admin') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: newPassword,
        });
        if (signInErr && isInviteSetup) {
          finalDestination = `/login?role=dj&redirect=${encodeURIComponent(safeRedirect)}`;
        }
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(finalDestination);
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while updating your password';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] flex flex-col justify-center items-center p-4 selection:bg-emerald-500 selection:text-white font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 shadow-xl border border-black/[0.06] space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 pb-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-black flex items-center justify-center shadow-xs border border-zinc-200/40">
              <Image
                src="/brand-logo-transparent.png"
                alt="QueMyDJ"
                width={36}
                height={36}
                priority
                className="object-contain p-0.5"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-zinc-950 group-hover:text-emerald-600 transition-colors leading-tight">
                QueMyDJ
              </span>
              <span className="text-[9px] font-semibold text-zinc-400 uppercase tracking-wider -mt-0.5">
                Powered by Zenbeatz
              </span>
            </div>
          </Link>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          {isInviteSetup && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>QueMyDJ Resident DJ Invitation</span>
            </div>
          )}
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950">
            {isInviteSetup ? 'Set Up Your Password' : 'Set Your New Password'}
          </h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            {isInviteSetup
              ? invitedVenue
                ? `Welcome to ${invitedVenue} on QueMyDJ! Create your password below to activate your DJ account and enter your dashboard.`
                : 'Create your secure password below to activate your DJ account and enter your dashboard.'
              : 'Please enter and confirm your new secure password below to regain full access to your account.'}
          </p>
        </div>

        {isVerifyingToken ? (
          <div className="py-8 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" />
            <p className="text-xs text-zinc-500">
              {isInviteSetup ? 'Verifying invitation link...' : 'Verifying reset link...'}
            </p>
          </div>
        ) : success ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-emerald-950">
                {isInviteSetup ? 'Password Set & Account Activated!' : 'Password Updated Successfully!'}
              </h2>
              <p className="text-xs text-emerald-700">
                {isInviteSetup
                  ? 'Signing you straight into your DJ Workstation...'
                  : 'Your new password is now active. Redirecting you...'}
              </p>
            </div>
            <Link
              href={safeRedirect}
              className="inline-flex items-center justify-center gap-1.5 w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
            >
              {isInviteSetup ? 'Enter DJ Dashboard Now' : 'Continue Now'} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {/* Email Field (prefilled; read-only when backed by signed token) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Account Email
              </label>
              <input
                type="email"
                required
                readOnly={Boolean(resetToken && email && !tokenInvalid)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full text-xs font-medium py-2.5 px-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 focus:outline-hidden focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all read-only:opacity-80"
              />
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  minLength={8}
                  disabled={tokenInvalid}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full text-xs font-medium py-2.5 pl-10 pr-10 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 focus:outline-hidden focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-0.5 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  disabled={tokenInvalid}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full text-xs font-medium py-2.5 pl-10 pr-10 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 focus:outline-hidden focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-0.5 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || tokenInvalid}
              className="w-full h-11 rounded-xl bg-[#07241b] hover:bg-[#0c3529] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />{' '}
                  {isInviteSetup ? 'Activating Account...' : 'Updating Password...'}
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />{' '}
                  {isInviteSetup ? 'Set Password & Open Dashboard' : 'Save New Password'}
                </>
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-zinc-100">
          <Link
            href={safeRedirect}
            className="text-xs font-bold text-zinc-600 hover:text-emerald-700 transition-colors"
          >
            &larr; Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f5f0] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
