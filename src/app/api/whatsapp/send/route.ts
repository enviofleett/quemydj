import { NextResponse } from 'next/server';
import { sendWhatsAppMessage } from '@/services/whatsappService';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { to, message } = body ?? {};

    if (typeof to !== 'string' || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Both "to" and "message" strings are required.' },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppMessage(to, message);
    return NextResponse.json(result, { status: result.success ? 200 : 502 });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Invalid request payload.',
      },
      { status: 400 }
    );
  }
}
