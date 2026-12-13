import { NextRequest, NextResponse } from 'next/server';

// Default Fish Audio deep male voice reference ID (Brian) — can be overridden via FISH_AUDIO_VOICE_ID
const DEFAULT_DEEP_MALE_VOICE_ID = 'c494e0005f3544f3b1bf98c6ffb4c645';

export async function POST(req: NextRequest) {
  const apiKey = process.env.FISH_AUDIO_API_KEY?.trim() || process.env.FISHAUDIO_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'FISH_AUDIO_API_KEY is not configured.' },
      { status: 503 }
    );
  }

  try {
    const { text } = (await req.json()) as { text?: string };
    const cleanText = typeof text === 'string' ? text.trim() : '';
    if (!cleanText) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 });
    }

    const referenceId =
      process.env.FISH_AUDIO_VOICE_ID?.trim() || DEFAULT_DEEP_MALE_VOICE_ID;

    const res = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: cleanText,
        reference_id: referenceId,
        format: 'mp3',
        latency: 'normal',
        prosody: { speed: 1.05, volume: 0 },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return NextResponse.json(
        { error: `Fish Audio TTS failed (${res.status}): ${errText}` },
        { status: res.status }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Fish Audio TTS error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
