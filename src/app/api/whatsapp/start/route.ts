import { NextResponse } from 'next/server';
import { startWhatsAppSession } from '@/services/whatsappService';

export async function POST() {
  const result = await startWhatsAppSession();
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, data: result.data },
      { status: result.status }
    );
  }
  return NextResponse.json({ ok: true, ...(result.data || {}) });
}
