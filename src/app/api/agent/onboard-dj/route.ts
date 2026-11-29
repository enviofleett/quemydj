import { NextRequest, NextResponse } from 'next/server';
import { getAgentById, onboardDjByAgent } from '@/services/agentService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { agentId, djName, phone, email, city, customBountyAmount, customPlatformThreshold } = body;

    if (!agentId || !djName || !phone || !email) {
      return NextResponse.json(
        { error: 'agentId, djName, phone, and email are required fields' },
        { status: 400 }
      );
    }

    const agent = getAgentById(agentId);
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found or unauthorized' }, { status: 404 });
    }

    const result = await onboardDjByAgent({
      agentId,
      djName,
      phone,
      email,
      city,
      customBountyAmount,
      customPlatformThreshold,
    });

    if (!result.success || !result.dj) {
      return NextResponse.json({ error: result.error || 'Failed to onboard DJ' }, { status: 422 });
    }

    return NextResponse.json({
      success: true,
      message: `DJ ${result.dj.name} onboarded successfully!`,
      dj: {
        id: result.dj.id,
        name: result.dj.name,
        handle: result.dj.handle,
        cueUrl: `https://qmydj.com/${result.dj.handle}`,
        temporaryPasscode: result.temporaryPasscode,
      },
      referral: {
        id: result.referral?.id,
        bountyAmount: result.referral?.bountyAmount,
        platformEarningsThreshold: result.referral?.platformEarningsThreshold,
        bountyStatus: result.referral?.bountyStatus,
      },
      smsPayloadPreview: {
        to: phone,
        body: `Welcome to Q My DJ, ${result.dj.name}! Your live cue link is qmydj.com/${result.dj.handle}. Passcode: ${result.temporaryPasscode}. Log in to view tips!`,
      },
    });
  } catch (error) {
    console.error('Agent DJ onboarding error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
