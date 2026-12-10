import { NextRequest, NextResponse } from 'next/server';
import { sendQueMyDJEmail } from '@/services/emailService';
import { generateBankSetupEmail } from '@/utils/emailTemplates';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      name?: string;
      handle?: string;
      role?: string;
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
      subaccountCode?: string;
    };

    let email = body.email?.trim().toLowerCase();
    if (!email && (body.handle || body.name)) {
      const supabase = getSupabaseServiceClient();
      if (supabase) {
        const { data: listData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const cleanHandle = (body.handle || '').replace(/^@+/, '').toLowerCase();
        const cleanName = (body.name || '').toLowerCase();
        const matched = listData?.users?.find((u) => {
          const metaHandle = String(u.user_metadata?.handle || '').replace(/^@+/, '').toLowerCase();
          const metaName = String(u.user_metadata?.name || '').toLowerCase();
          return (cleanHandle && metaHandle === cleanHandle) || (cleanName && metaName === cleanName);
        });
        if (matched?.email) {
          email = matched.email.toLowerCase();
        }
      }
    }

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
