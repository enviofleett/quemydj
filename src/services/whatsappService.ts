/**
 * Server-side client for the DigitalOcean `whatsapp-multi-service` (Baileys).
 * Outbound messaging and session management only (no inbound webhook).
 */

export interface WhatsAppSendResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface WhatsAppSessionStatus {
  sessionId: string;
  status: string;
  [key: string]: unknown;
}

function getConfig() {
  const baseUrl = (process.env.WHATSAPP_SERVICE_URL || '').replace(/\/+$/, '');
  const sessionId = process.env.WHATSAPP_SESSION_ID || 'cuemydj';
  return { baseUrl, sessionId };
}

/**
 * Formats a phone number to digits-only, matching `whatsapp-multi-service`'s
 * convention (10-digit numbers default to Nigerian prefix 234).
 */
export function formatWhatsAppPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11 && cleaned.startsWith('0')) {
    cleaned = '234' + cleaned.slice(1);
  } else if (cleaned.length === 10) {
    cleaned = '234' + cleaned;
  }
  return cleaned;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(getConfig().baseUrl);
}

async function request<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const { baseUrl } = getConfig();
  if (!baseUrl) {
    return {
      ok: false,
      status: 503,
      error: 'WHATSAPP_SERVICE_URL is not configured in environment variables.',
    };
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      cache: 'no-store',
    });

    const text = await res.text();
    let parsed: unknown = undefined;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = text;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: parsed as T,
        error: typeof parsed === 'object' && parsed && 'error' in parsed
          ? String((parsed as { error: unknown }).error)
          : `WhatsApp service returned HTTP ${res.status}`,
      };
    }

    return { ok: true, status: res.status, data: parsed as T };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : 'Failed to reach WhatsApp service.',
    };
  }
}

/**
 * Send an outbound WhatsApp text message via `whatsapp-multi-service`.
 */
export async function sendWhatsAppMessage(to: string, message: string): Promise<WhatsAppSendResult> {
  const { sessionId } = getConfig();
  const formattedTo = formatWhatsAppPhone(to);

  if (!formattedTo) {
    return { success: false, error: 'Invalid recipient phone number.' };
  }
  if (!message.trim()) {
    return { success: false, error: 'Message text cannot be empty.' };
  }

  const res = await request('/api/messages/send', {
    method: 'POST',
    body: JSON.stringify({
      sessionId,
      to: formattedTo,
      message,
    }),
  });

  if (!res.ok) {
    return { success: false, error: res.error, data: res.data };
  }

  return { success: true, data: res.data };
}

/**
 * Start (or reconnect) the configured WhatsApp session.
 * Returns a base64 QR code when authentication is required.
 */
export async function startWhatsAppSession() {
  const { sessionId } = getConfig();
  return request<{ status: string; qr?: string }>('/api/sessions/start', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}

/**
 * Get the connection status of the configured WhatsApp session.
 */
export async function getWhatsAppSessionStatus() {
  const { sessionId } = getConfig();
  return request<WhatsAppSessionStatus>(`/api/sessions/${encodeURIComponent(sessionId)}/status`, {
    method: 'GET',
  });
}

/**
 * Stop the configured WhatsApp session.
 */
export async function stopWhatsAppSession() {
  const { sessionId } = getConfig();
  return request(`/api/sessions/${encodeURIComponent(sessionId)}/stop`, {
    method: 'POST',
  });
}
