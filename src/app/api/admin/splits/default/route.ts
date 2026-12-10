import { NextRequest, NextResponse } from 'next/server';
import {
  getPlatformDefaultCommissionSplit,
  setPlatformDefaultCommissionSplit,
  validateCommissionSplit,
} from '@/services/financeService';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

export async function GET() {
  const supabase = getSupabaseServiceClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'default_split')
        .maybeSingle();
      if (data?.value) {
        const val = data.value as {
          djPercentage?: number;
          venuePercentage?: number;
          platformPercentage?: number;
          defaultTrackPrice?: number;
        };
        if (
          typeof val.djPercentage === 'number' &&
          typeof val.venuePercentage === 'number' &&
          typeof val.platformPercentage === 'number'
        ) {
          setPlatformDefaultCommissionSplit({
            djPercentage: val.djPercentage,
            venuePercentage: val.venuePercentage,
            platformPercentage: val.platformPercentage,
          });
          return NextResponse.json({
            success: true,
            defaultSplit: val,
            source: 'supabase',
          });
        }
      }
    } catch {}
  }

  const defaultSplit = getPlatformDefaultCommissionSplit();
  return NextResponse.json({
    success: true,
    defaultSplit,
    source: 'memory',
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { djPercentage, venuePercentage, platformPercentage, defaultTrackPrice, updatedBy } = body;

    const newSplit = {
      djPercentage: Number(djPercentage),
      venuePercentage: Number(venuePercentage),
      platformPercentage: Number(platformPercentage),
    };

    const validation = validateCommissionSplit(newSplit);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = setPlatformDefaultCommissionSplit(newSplit);
    const persistedPayload = {
      ...result.split,
      ...(typeof defaultTrackPrice === 'number' && defaultTrackPrice >= 500
        ? { defaultTrackPrice }
        : {}),
    };

    const supabase = getSupabaseServiceClient();
    if (supabase) {
      try {
        await supabase
          .from('platform_settings')
          .upsert(
            {
              key: 'default_split',
              value: persistedPayload,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
          );
      } catch {}
    }

    return NextResponse.json({
      success: true,
      defaultSplit: persistedPayload,
      message: `Default platform commission split successfully updated by ${updatedBy || 'Super Admin'}.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update default commission split';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
