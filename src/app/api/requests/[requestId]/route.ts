import { NextRequest, NextResponse } from 'next/server';
import { RequestStatus } from '@/types';
import {
  createDisputeRecord,
  getSongRequestByIdOrRef,
  listDisputes,
  listSongRequests,
  updateSongRequest,
} from '@/services/serverDataStore';
import { SongRequest } from '@/types';
import { notifyGuestRequestStatusChange } from '@/utils/requestNotifications';

const QUEUED_STATUSES: ReadonlySet<RequestStatus> = new Set([
  'playing',
  'ready_to_play',
  'preparing',
  'accepted',
]);

async function computeQueuePosition(target: SongRequest): Promise<number | null> {
  if (!QUEUED_STATUSES.has(target.status) || !target.sessionId) {
    return null;
  }
  const sessionRequests = await listSongRequests({ sessionId: target.sessionId });
  const queued = sessionRequests
    .filter((r) => QUEUED_STATUSES.has(r.status))
    .sort((a, b) => {
      if (a.status === 'playing' && b.status !== 'playing') return -1;
      if (b.status === 'playing' && a.status !== 'playing') return 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  const index = queued.findIndex((r) => r.id === target.id);
  return index >= 0 ? index + 1 : null;
}

const VALID_STATUSES: ReadonlySet<RequestStatus> = new Set([
  'awaiting_payment',
  'payment_confirmed',
  'new_request',
  'accepted',
  'preparing',
  'ready_to_play',
  'playing',
  'played',
  'declined',
  'unavailable',
  'refund_pending',
  'refunded',
  'waiting',
]);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  try {
    const { requestId } = await context.params;
    const item = await getSongRequestByIdOrRef(requestId);
    if (!item) {
      return NextResponse.json({ error: 'Song request not found' }, { status: 404 });
    }
    const queuePosition = await computeQueuePosition(item);
    return NextResponse.json({
      request: item,
      ...(queuePosition !== null ? { queuePosition } : {}),
    });
  } catch (err) {
    console.error('[Request Detail API] GET error:', err);
    return NextResponse.json({ error: 'Failed to load request' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  try {
    const { requestId } = await context.params;
    const body = (await request.json()) as {
      status?: RequestStatus;
      declineReason?: string;
      feedbackGiven?: 'played_confirmed' | 'reported_problem';
      feedbackNote?: string;
    };

    const existing = await getSongRequestByIdOrRef(requestId);
    if (!existing) {
      return NextResponse.json({ error: 'Song request not found' }, { status: 404 });
    }

    if (body.status && !VALID_STATUSES.has(body.status)) {
      return NextResponse.json({ error: `Invalid request status: ${body.status}` }, { status: 400 });
    }

    const updates: Parameters<typeof updateSongRequest>[1] = {};
    if (body.status !== undefined) updates.status = body.status;
    if (body.declineReason !== undefined) updates.declineReason = body.declineReason;
    if (body.feedbackGiven !== undefined) updates.feedbackGiven = body.feedbackGiven;
    if (body.feedbackNote !== undefined) updates.feedbackNote = body.feedbackNote;

    if (body.status === 'refunded') {
      updates.refundTxId = `ref-${Date.now().toString(36)}`;
      updates.refundedAt = new Date().toISOString();
    }

    const updated = await updateSongRequest(requestId, updates);

    // Notify guest via WhatsApp & Email on DJ status transitions to 'accepted' or 'playing'
    let notifications = undefined;
    let queuePosition: number | null = null;
    if (
      updated &&
      body.status &&
      body.status !== existing.status &&
      (body.status === 'accepted' || body.status === 'playing')
    ) {
      try {
        if (body.status === 'accepted') {
          queuePosition = await computeQueuePosition(updated);
        }
        notifications = await notifyGuestRequestStatusChange(updated, body.status, {
          queuePosition: queuePosition ?? undefined,
        });
      } catch (notifyErr) {
        console.warn('[Request Detail API] Guest notification warning:', notifyErr);
      }
    }

    // Auto-open dispute record when guest reports a playback problem
    let createdDispute = null;
    if (body.feedbackGiven === 'reported_problem') {
      const existingDisputes = await listDisputes();
      const alreadyFiled = existingDisputes.some(
        (d) => d.requestId === existing.id || d.referenceCode === existing.referenceCode
      );
      if (!alreadyFiled) {
        createdDispute = await createDisputeRecord({
          requestId: existing.id,
          referenceCode: existing.referenceCode,
          venueId: existing.venueId,
          djId: existing.djId,
          guestName: existing.guestName,
          djName: existing.djName,
          venueName: existing.venueName,
          songTitle: `${existing.song.title} (${existing.song.artist})`,
          amount: existing.total,
          reason: body.feedbackNote?.trim() || 'Guest reported playback issue.',
        });
      }
    }

    return NextResponse.json({
      status: 'updated',
      request: updated,
      ...(queuePosition !== null ? { queuePosition } : {}),
      ...(notifications ? { notifications } : {}),
      ...(createdDispute ? { dispute: createdDispute } : {}),
    });
  } catch (err) {
    console.error('[Request Detail API] PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update song request' }, { status: 500 });
  }
}
