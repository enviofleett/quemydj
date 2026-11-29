import { NextRequest, NextResponse } from 'next/server';
import { getAgentReferralPolicy, updateAgentReferralPolicy } from '@/services/agentService';

export async function GET() {
  const policy = getAgentReferralPolicy();
  return NextResponse.json({
    success: true,
    policy,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { defaultBountyAmount, defaultQualificationThreshold, defaultRevSharePercent, updatedBy } = body;

    const updated = updateAgentReferralPolicy({
      defaultBountyAmount: Number(defaultBountyAmount),
      defaultQualificationThreshold: Number(defaultQualificationThreshold),
      defaultRevSharePercent: Number(defaultRevSharePercent),
    });

    return NextResponse.json({
      success: true,
      policy: updated,
      message: `Agent referral policy successfully updated by ${updatedBy || 'Super Admin'}.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update referral policy';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
