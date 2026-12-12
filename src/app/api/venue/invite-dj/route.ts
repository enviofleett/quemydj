import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseServiceClient } from '@/services/supabaseClient';
import { sendQueMyDJEmail } from '@/services/emailService';
import { getPlatformDefaultCommissionSplit } from '@/services/financeService';

export async function POST(req: NextRequest) {
  const serviceClient = getSupabaseServiceClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: 'Supabase service client is not configured.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      venueId?: string;
      venueName?: string;
      venueCity?: string;
      venueAddress?: string;
      venueOwnerEmail?: string;
      djName?: string;
      djHandle?: string;
      djEmail?: string;
      djPhone?: string;
      basePrice?: number;
      venueSharePercent?: number;
      genres?: string[] | string;
    };

    const venueId = String(body.venueId || '').trim();
    const venueName = String(body.venueName || '').trim() || 'Partner Venue';
    const venueCity = String(body.venueCity || '').trim() || 'Lagos';
    const venueAddress = String(body.venueAddress || '').trim() || 'Main Lounge';
    const venueOwnerEmail = String(body.venueOwnerEmail || '').trim() || 'venue@quemydj.com';

    const djName = String(body.djName || '').trim();
    const djEmail = String(body.djEmail || '').trim().toLowerCase();
    const djPhone = String(body.djPhone || '').trim();

    if (!venueId) {
      return NextResponse.json(
        { error: 'Please sign in to your Venue Owner account before inviting a DJ.' },
        { status: 401 }
      );
    }
    if (!djName) {
      return NextResponse.json({ error: 'DJ stage name is required.' }, { status: 400 });
    }
    if (!djEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(djEmail)) {
      return NextResponse.json(
        { error: 'A valid DJ email address is required to send login & activation details.' },
        { status: 400 }
      );
    }

    const resolvedBasePrice =
      typeof body.basePrice === 'number' && body.basePrice >= 500
        ? Math.round(body.basePrice)
        : 5000;

    const resolvedGenres = Array.isArray(body.genres)
      ? body.genres.map((g) => String(g).trim()).filter(Boolean)
      : typeof body.genres === 'string'
        ? body.genres
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean)
        : ['Afrobeats', 'Amapiano'];

    // 1. Load platform commission percentage from Supabase `platform_settings` (defaults to 30%)
    let platformPercentage = getPlatformDefaultCommissionSplit().platformPercentage || 30;
    try {
      const { data: settingRow } = await serviceClient
        .from('platform_settings')
        .select('value')
        .eq('key', 'default_split')
        .maybeSingle();
      const dbPlatformPct = (settingRow?.value as { platformPercentage?: number } | null)
        ?.platformPercentage;
      if (typeof dbPlatformPct === 'number' && dbPlatformPct >= 0 && dbPlatformPct < 100) {
        platformPercentage = dbPlatformPct;
      }
    } catch {}

    const availablePool = Math.max(0, 100 - platformPercentage);
    const requestedVenueShare =
      typeof body.venueSharePercent === 'number' && !Number.isNaN(body.venueSharePercent)
        ? Math.round(body.venueSharePercent * 100) / 100
        : Math.min(20, availablePool);

    if (requestedVenueShare < 0 || requestedVenueShare > availablePool) {
      return NextResponse.json(
        {
          error: `Club share must be between 0% and ${availablePool}% (Platform retains ${platformPercentage}%).`,
        },
        { status: 400 }
      );
    }

    const venuePercentage = requestedVenueShare;
    const djPercentage = Math.round((availablePool - venuePercentage) * 100) / 100;

    // 2. Ensure `public.venues` row exists and save the venue/DJ commission split
    const venueSlugBase =
      venueName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'venue';
    const venueSlug = `${venueSlugBase}-${venueId.slice(0, 6)}`;

    const { data: existingVenue } = await serviceClient
      .from('venues')
      .select('id, active_dj_id')
      .eq('id', venueId)
      .maybeSingle();

    if (!existingVenue) {
      await serviceClient.from('venues').upsert(
        {
          id: venueId,
          name: venueName,
          slug: venueSlug,
          address: venueAddress,
          city: venueCity,
          owner_name: venueName,
          owner_email: venueOwnerEmail,
          bank_details: {},
          status: 'active',
        },
        { onConflict: 'id' }
      );
    }

    await serviceClient.from('venue_commission_splits').upsert(
      {
        venue_id: venueId,
        venue_percentage: venuePercentage,
        dj_percentage: djPercentage,
        platform_percentage: platformPercentage,
        updated_by: venueOwnerEmail,
      },
      { onConflict: 'venue_id' }
    );

    // 3. Create or link the DJ's Supabase Auth account
    let targetUserId = '';
    let isExistingAccount = false;
    const tempPassword = `QMDJ-${crypto.randomBytes(3).toString('hex').toUpperCase()}!`;

    const { data: listData } = await serviceClient.auth.admin.listUsers({ perPage: 500 });
    const existingAuthUser = (listData?.users || []).find(
      (u) => u.email?.toLowerCase() === djEmail
    );

    if (existingAuthUser) {
      isExistingAccount = true;
      targetUserId = existingAuthUser.id;
      await serviceClient.auth.admin.updateUserById(existingAuthUser.id, {
        user_metadata: {
          ...(existingAuthUser.user_metadata || {}),
          role: 'dj',
          name: djName,
          ...(djPhone ? { phone: djPhone } : {}),
          basePrice: resolvedBasePrice,
          genres: resolvedGenres.length > 0 ? resolvedGenres : ['Afrobeats', 'Amapiano'],
          venueId,
          venueName,
        },
      });
    } else {
      const { data: createdAuth, error: createErr } =
        await serviceClient.auth.admin.createUser({
          email: djEmail,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            role: 'dj',
            name: djName,
            ...(djPhone ? { phone: djPhone } : {}),
            basePrice: resolvedBasePrice,
            genres: resolvedGenres.length > 0 ? resolvedGenres : ['Afrobeats', 'Amapiano'],
            venueId,
            venueName,
          },
        });

      if (createErr || !createdAuth?.user) {
        return NextResponse.json(
          { error: createErr?.message || 'Failed to create DJ login account.' },
          { status: 400 }
        );
      }
      targetUserId = createdAuth.user.id;
    }

    // 4. Upsert the DJ profile into `public.djs` linked to this venue
    const slugBase = djName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'dj';
    const rawHandle = String(body.djHandle || '').trim();
    const cleanHandle = rawHandle
      ? rawHandle.startsWith('@')
        ? rawHandle
        : `@${rawHandle}`
      : `@${slugBase}${targetUserId.slice(0, 4)}`;

    const sessionId = `session-${targetUserId.slice(0, 8)}`;
    const liveSession = {
      id: sessionId,
      title: `${djName} Live at ${venueName}`,
      startTime: '10:00 PM',
      endTime: '04:00 AM',
      isAcceptingRequests: true,
      basePrice: resolvedBasePrice,
      serviceFee: 500,
      passcode: '',
      requestRules: [],
    };

    const { error: djUpsertErr } = await serviceClient.from('djs').upsert(
      {
        id: targetUserId,
        name: djName,
        handle: cleanHandle,
        avatar_url: '/brand-logo-circle.png',
        banner_url:
          'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1600&auto=format&fit=crop',
        bio: `Resident DJ at ${venueName}.`,
        genres: resolvedGenres.length > 0 ? resolvedGenres : ['Afrobeats', 'Amapiano'],
        current_venue: {
          name: venueName,
          city: venueCity,
          address: venueAddress,
        },
        active_session_id: sessionId,
        is_accepting_requests: false,
        base_price: resolvedBasePrice,
        service_fee: 500,
        live_session: liveSession,
        status: 'active',
      },
      { onConflict: 'id' }
    );

    if (djUpsertErr) {
      console.error('[venue/invite-dj] Failed to upsert public.djs:', djUpsertErr);
    }

    if (!existingVenue?.active_dj_id) {
      await serviceClient
        .from('venues')
        .update({ active_dj_id: targetUserId })
        .eq('id', venueId);
    }

    // 5. Send branded QueMyDJ Invitation Email to the DJ
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.quemydj.com';
    const loginUrl = `${appUrl}/login?role=dj&redirect=/dj/workstation`;

    const credentialsHtml = isExistingAccount
      ? `<p style="margin:0 0 8px;font-size:13px;color:#374151;"><strong>Login Email:</strong> ${djEmail}</p>
         <p style="margin:0;font-size:12px;color:#6b7280;">Use your existing QueMyDJ password to sign in (or click Forgot Password on the login screen).</p>`
      : `<p style="margin:0 0 6px;font-size:13px;color:#374151;"><strong>Login Email:</strong> ${djEmail}</p>
         <p style="margin:0;font-size:13px;color:#374151;"><strong>Temporary Password:</strong> <code style="background:#e5e7eb;padding:2px 6px;border-radius:4px;font-weight:700;">${tempPassword}</code></p>`;

    const emailResult = await sendQueMyDJEmail({
      to: djEmail,
      subject: `${venueName} invited you as a Resident DJ on QueMyDJ`,
      html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:8px;">QueMyDJ Venue Roster Invitation</div>
        <h2 style="margin:0 0 12px;font-size:20px;color:#111827;">Hey ${djName}, you're on the roster at ${venueName}!</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
          <strong>${venueName}</strong> has added you as an official Resident DJ on <strong>QueMyDJ</strong>. Guests at the venue can scan your booth QR code to request songs and pay live.
        </p>
        <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <p style="margin:0 0 6px;font-size:13px;color:#111827;"><strong>Booth Handle:</strong> ${cleanHandle}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#111827;"><strong>Base Request Rate:</strong> ₦${resolvedBasePrice.toLocaleString()} / song</p>
          <p style="margin:0;font-size:13px;color:#111827;"><strong>Your Payout Share:</strong> ${djPercentage}% (${venuePercentage}% ${venueName} • ${platformPercentage}% Platform)</p>
        </div>
        <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:14px 16px;margin-bottom:20px;">
          <div style="font-size:12px;font-weight:700;color:#065f46;margin-bottom:8px;">Your DJ Workstation Login</div>
          ${credentialsHtml}
        </div>
        <a href="${loginUrl}" style="display:inline-block;padding:12px 22px;background:#059669;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;">Log In &amp; Link Payout Bank Account →</a>
        <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#6b7280;">
          <strong>Important:</strong> Once logged in, open the <strong>Payouts</strong> tab and add your bank account before accepting song requests so Paystack can settle your ${djPercentage}% share automatically.
        </p>
      </div>`,
    }).catch(() => ({ success: false }));

    return NextResponse.json({
      success: true,
      isExistingAccount,
      emailSent: Boolean(emailResult?.success),
      split: {
        venuePercentage,
        djPercentage,
        platformPercentage,
      },
      dj: {
        id: targetUserId,
        name: djName,
        handle: cleanHandle,
        email: djEmail,
        ...(djPhone ? { phone: djPhone } : {}),
        basePrice: resolvedBasePrice,
        genres: resolvedGenres,
        venueName,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to invite resident DJ';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
