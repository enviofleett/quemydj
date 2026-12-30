import { SongRequest } from '@/types';
import { sendQueMyDJEmail } from '@/services/emailService';
import { sendWhatsAppMessage } from '@/services/whatsappService';

export type GuestNotifiableStatus = 'accepted' | 'playing';

function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://quemydj.com').replace(/\/+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildTrackUrl(referenceCode: string): string {
  return `${getAppBaseUrl()}/requests?ref=${encodeURIComponent(referenceCode)}`;
}

export interface RequestNotificationOptions {
  queuePosition?: number;
}

export function buildRequestStatusWhatsAppMessage(
  request: SongRequest,
  status: GuestNotifiableStatus,
  options?: RequestNotificationOptions
): string {
  const songLabel = `${request.song.title} — ${request.song.artist}`;
  const trackUrl = buildTrackUrl(request.referenceCode);

  if (status === 'accepted') {
    const lines = [
      `*Request Accepted!* 🎧`,
      ``,
      `Hi ${request.guestName}, *${request.djName}* accepted your request for *${songLabel}* at ${request.venueName}.`,
    ];
    if (options?.queuePosition && options.queuePosition > 0) {
      lines.push(`Queue position: *#${options.queuePosition}* on the playlist`);
    }
    lines.push(`Ref: ${request.referenceCode}`, ``, `Track your queue spot: ${trackUrl}`);
    return lines.join('\n');
  }

  return [
    `*Now Playing!* 🔥`,
    ``,
    `Hi ${request.guestName}, *${request.djName}* is spinning *${songLabel}* right now at ${request.venueName}!`,
    `Ref: ${request.referenceCode}`,
    ``,
    `Listen up & enjoy the vibe: ${trackUrl}`,
  ].join('\n');
}

export function buildRequestStatusEmail(
  request: SongRequest,
  status: GuestNotifiableStatus,
  options?: RequestNotificationOptions
): { subject: string; html: string } {
  const songTitle = escapeHtml(request.song.title);
  const songArtist = escapeHtml(request.song.artist);
  const djName = escapeHtml(request.djName);
  const venueName = escapeHtml(request.venueName);
  const guestName = escapeHtml(request.guestName);
  const ref = escapeHtml(request.referenceCode);
  const trackUrl = buildTrackUrl(request.referenceCode);

  const isPlaying = status === 'playing';
  const subject = isPlaying
    ? `Now Playing: ${request.song.title} — ${request.djName}`
    : `Request Accepted: ${request.song.title} — ${request.djName}`;

  const headline = isPlaying ? 'Your Track Is Playing Now!' : 'Your Request Was Accepted!';
  const bodyCopy = isPlaying
    ? `<strong>${djName}</strong> is spinning <strong>${songTitle}</strong> by ${songArtist} right now at <strong>${venueName}</strong>. Enjoy the vibe!`
    : `<strong>${djName}</strong> accepted your request for <strong>${songTitle}</strong> by ${songArtist} at <strong>${venueName}</strong>. It's lined up in the booth queue.`;
  const badge = isPlaying ? 'NOW PLAYING' : 'ACCEPTED';
  const accent = isPlaying ? '#10b981' : '#09090b';

  const queuePositionLine =
    !isPlaying && options?.queuePosition && options.queuePosition > 0
      ? `<p style="margin: 0 0 12px; font-size: 13px; color: #09090b;">Queue position: <strong>#${options.queuePosition}</strong> on the playlist</p>`
      : '';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px;">
      <div style="display: inline-block; padding: 4px 10px; border-radius: 999px; background: ${accent}; color: #ffffff; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; margin-bottom: 16px;">
        ${badge}
      </div>
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #09090b;">${headline}</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
        Hi ${guestName}, ${bodyCopy}
      </p>
      ${queuePositionLine}
      <p style="margin: 0 0 20px; font-size: 12px; color: #71717a;">
        Reference: <strong style="color: #09090b;">${ref}</strong>
      </p>
      <a href="${trackUrl}" style="display: inline-block; padding: 10px 18px; border-radius: 10px; background: #09090b; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600;">
        View Live Request
      </a>
      <p style="margin: 24px 0 0; font-size: 11px; color: #a1a1aa;">
        QueMyDJ — Powered by Zenbeatz
      </p>
    </div>
  `.trim();

  return { subject, html };
}

/**
 * Dispatches both WhatsApp and Email notifications to a guest when a DJ accepts
 * their song request or starts playing it. Safe to call without failing the API response.
 */
export async function notifyGuestRequestStatusChange(
  request: SongRequest,
  status: GuestNotifiableStatus,
  options?: RequestNotificationOptions
): Promise<{
  whatsappSent: boolean;
  emailSent: boolean;
}> {
  const tasks: Promise<unknown>[] = [];
  let whatsappIndex = -1;
  let emailIndex = -1;

  if (request.guestPhone?.trim()) {
    whatsappIndex = tasks.length;
    const message = buildRequestStatusWhatsAppMessage(request, status, options);
    tasks.push(sendWhatsAppMessage(request.guestPhone.trim(), message));
  }

  if (request.guestEmail?.trim()) {
    emailIndex = tasks.length;
    const { subject, html } = buildRequestStatusEmail(request, status, options);
    tasks.push(
      sendQueMyDJEmail({
        to: request.guestEmail.trim(),
        subject,
        html,
      })
    );
  }

  if (tasks.length === 0) {
    return { whatsappSent: false, emailSent: false };
  }

  const results = await Promise.allSettled(tasks);

  const waResult = whatsappIndex >= 0 ? results[whatsappIndex] : undefined;
  const emailResult = emailIndex >= 0 ? results[emailIndex] : undefined;

  const whatsappSent =
    waResult?.status === 'fulfilled' &&
    Boolean((waResult.value as { success?: boolean })?.success);

  const emailSent =
    emailResult?.status === 'fulfilled' &&
    Boolean((emailResult.value as { success?: boolean })?.success);

  return { whatsappSent, emailSent };
}
