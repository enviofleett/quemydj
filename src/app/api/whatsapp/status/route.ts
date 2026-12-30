import { NextResponse } from 'next/server';
import { getWhatsAppSessionStatus } from '@/services/whatsappService';

export async function GET() {
  const result = await getWhatsAppSessionStatus();
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, data: result.data },
      { status: result.status }
    );
  }
  return NextResponse.json({ ok: true, ...(result.data || {}) });
}
