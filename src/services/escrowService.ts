import crypto from 'crypto';
import { getPaystackConfig } from '@/services/paystackService';
import { SplitBreakdown } from '@/services/financeService';

export const ESCROW_AUTO_CONFIRM_MS = 60 * 60 * 1000; // 60 minutes

export interface EscrowRecipients {
  djRecipientCode?: string;
  venueRecipientCode?: string;
  adminRecipientCode?: string;
  agentRecipientCode?: string;
  agentPercentage?: number;
}

export interface EscrowTransferResult {
  role: 'dj' | 'venue' | 'admin' | 'agent';
  amountKobo: number;
  recipientCode: string;
  reference: string;
  status: 'success' | 'failed' | 'skipped';
  error?: string;
}

async function sendPaystackTransfer(params: {
  secretKey: string;
  amountKobo: number;
  recipientCode: string;
  reason: string;
  reference: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (params.amountKobo < 10000) {
    // Paystack minimum transfer is ₦100 (10,000 kobo)
    return { ok: false, error: 'Below Paystack minimum transfer threshold (₦100).' };
  }

  const res = await fetch('https://api.paystack.co/transfer', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      source: 'balance',
      amount: params.amountKobo,
      recipient: params.recipientCode,
      reason: params.reason,
      reference: params.reference,
    }),
  });

  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string } | null;
  if (!res.ok || !json?.status) {
    return { ok: false, error: json?.message || 'Paystack transfer failed' };
  }
  return { ok: true };
}

export async function releaseEscrowForRequest(params: {
  requestId: string;
  splitBreakdown: SplitBreakdown;
  recipients: EscrowRecipients;
  reason?: string;
}): Promise<{ released: boolean; transfers: EscrowTransferResult[] }> {
  const { secretKey, isConfigured } = getPaystackConfig();
  const transfers: EscrowTransferResult[] = [];

  const agentKobo =
    params.recipients.agentRecipientCode && params.recipients.agentPercentage
      ? Math.round((params.splitBreakdown.grossKobo * params.recipients.agentPercentage) / 100)
      : 0;
  const adminKobo = Math.max(0, params.splitBreakdown.platformKobo - agentKobo);

  const targets: Array<{
    role: 'dj' | 'venue' | 'admin' | 'agent';
    amountKobo: number;
    recipientCode?: string;
  }> = [
    { role: 'dj', amountKobo: params.splitBreakdown.djKobo, recipientCode: params.recipients.djRecipientCode },
    { role: 'venue', amountKobo: params.splitBreakdown.venueKobo, recipientCode: params.recipients.venueRecipientCode },
    { role: 'admin', amountKobo: adminKobo, recipientCode: params.recipients.adminRecipientCode },
    { role: 'agent', amountKobo: agentKobo, recipientCode: params.recipients.agentRecipientCode },
  ];

  for (const target of targets) {
    if (!target.recipientCode || target.amountKobo <= 0) continue;
    const reference = `CMDJ-ESC-${target.role.toUpperCase()}-${Date.now()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    if (!isConfigured || !secretKey) {
      transfers.push({
        role: target.role,
        amountKobo: target.amountKobo,
        recipientCode: target.recipientCode,
        reference,
        status: process.env.NODE_ENV === 'production' ? 'failed' : 'skipped',
        error: process.env.NODE_ENV === 'production' ? 'PAYSTACK_SECRET_KEY missing' : 'Simulation mode',
      });
      continue;
    }

    const result = await sendPaystackTransfer({
      secretKey,
      amountKobo: target.amountKobo,
      recipientCode: target.recipientCode,
      reason: params.reason || `QueMyDJ Escrow Release (${params.requestId})`,
      reference,
    });

    transfers.push({
      role: target.role,
      amountKobo: target.amountKobo,
      recipientCode: target.recipientCode,
      reference,
      status: result.ok ? 'success' : 'failed',
      error: result.error,
    });
  }

  return {
    released: transfers.some((t) => t.status === 'success' || t.status === 'skipped'),
    transfers,
  };
}
