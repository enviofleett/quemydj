import { NextRequest, NextResponse } from 'next/server';
import {
  getAgentById,
  getReferralByDjId,
  attributeEarningsToAgent,
  getAgentReferralPolicy,
} from '@/services/agentService';

/**
 * End-to-End Simulation endpoint to test and verify the entire agent lifecycle:
 * 1. Agent onboards a DJ
 * 2. DJ receives live song requests and performs at venues
 * 3. Platform earns commissions up to/past the admin qualification threshold
 * 4. The locked bounty unlocks automatically and transfers to available payout balance
 * 5. Recurring platform commission cuts are continuously credited to the agent's wallet
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  try {
    const body = await req.json();
    const { agentId = 'agent-001', djId, grossAmount = 60000, platformCommission = 6000 } = body;

    const agent = getAgentById(agentId);
    if (!agent) {
      return NextResponse.json({ error: `Agent ${agentId} not found` }, { status: 404 });
    }

    if (!djId) {
      return NextResponse.json({ error: 'djId is required for simulation' }, { status: 400 });
    }

    const referral = getReferralByDjId(djId);
    if (!referral) {
      return NextResponse.json({ error: `Referral record for DJ ${djId} not found` }, { status: 404 });
    }

    const initialLocked = agent.lockedBountyBalance;
    const initialAvailable = agent.availablePayoutBalance;
    const initialActivatedCount = agent.totalDjsActivated;

    // Execute attribution strictly from platform commission
    const attributionResult = attributeEarningsToAgent({
      djId,
      grossAmount: Number(grossAmount),
      platformAmount: Number(platformCommission),
    });

    const updatedReferral = getReferralByDjId(djId);
    const updatedAgent = getAgentById(agentId);
    const policy = getAgentReferralPolicy();

    return NextResponse.json({
      success: true,
      simulation: {
        djId,
        grossAmountProcessed: Number(grossAmount),
        platformCommissionCollected: Number(platformCommission),
        qualificationThresholdRequired: updatedReferral?.platformEarningsThreshold,
        platformCommissionAccumulated: updatedReferral?.platformEarningsAccumulated,
        bountyStatus: updatedReferral?.bountyStatus,
        unlockedNow: attributionResult.unlockedNow,
        bountyAmountCredited: attributionResult.bountyUnlocked,
        recurringRevShareCredited: attributionResult.agentRevShareCredited,
        walletStateBefore: {
          lockedBounty: initialLocked,
          availablePayout: initialAvailable,
          djsActivated: initialActivatedCount,
        },
        walletStateAfter: {
          lockedBounty: updatedAgent?.lockedBountyBalance,
          availablePayout: updatedAgent?.availablePayoutBalance,
          djsActivated: updatedAgent?.totalDjsActivated,
          lifetimeEarnings: updatedAgent?.lifetimeEarnings,
        },
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Simulation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
