import { NextRequest, NextResponse } from 'next/server';
import { acceptAdminInvitation, listAdminInvitations } from '@/services/adminAuthService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    const invitations = await listAdminInvitations();
    const invitation = invitations.find(
      (inv) => inv.token === token && inv.status === 'pending'
    );

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invitation not found, already accepted, or expired' },
        { status: 404 }
      );
    }

    // Check expiration
    if (new Date(invitation.expiresAt) < new Date()) {
      return NextResponse.json({ error: 'Invitation token has expired' }, { status: 410 });
    }

    return NextResponse.json({
      success: true,
      invitation: {
        email: invitation.email,
        role: invitation.role,
        permissions: invitation.permissions,
        invitedByName: invitation.invitedByName,
        expiresAt: invitation.expiresAt,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error verifying invitation token';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { token, name, password } = await req.json();

    if (!token || !name || !password) {
      return NextResponse.json(
        { error: 'Token, name, and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    const result = await acceptAdminInvitation({ token, name, password });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || 'Failed to accept invitation' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      user: result.user,
      message: 'Admin account successfully established. You may now log in.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error processing invite acceptance';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
