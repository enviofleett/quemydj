'use client';

import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Loader2 } from 'lucide-react';

interface BankOption {
  name: string;
  code: string;
}

interface CreatedSubaccountRecord {
  bankName: string;
  accountNumber: string;
  accountName: string;
  recipientCode: string;
  subaccountCode?: string;
}

export const AdminPaystackSetupCard: React.FC = () => {
  const [banks, setBanks] = useState<BankOption[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRecords, setCreatedRecords] = useState<CreatedSubaccountRecord[]>([]);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyRole, setNotifyRole] = useState<'dj' | 'agent' | 'venue'>('dj');
  const [notifySubaccount, setNotifySubaccount] = useState('');
  const [isNotifying, setIsNotifying] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem('quemydj_admin_payout_bank');
      if (saved) {
        const parsed = JSON.parse(saved) as CreatedSubaccountRecord[];
        if (Array.isArray(parsed)) setCreatedRecords(parsed);
      }
    } catch {}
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
          role: 'admin',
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

      const newRecord: CreatedSubaccountRecord = {
        bankName: data.bankName || bank.name,
        accountNumber: data.accountNumber || accountNumber,
        accountName: data.accountName || accountName.trim(),
        recipientCode: data.recipientCode,
        subaccountCode: data.subaccountCode,
      };
      setCreatedRecords((prev) => {
        const next = [newRecord, ...prev];
        try {
          localStorage.setItem('quemydj_admin_payout_bank', JSON.stringify(next));
        } catch {}
        return next;
      });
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
            Admin Payout Bank &amp; Subaccount
          </h2>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
            Link your Admin bank account to automatically create your Paystack Subaccount for commission settlements.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-3 gap-3">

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

        <div className="sm:col-span-3 flex items-center justify-between gap-3 pt-1">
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
                <span>Admin</span> · {rec.accountName} ({rec.bankName} · {rec.accountNumber})
              </div>
              <div className="font-mono text-[11px]">
                {rec.subaccountCode ? `Subaccount: ${rec.subaccountCode} · ` : ''}
                Recipient: {rec.recipientCode}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1-Click Subaccount Approval Notification */}
      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
        <div>
          <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-white">
            Notify Partner of Subaccount Approval
          </h3>
          <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            After verifying a subaccount in Paystack, send an approval email to the DJ, Agent, or Venue Owner.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="email"
            value={notifyEmail}
            onChange={(e) => setNotifyEmail(e.target.value)}
            placeholder="Partner email"
            className="h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[12.5px] sm:col-span-2"
          />
          <select
            value={notifyRole}
            onChange={(e) => setNotifyRole(e.target.value as 'dj' | 'agent' | 'venue')}
            className="h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[12.5px]"
          >
            <option value="dj">DJ</option>
            <option value="agent">Agent</option>
            <option value="venue">Venue Owner</option>
          </select>
          <input
            type="text"
            value={notifySubaccount}
            onChange={(e) => setNotifySubaccount(e.target.value)}
            placeholder="ACCT_... (optional)"
            className="h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[12.5px]"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] text-emerald-600 dark:text-emerald-400">
            {notifyMsg || ''}
          </span>
          <button
            type="button"
            disabled={isNotifying || !notifyEmail.trim()}
            onClick={async () => {
              setIsNotifying(true);
              setNotifyMsg(null);
              try {
                const res = await fetch('/api/admin/subaccount-approved', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    email: notifyEmail.trim(),
                    role: notifyRole,
                    subaccountCode: notifySubaccount.trim() || undefined,
                  }),
                });
                const data = await res.json();
                setNotifyMsg(res.ok ? `Approval email sent to ${notifyEmail.trim()}.` : data.error || 'Failed to send.');
                if (res.ok) {
                  setNotifyEmail('');
                  setNotifySubaccount('');
                }
              } catch {
                setNotifyMsg('Network error sending approval email.');
              } finally {
                setIsNotifying(false);
              }
            }}
            className="h-8 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold disabled:opacity-50"
          >
            {isNotifying ? 'Sending...' : 'Send Approval Email'}
          </button>
        </div>
      </div>
    </section>
  );
};
