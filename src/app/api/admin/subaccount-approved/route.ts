import { NextRequest, NextResponse } from 'next/server';
import { sendQueMyDJEmail } from '@/services/emailService';
import { generateBankSetupEmail } from '@/utils/emailTemplates';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      name?: string;
      role?: string;
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
      subaccountCode?: string;
    };

    const email = body.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 });
    }

    const emailPayload = generateBankSetupEmail({
      recipientName: body.name || body.accountName || 'Partner',
      role: body.role || 'dj',
      bankName: body.bankName || 'Linked Bank Account',
      accountNumber: body.accountNumber || '••••',
      accountName: body.accountName || body.name || 'Verified Account',
      subaccountCode: body.subaccountCode,
    });

    const delivery = await sendQueMyDJEmail({
      to: email,
      subject: 'QueMyDJ — Your Payout Subaccount Is Verified & Active',
      html: emailPayload.html,
    });

    if (!delivery.success) {
      return NextResponse.json(
        { error: delivery.error || 'Failed to send approval notification' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Approval notification sent to ${email}.`,
      delivery,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send notification';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
