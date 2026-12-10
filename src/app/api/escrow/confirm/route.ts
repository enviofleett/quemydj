import { NextRequest, NextResponse } from 'next/server';
import { getSongRequestByIdOrRef, updateSongRequest } from '@/services/serverDataStore';
import { calculateCommissionSplit, getPlatformDefaultCommissionSplit } from '@/services/financeService';
import { ESCROW_AUTO_CONFIRM_MS, releaseEscrowForRequest } from '@/services/escrowService';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      requestId?: string;
      djRecipientCode?: string;
      venueRecipientCode?: string;
      adminRecipientCode?: string;
      agentRecipientCode?: string;
      agentPercentage?: number;
      autoConfirm?: boolean;
    };

    if (!body.requestId) {
      return NextResponse.json({ error: 'requestId is required' }, { status: 400 });
    }

    const songReq = await getSongRequestByIdOrRef(body.requestId);
    if (!songReq) {
      return NextResponse.json({ error: 'Song request not found' }, { status: 404 });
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

    const splitBreakdown = calculateCommissionSplit(
      songReq.total,
      getPlatformDefaultCommissionSplit(),
      0
    );

    const release = await releaseEscrowForRequest({
      requestId: songReq.id,
      splitBreakdown,
      recipients: {
        djRecipientCode: body.djRecipientCode,
        venueRecipientCode: body.venueRecipientCode,
        adminRecipientCode: body.adminRecipientCode || process.env.PAYSTACK_ADMIN_RECIPIENT_CODE,
        agentRecipientCode: body.agentRecipientCode,
        agentPercentage: body.agentPercentage,
      },
    });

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
