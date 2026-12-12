import { NextRequest, NextResponse } from 'next/server';
import { ClubVenue, VenueCommissionSplit } from '@/types';
import {
  computeVenueEarningsReport,
  DEFAULT_COMMISSION_SPLIT,
  validateCommissionSplit,
} from '@/services/financeService';
import {
  createVenueRecord,
  listDjs,
  listSongRequests,
  listVenues,
  updateVenueCommissionSplit,
} from '@/services/serverDataStore';

export async function GET(request: NextRequest) {
  try {
    const venueId = request.nextUrl.searchParams.get('venueId')?.trim();
    const [venues, requests, djs] = await Promise.all([
      listVenues(),
      listSongRequests(),
      listDjs(),
    ]);

    const filtered = venueId
      ? venues.filter((v) => v.id === venueId || v.slug === venueId)
      : venues;

    if (venueId && filtered.length === 0) {
      return NextResponse.json({ error: `Venue '${venueId}' not found` }, { status: 404 });
    }

    const enriched = filtered.map((venue) => ({
      ...venue,
      earningsReport: computeVenueEarningsReport(venue, requests, djs),
    }));

    return NextResponse.json({
      venues: enriched,
      count: enriched.length,
    });
  } catch (err) {
    console.error('[Venue API] GET error:', err);
    return NextResponse.json({ error: 'Failed to load venues' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<ClubVenue>;
    if (!body.name || !body.city || !body.ownerName || !body.ownerEmail) {
      return NextResponse.json(
        { error: 'Missing required fields: name, city, ownerName, ownerEmail' },
        { status: 400 }
      );
    }

    const split: VenueCommissionSplit = body.commissionSplit || DEFAULT_COMMISSION_SPLIT;
    const splitCheck = validateCommissionSplit(split);
    if (!splitCheck.valid) {
      return NextResponse.json({ error: splitCheck.error }, { status: 400 });
    }

    const slug =
      body.slug ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const created = await createVenueRecord({
      name: body.name.trim(),
      slug,
      address: body.address?.trim() || '',
      city: body.city.trim(),
      coverImage:
        body.coverImage ||
        'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?q=80&w=1200&auto=format&fit=crop',
      ownerName: body.ownerName.trim(),
      ownerEmail: body.ownerEmail.trim(),
      ownerPhone: body.ownerPhone?.trim() || '',
      bankDetails: body.bankDetails || {
        bankName: '',
        accountNumber: '',
        accountName: '',
      },
      commissionSplit: split,
      activeDjId: body.activeDjId,
      status: body.status || 'active',
      rating: body.rating ?? 4.8,
      paystackSubaccountCode: body.paystackSubaccountCode,
      paystackSplitCode: body.paystackSplitCode,
      paystackRecipientCode: body.paystackRecipientCode,
    });

    return NextResponse.json({ status: 'created', venue: created }, { status: 201 });
  } catch (err) {
    console.error('[Venue API] POST error:', err);
    return NextResponse.json({ error: 'Failed to register venue' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      venueId?: string;
      venueName?: string;
      city?: string;
      ownerName?: string;
      ownerEmail?: string;
      commissionSplit?: VenueCommissionSplit;
      bankDetails?: {
        bankName: string;
        bankCode?: string;
        accountNumber: string;
        accountName: string;
      };
      paystackSubaccountCode?: string;
      paystackRecipientCode?: string;
      updatedBy?: string;
    };

    if (!body.venueId) {
      return NextResponse.json({ error: 'venueId is required' }, { status: 400 });
    }

    const { getSupabaseServiceClient } = await import('@/services/supabaseClient');
    const supabase = getSupabaseServiceClient();

    // Update or upsert bank & Paystack subaccount/recipient details in Supabase `venues`
    if (
      supabase &&
      (body.bankDetails || body.paystackSubaccountCode || body.paystackRecipientCode)
    ) {
      const { data: existingRow } = await supabase
        .from('venues')
        .select('id')
        .eq('id', body.venueId)
        .maybeSingle();

      if (existingRow) {
        const patchPayload: Record<string, unknown> = {};
        if (body.bankDetails) patchPayload.bank_details = body.bankDetails;
        if (body.paystackSubaccountCode) {
          patchPayload.paystack_subaccount_code = body.paystackSubaccountCode;
        }
        if (body.paystackRecipientCode) {
          patchPayload.paystack_recipient_code = body.paystackRecipientCode;
        }
        await supabase.from('venues').update(patchPayload).eq('id', body.venueId);
      } else {
        const displayName = body.venueName?.trim() || body.ownerName?.trim() || 'Partner Venue';
        const slugBase =
          displayName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'venue';
        const slug = `${slugBase}-${body.venueId.slice(0, 6)}`;
        await supabase.from('venues').upsert(
          {
            id: body.venueId,
            name: displayName,
            slug,
            address: 'Main Lounge',
            city: body.city?.trim() || 'Lagos',
            owner_name: body.ownerName?.trim() || displayName,
            owner_email: body.ownerEmail?.trim() || 'venue@quemydj.com',
            bank_details: body.bankDetails || {},
            paystack_subaccount_code: body.paystackSubaccountCode || null,
            paystack_recipient_code: body.paystackRecipientCode || null,
            status: 'active',
          },
          { onConflict: 'id' }
        );
        await supabase.from('venue_commission_splits').upsert(
          {
            venue_id: body.venueId,
            venue_percentage: 20,
            dj_percentage: 50,
            platform_percentage: 30,
          },
          { onConflict: 'venue_id' }
        );
      }
    }

    if (body.commissionSplit) {
      const check = validateCommissionSplit(body.commissionSplit);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }

      const updated = await updateVenueCommissionSplit(
        body.venueId,
        body.commissionSplit,
        body.updatedBy || 'venue_admin'
      );
      if (!updated && !supabase) {
        return NextResponse.json({ error: 'Venue not found' }, { status: 404 });
      }
      return NextResponse.json({ status: 'updated', venue: updated });
    }

    return NextResponse.json({
      status: 'updated',
      venueId: body.venueId,
      paystackSubaccountCode: body.paystackSubaccountCode || null,
      paystackRecipientCode: body.paystackRecipientCode || null,
    });
  } catch (err) {
    console.error('[Venue API] PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update venue' }, { status: 500 });
  }
}
