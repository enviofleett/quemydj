import { NextRequest, NextResponse } from 'next/server';

// Default Fish Audio deep male voice reference ID (can be overridden via FISH_AUDIO_VOICE_ID)
const DEFAULT_DEEP_MALE_VOICE_ID = '802e3bc2b27e49c2995d23ef70e6ac89';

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
        model: 's1',
      },
      body: JSON.stringify({
        text: cleanText,
        reference_id: referenceId,
        format: 'mp3',
        mp3_bitrate: 128,
        normalize: true,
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
