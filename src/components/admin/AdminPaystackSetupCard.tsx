'use client';

import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Loader2 } from 'lucide-react';

interface BankOption {
  name: string;
  code: string;
}

type AccountRole = 'admin' | 'agent' | 'dj' | 'venue';

interface CreatedSubaccountRecord {
  role: AccountRole;
  bankName: string;
  accountNumber: string;
  accountName: string;
  recipientCode: string;
  subaccountCode?: string;
}

export const AdminPaystackSetupCard: React.FC = () => {
  const [role, setRole] = useState<AccountRole>('admin');
  const [banks, setBanks] = useState<BankOption[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRecords, setCreatedRecords] = useState<CreatedSubaccountRecord[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/paystack/banks')
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.banks)) {
          setBanks(d.banks);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const resolveAccount = async (acct: string, code: string) => {
    if (acct.length !== 10 || !code) return;
    setIsResolving(true);
    setError(null);
    try {
      const res = await fetch('/api/paystack/resolve-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountNumber: acct, bankCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountName('');
        setError(data.error || 'Could not verify account number.');
        return;
      }
      if (data.accountName) {
        setAccountName(data.accountName);
      }
    } catch {
      setError('Network error while verifying account.');
    } finally {
      setIsResolving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const bank = banks.find((b) => b.code === bankCode);
    if (!bank) {
      setError('Please select a bank.');
      return;
    }
    if (accountNumber.length !== 10) {
      setError('Account number must be 10 digits.');
      return;
    }
    if (!accountName.trim()) {
      setError('Account name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/paystack/recipient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          bankCode: bank.code,
          bankName: bank.name,
          accountNumber,
          accountName: accountName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create Paystack subaccount.');
        return;
      }

      setCreatedRecords((prev) => [
        {
          role,
          bankName: data.bankName || bank.name,
          accountNumber: data.accountNumber || accountNumber,
          accountName: data.accountName || accountName.trim(),
          recipientCode: data.recipientCode,
          subaccountCode: data.subaccountCode,
        },
        ...prev,
      ]);
      setAccountNumber('');
      setAccountName('');
    } catch {
      setError('Network error while creating Paystack subaccount.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
          <Building2 className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">
            Paystack Bank &amp; Subaccount Onboarding
          </h2>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
            Create Paystack Transfer Recipients &amp; Subaccounts via API for Admin, Agents, DJs, and Venue Owners.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Account Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AccountRole)}
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[13px]"
          >
            <option value="admin">Admin</option>
            <option value="agent">Agent</option>
            <option value="dj">DJ</option>
            <option value="venue">Venue Owner</option>
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Bank
          </label>
          <select
            value={bankCode}
            onChange={(e) => {
              setBankCode(e.target.value);
              if (accountNumber.length === 10 && e.target.value) {
                resolveAccount(accountNumber, e.target.value);
              }
            }}
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[13px]"
          >
            <option value="">Select bank...</option>
            {banks.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Account Number (NUBAN)
          </label>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
              setAccountNumber(digits);
              if (digits.length === 10 && bankCode) {
                resolveAccount(digits, bankCode);
              }
            }}
            placeholder="0123456789"
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[13px]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Account Name
          </label>
          <div className="relative">
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder={isResolving ? 'Verifying...' : 'Auto-filled after 10 digits'}
              className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[13px]"
            />
            {isResolving && (
              <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3 text-zinc-400" />
            )}
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-3 pt-1">
          {error ? (
            <span className="text-[12px] text-rose-500">{error}</span>
          ) : (
            <span className="text-[12px] text-zinc-400">
              Automatically creates Paystack Recipient &amp; Subaccount via API.
            </span>
          )}
          <button
            type="submit"
            disabled={isSaving || isResolving}
            className="h-9 px-4 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-[13px] font-semibold disabled:opacity-50"
          >
            {isSaving ? 'Creating...' : 'Save & Create Subaccount'}
          </button>
        </div>
      </form>

      {createdRecords.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          {createdRecords.map((rec, idx) => (
            <div
              key={`${rec.recipientCode}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 text-[12px] p-2.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span className="uppercase">{rec.role}</span> · {rec.accountName} ({rec.bankName} · {rec.accountNumber})
              </div>
              <div className="font-mono text-[11px]">
                {rec.subaccountCode ? `Subaccount: ${rec.subaccountCode} · ` : ''}
                Recipient: {rec.recipientCode}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
