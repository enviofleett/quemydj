import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/services/supabaseClient';
import { generatePasswordResetEmail } from '@/utils/emailTemplates';
import { sendQueMyDJEmail } from '@/services/emailService';
import { createPasswordResetToken, verifyPasswordResetToken } from '@/utils/passwordResetToken';

function isLocalhostUrl(url: string): boolean {
  return /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
}

function resolveAppBaseUrl(req: NextRequest): string {
  const envAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (
    envAppUrl &&
    /^https?:\/\//i.test(envAppUrl) &&
    !isLocalhostUrl(envAppUrl) &&
    !/\.supabase\.co/i.test(envAppUrl)
  ) {
    return envAppUrl.replace(/\/+$/, '');
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
  if (forwardedHost && !/^(localhost|127\.0\.0\.1)(:|$)/i.test(forwardedHost)) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, '');
  }

  const origin = req.nextUrl?.origin;
  if (origin && /^https?:\/\//i.test(origin) && !isLocalhostUrl(origin)) {
    return origin.replace(/\/+$/, '');
  }

  return 'https://www.quemydj.com';
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ valid: false, error: 'Missing password reset token.' }, { status: 400 });
  }

  const verified = verifyPasswordResetToken(token);
  if (!verified.valid) {
    return NextResponse.json({ valid: false, error: verified.error }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    email: verified.email,
    userType: verified.userType,
  });
}

export async function POST(req: NextRequest) {
  try {
    const { email, userType, redirect } = await req.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Valid email address is required' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const resolvedUserType: 'admin' | 'user' = userType === 'admin' ? 'admin' : 'user';
    const appUrl = resolveAppBaseUrl(req);

    const token = createPasswordResetToken({
      email: cleanEmail,
      userType: resolvedUserType,
    });

    const queryParams = new URLSearchParams();
    queryParams.set('token', token);
    queryParams.set('email', cleanEmail);
    if (resolvedUserType === 'admin') {
      queryParams.set('userType', 'admin');
    }
    if (typeof redirect === 'string' && redirect.startsWith('/')) {
      queryParams.set('redirect', redirect);
    }

    // Direct app-hosted reset link (avoids Supabase Site URL redirect overrides)
    const resetLink = `${appUrl}/auth/reset-password?${queryParams.toString()}`;
    let recipientName: string | undefined = undefined;

    const serviceClient = getSupabaseServiceClient();

    if (serviceClient) {
      try {
        if (resolvedUserType === 'admin') {
          const { data: adminData } = await serviceClient
            .from('admin_users')
            .select('name')
            .eq('email', cleanEmail)
            .maybeSingle();
          if (adminData?.name) {
            recipientName = adminData.name;
          }
        } else {
          const { data: djData } = await serviceClient
            .from('djs')
            .select('name, handle')
            .eq('id', cleanEmail)
            .maybeSingle();

          if (djData?.name) {
            recipientName = djData.name;
          }
        }
      } catch (lookupErr) {
        console.warn('[PasswordReset] Recipient name lookup skipped:', lookupErr);
      }
    }

    // Generate responsive branded HTML email
    const emailResult = generatePasswordResetEmail({
      recipientName,
      recipientEmail: cleanEmail,
      resetLink,
    });

    // Deliver via Resend
    const delivery = await sendQueMyDJEmail({
      to: cleanEmail,
      subject: emailResult.subject,
      html: emailResult.html,
    });

    if (!delivery.success) {
      console.error(`[PasswordReset] Email delivery failed for ${cleanEmail}:`, delivery.error);
      return NextResponse.json(
        {
          success: false,
          error: delivery.error || 'Could not send password reset email. Check Resend domain/API key.',
          delivery,
        },
        { status: 502 }
      );
    }

    console.log(`[PasswordReset] Password reset email generated for ${cleanEmail} (Delivery mode: ${delivery.mode}): ${resetLink}`);

    return NextResponse.json({
      success: true,
      message: 'Password reset link generated and sent.',
      resetLink,
      delivery,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to process password reset';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
