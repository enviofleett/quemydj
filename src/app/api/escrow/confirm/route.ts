import { NextRequest, NextResponse } from 'next/server';
import {
  findVenueForContext,
  getDjById,
  getSongRequestByIdOrRef,
  updateSongRequest,
} from '@/services/serverDataStore';
import { calculateCommissionSplit, getPlatformDefaultCommissionSplit } from '@/services/financeService';
import { ESCROW_AUTO_CONFIRM_MS, releaseEscrowForRequest } from '@/services/escrowService';

const releasedEscrowIds = new Set<string>();

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      requestId?: string;
      autoConfirm?: boolean;
    };

    if (!body.requestId) {
      return NextResponse.json({ error: 'requestId is required' }, { status: 400 });
    }

    const songReq = await getSongRequestByIdOrRef(body.requestId);
    if (!songReq) {
      return NextResponse.json({ error: 'Song request not found' }, { status: 404 });
    }

    if (releasedEscrowIds.has(songReq.id)) {
      return NextResponse.json({
        success: true,
        idempotent: true,
        requestId: songReq.id,
        message: 'Escrow already released for this request.',
      });
    }

    if (songReq.status !== 'played') {
      return NextResponse.json(
        { error: 'Escrow can only be released after the DJ marks the song as played.' },
        { status: 400 }
      );
    }

    if (body.autoConfirm && songReq.createdAt) {
      const elapsed = Date.now() - new Date(songReq.createdAt).getTime();
      if (elapsed < ESCROW_AUTO_CONFIRM_MS) {
        return NextResponse.json(
          {
            released: false,
            remainingMs: ESCROW_AUTO_CONFIRM_MS - elapsed,
            message: '60-minute guest confirmation window has not elapsed yet.',
          },
          { status: 202 }
        );
      }
    }

    const dj = await getDjById(songReq.djId);
    const venue = await findVenueForContext({
      venueId: songReq.venueId,
      venueName: dj?.currentVenue?.name,
      djId: dj?.id,
    });

    const platformDefault = getPlatformDefaultCommissionSplit();
    const splitRule = venue?.commissionSplit || {
      venuePercentage: 0,
      djPercentage: platformDefault.djPercentage + platformDefault.venuePercentage,
      platformPercentage: platformDefault.platformPercentage,
    };
    const splitBreakdown = calculateCommissionSplit(songReq.total, splitRule, 0);

    // Auto-lookup onboarding agent & rev-share % for this DJ
    let agentRecipientCode: string | undefined;
    let agentPercentage: number | undefined;
    try {
      const { getSupabaseServiceClient } = await import('@/services/supabaseClient');
      const sb = getSupabaseServiceClient();
      if (sb && dj?.id) {
        const { data: refRow } = await sb
          .from('dj_referrals')
          .select('agent_id')
          .eq('dj_id', dj.id)
          .maybeSingle();
        if (refRow?.agent_id) {
          const { data: agentRow } = await sb
            .from('onboarding_agents')
            .select('bank_details')
            .eq('id', refRow.agent_id)
            .maybeSingle();
          const rc = (agentRow?.bank_details as { recipientCode?: string } | null)?.recipientCode;
          if (rc) {
            agentRecipientCode = rc;
            const { data: policyRow } = await sb
              .from('platform_settings')
              .select('value')
              .eq('key', 'referral_policy')
              .maybeSingle();
            const revShare = (policyRow?.value as { defaultRevSharePercent?: number } | null)?.defaultRevSharePercent;
            agentPercentage = typeof revShare === 'number' ? revShare : 20;
          }
        }
      }
    } catch {}

    const release = await releaseEscrowForRequest({
      requestId: songReq.id,
      splitBreakdown,
      recipients: {
        djRecipientCode: dj?.paystackRecipientCode,
        venueRecipientCode: venue?.paystackRecipientCode,
        adminRecipientCode: process.env.PAYSTACK_ADMIN_RECIPIENT_CODE,
        agentRecipientCode,
        agentPercentage,
      },
    });

    if (release.released) {
      releasedEscrowIds.add(songReq.id);
    }

    await updateSongRequest(songReq.id, {
      status: 'played',
    });

    return NextResponse.json({
      success: true,
      requestId: songReq.id,
      autoConfirmWindowMinutes: 60,
      ...release,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Escrow confirmation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
