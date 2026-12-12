import { NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/services/supabaseClient';
import {
  generateDjWelcomeEmail,
  generateGuestWelcomeEmail,
  generateAgentWelcomeEmail,
} from '@/utils/emailTemplates';
import { sendQueMyDJEmail } from '@/services/emailService';
import { saveAgent, getAgentReferralPolicy } from '@/services/agentService';

export async function POST(req: Request) {
  try {
    const { email, password, name, role, avatarUrl, basePrice, genres } = (await req.json()) as {
      email?: string;
      password?: string;
      name?: string;
      role?: string;
      avatarUrl?: string;
      basePrice?: number;
      genres?: string[];
    };
    const resolvedBasePrice = typeof basePrice === 'number' && basePrice >= 500 ? basePrice : 5000;
    const resolvedGenres = Array.isArray(genres) && genres.length > 0 ? genres : ['Afrobeats', 'Amapiano'];

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const serviceClient = getSupabaseServiceClient();
    if (!serviceClient) {
      return NextResponse.json(
        { error: 'Supabase service client not configured' },
        { status: 500 }
      );
    }

    const normalizedRole =
      role === 'dj' ? 'dj' : role === 'agent' ? 'agent' : role === 'venue' ? 'venue' : 'guest';
    const displayName =
      name?.trim() ||
      (normalizedRole === 'dj'
        ? 'Resident DJ'
        : normalizedRole === 'agent'
          ? 'Onboarding Officer'
          : normalizedRole === 'venue'
            ? 'Venue Partner'
            : 'Club Guest');

    // Create user with email pre-confirmed so guests and resident DJs can test seamlessly
    const { data, error } = await serviceClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        role: normalizedRole,
        name: displayName,
        ...(normalizedRole === 'dj'
          ? {
              basePrice: resolvedBasePrice,
              genres: resolvedGenres,
              avatarUrl: avatarUrl || '/brand-logo-circle.png',
            }
          : {}),
      },
    });

    if (error) {
      if (error.message?.includes('already registered') || error.code === 'user_already_exists') {
        return NextResponse.json(
          { error: 'An account with this email address already exists. Please log in.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // If registering as a DJ, automatically provision their live booth record in public.djs
    if (normalizedRole === 'dj' && data.user) {
      const slugBase = displayName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 14) || 'dj';
      const suffix = data.user.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toLowerCase();
      const handle = `@${slugBase}${suffix}`;
      const passcode = `${slugBase.slice(0, 3).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
      const sessionId = `session-${data.user.id.slice(0, 8)}`;

      const { error: djUpsertError } = await serviceClient.from('djs').upsert(
        {
          id: data.user.id,
          name: displayName,
          handle,
          avatar_url: avatarUrl || '/brand-logo-circle.png',
          banner_url:
            'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1600&auto=format&fit=crop',
          bio: 'Live Resident DJ on QueMyDJ.',
          genres: resolvedGenres,
          current_venue: {
            name: 'Live Club Booth',
            city: 'Lagos',
            address: 'Main Stage',
          },
          active_session_id: sessionId,
          is_accepting_requests: false,
          base_price: resolvedBasePrice,
          service_fee: 500,
          passcode,
          live_session: {
            id: sessionId,
            djId: data.user.id,
            venueName: 'Live Club Booth',
            eventTitle: `${displayName} Live`,
            isAcceptingRequests: true,
            basePrice: resolvedBasePrice,
            serviceFee: 500,
            passcode,
            startedAt: new Date().toISOString(),
            estimatedWaitMinutes: 10,
          },
          status: 'active',
        },
        { onConflict: 'id' }
      );
      if (djUpsertError) {
        console.error('[auth/register] Failed to upsert DJ profile:', djUpsertError);
      }
    }

    // If registering as a Venue Partner, automatically provision their venue record in Supabase
    if (normalizedRole === 'venue' && data.user && serviceClient) {
      const slugBase =
        displayName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'venue';
      const slug = `${slugBase}-${data.user.id.slice(0, 6)}`;
      try {
        await serviceClient.from('venues').upsert(
          {
            id: data.user.id,
            name: displayName,
            slug,
            address: 'Main Lounge',
            city: 'Lagos',
            owner_name: displayName,
            owner_email: email.trim().toLowerCase(),
            bank_details: {},
            status: 'active',
          },
          { onConflict: 'id' }
        );
        await serviceClient.from('venue_commission_splits').upsert(
          {
            venue_id: data.user.id,
            venue_percentage: 20,
            dj_percentage: 50,
            platform_percentage: 30,
          },
          { onConflict: 'venue_id' }
        );
      } catch (venueErr) {
        console.error('[auth/register] Failed to upsert Venue profile:', venueErr);
      }
    }

    // If registering as an Onboarding Agent, automatically provision their agent record
    if (normalizedRole === 'agent' && data.user) {
      const codeSuffix = Math.floor(100 + Math.random() * 900);
      const agentCode = `QMA-${codeSuffix}`;
      const now = new Date().toISOString();

      saveAgent({
        id: data.user.id,
        fullName: displayName,
        email: email.trim().toLowerCase(),
        phone: '',
        agentCode,
        status: 'active',
        totalDjsOnboarded: 0,
        totalDjsActivated: 0,
        lockedBountyBalance: 0,
        availablePayoutBalance: 0,
        lifetimeEarnings: 0,
        createdAt: now,
        updatedAt: now,
      });

      if (serviceClient) {
        try {
          await serviceClient.from('onboarding_agents').upsert(
            {
              id: data.user.id,
              full_name: displayName,
              email: email.trim().toLowerCase(),
              phone: '',
              agent_code: agentCode,
              status: 'active',
              total_djs_onboarded: 0,
              total_djs_activated: 0,
              locked_bounty_balance: 0,
              available_payout_balance: 0,
              lifetime_earnings: 0,
              created_at: now,
              updated_at: now,
            },
            { onConflict: 'id' }
          );
        } catch (agentErr) {
          console.warn('[Agent Supabase Sync Warning]', agentErr);
        }
      }
    }

    // Dispatch Welcome Email via Resend
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.quemydj.com';
    try {
      if (normalizedRole === 'dj') {
        const welcomeEmail = generateDjWelcomeEmail({
          djName: displayName,
          handle: `@${displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'dj'}`,
          loginUrl: `${appUrl}/login?tab=dj`,
        });
        await sendQueMyDJEmail({
          to: email.trim().toLowerCase(),
          subject: welcomeEmail.subject,
          html: welcomeEmail.html,
        });
      } else if (normalizedRole === 'agent') {
        const policy = getAgentReferralPolicy();
        const codeSuffix = data.user?.id ? data.user.id.slice(0, 4).toUpperCase() : '001';
        const agentCode = `QMA-${codeSuffix}`;
        const welcomeEmail = generateAgentWelcomeEmail({
          agentName: displayName,
          agentCode,
          loginUrl: `${appUrl}/agent`,
          bountyAmount: policy.defaultBountyAmount,
          revSharePercent: policy.defaultRevSharePercent,
        });
        await sendQueMyDJEmail({
          to: email.trim().toLowerCase(),
          subject: welcomeEmail.subject,
          html: welcomeEmail.html,
        });
      } else if (normalizedRole === 'venue') {
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ||
          'https://www.quemydj.com';
        await sendQueMyDJEmail({
          to: email.trim().toLowerCase(),
          subject: 'Welcome to QueMyDJ — Your Venue Portal is Ready',
          html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
            <h2 style="margin:0 0 12px;">Welcome, ${displayName}!</h2>
            <p style="margin:0 0 16px;line-height:1.6;">Your <strong>QueMyDJ Venue Partner</strong> account is active. You can now manage your resident DJs, set venue/DJ commission splits, and track live booth earnings.</p>
            <a href="${appUrl}/venue" style="display:inline-block;padding:12px 20px;background:#059669;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Open Venue Portal →</a>
          </div>`,
        });
      } else {
        const welcomeEmail = generateGuestWelcomeEmail({
          guestName: displayName,
          exploreUrl: `${appUrl}/discover`,
        });
        await sendQueMyDJEmail({
          to: email.trim().toLowerCase(),
          subject: welcomeEmail.subject,
          html: welcomeEmail.html,
        });
      }
    } catch (mailErr) {
      console.warn('[Registration Welcome Email Warning]', mailErr);
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
        metadata: data.user.user_metadata,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to complete registration';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
