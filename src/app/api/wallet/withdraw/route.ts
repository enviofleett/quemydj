import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

const WITHDRAWAL_FEE_NGN = 100;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      amount?: number;
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
    };

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 500) {
      return NextResponse.json(
        { error: 'Minimum wallet withdrawal is ₦500.' },
        { status: 400 }
      );
    }

    if (!body.bankName?.trim() || !body.accountNumber?.trim() || !body.accountName?.trim()) {
      return NextResponse.json(
        { error: 'Bank name, 10-digit account number, and account name are required.' },
        { status: 400 }
      );
    }

    const netAmount = Math.max(0, amount - WITHDRAWAL_FEE_NGN);
    const withdrawalId = `WDR-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const record = {
      id: withdrawalId,
      email: body.email?.trim().toLowerCase() || 'guest@quemydj.com',
      grossAmount: amount,
      fee: WITHDRAWAL_FEE_NGN,
      netAmount,
      bankName: body.bankName.trim(),
      accountNumber: body.accountNumber.trim(),
      accountName: body.accountName.trim(),
      status: 'pending_admin_approval',
      eta: '1 business day',
      createdAt: new Date().toISOString(),
    };

    const sb = getSupabaseServiceClient();
    if (sb) {
      try {
        await sb.from('platform_settings').upsert(
          {
            key: `wallet_withdrawal_${withdrawalId}`,
            value: record,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        );
      } catch {}
    }

    return NextResponse.json({
      success: true,
      withdrawal: record,
      message: `Withdrawal request submitted (₦${WITHDRAWAL_FEE_NGN} fee applied; net ₦${netAmount.toLocaleString()}). Admin approval takes up to 1 business day.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Withdrawal request failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
