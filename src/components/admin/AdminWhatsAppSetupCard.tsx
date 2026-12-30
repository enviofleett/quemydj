'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  QrCode,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Send,
  AlertTriangle,
} from 'lucide-react';

interface StatusResponse {
  ok?: boolean;
  sessionId?: string;
  status?: string;
  qr?: string | null;
  error?: string;
}

export const AdminWhatsAppSetupCard: React.FC = () => {
  const [status, setStatus] = useState<string>('checking');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('Hello from QueMyDJ Admin! WhatsApp is connected.');
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ ok: boolean; text: string } | null>(null);

  const checkStatus = useCallback(async (silent = false) => {
    if (!silent) setChecking(true);
    try {
      const res = await fetch('/api/whatsapp/status', { cache: 'no-store' });
      const data: StatusResponse = await res.json();
      if (!res.ok) {
        if (res.status === 404) {
          setStatus('not_started');
          setError(null);
        } else {
          setStatus('error');
          setError(data.error || `Service returned HTTP ${res.status}`);
        }
        return;
      }
      const nextStatus = data.status || 'unknown';
      setStatus(nextStatus);
      setError(null);
      if (nextStatus === 'connected') {
        setQrCode(null);
      } else if (data.qr && typeof data.qr === 'string' && data.qr.startsWith('data:image')) {
        setQrCode(data.qr);
      }
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Unable to check WhatsApp status.');
    } finally {
      if (!silent) setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  // Poll while awaiting QR scan so UI auto-switches to connected
  useEffect(() => {
    if (status !== 'qr_ready' && status !== 'connecting' && status !== 'reconnecting') return;
    const timer = setInterval(() => {
      checkStatus(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [status, checkStatus]);

  const handleStartSession = async () => {
    setLoading(true);
    setError(null);
    setSendResult(null);
    try {
      const res = await fetch('/api/whatsapp/start', { method: 'POST' });
      const data: StatusResponse = await res.json();
      if (!res.ok) {
        setError(data.error || `Failed to start session (HTTP ${res.status})`);
        return;
      }
      setStatus(data.status || 'connecting');
      if (data.qr) {
        setQrCode(data.qr);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach WhatsApp service.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim() || !testMessage.trim()) return;
    setSending(true);
    setSendResult(null);
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testPhone.trim(), message: testMessage.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSendResult({ ok: true, text: 'Test message sent!' });
      } else {
        setSendResult({ ok: false, text: data.error || 'Failed to send test message.' });
      }
    } catch (err) {
      setSendResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error sending message.',
      });
    } finally {
      setSending(false);
    }
  };

  const isConnected = status === 'connected';
  const badgeClasses = isConnected
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'qr_ready' || status === 'connecting' || status === 'reconnecting'
    ? 'bg-amber-50 text-amber-700 border-amber-200'
    : status === 'error'
    ? 'bg-red-50 text-red-700 border-red-200'
    : 'bg-zinc-100 text-zinc-700 border-zinc-200';

  const badgeLabel = isConnected
    ? 'CONNECTED'
    : status === 'qr_ready'
    ? 'SCAN QR'
    : status === 'connecting' || status === 'reconnecting'
    ? 'CONNECTING...'
    : status === 'not_started'
    ? 'NOT PAIRED'
    : status === 'checking'
    ? 'CHECKING...'
    : 'DISCONNECTED';

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 mt-0.5">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-950">WhatsApp Baileys Connection</h4>
            <p className="text-[11px] text-zinc-500">
              Pair QueMyDJ&apos;s dedicated outbound WhatsApp number via DigitalOcean multi-session service.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${badgeClasses}`}>
            {badgeLabel}
          </span>
          <button
            type="button"
            onClick={() => checkStatus(false)}
            disabled={checking}
            title="Refresh connection status"
            className="p-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isConnected ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">
              Session <code className="font-mono font-bold">cuemydj</code> is connected and ready for outbound messages.
            </span>
          </div>

          <form onSubmit={handleSendTest} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-1">
            <input
              type="text"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="Phone (e.g. 08012345678)"
              className="md:col-span-3 px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <input
              type="text"
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              placeholder="Test message..."
              className="md:col-span-6 px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={sending || !testPhone.trim()}
              className="md:col-span-3 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Send Test</span>
            </button>
          </form>

          {sendResult && (
            <p className={`text-[11px] font-medium ${sendResult.ok ? 'text-emerald-700' : 'text-red-600'}`}>
              {sendResult.text}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
          {qrCode ? (
            <div className="p-3 rounded-xl border border-zinc-200 bg-white shadow-xs shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrCode}
                alt="WhatsApp pairing QR code"
                className="w-48 h-48 object-contain"
              />
            </div>
          ) : (
            <div className="w-48 h-48 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center gap-2 text-zinc-400 shrink-0">
              <QrCode className="w-10 h-10" />
              <span className="text-[11px] font-medium text-center px-3">
                Click below to generate a QR code
              </span>
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div className="space-y-1">
              <h5 className="text-xs font-bold text-zinc-950">Link a WhatsApp Number</h5>
              <ol className="text-[11px] text-zinc-600 space-y-1 list-decimal list-inside leading-relaxed">
                <li>Click <strong>Generate QR Code</strong> below.</li>
                <li>Open <strong>WhatsApp</strong> on the new phone.</li>
                <li>Go to <strong>Settings → Linked Devices → Link a Device</strong>.</li>
                <li>Scan the QR code — status updates automatically once linked.</li>
              </ol>
            </div>

            <button
              type="button"
              onClick={handleStartSession}
              disabled={loading}
              className="py-2 px-4 rounded-lg bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{qrCode ? 'Refresh QR Code' : 'Generate QR Code'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
