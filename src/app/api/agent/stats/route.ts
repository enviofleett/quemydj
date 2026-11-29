import { NextRequest, NextResponse } from 'next/server';
import { getAgentById, getAgentReferralPolicy, getReferralsByAgentId } from '@/services/agentService';
import { getSupabaseServiceClient } from '@/services/supabaseClient';
import { OnboardingAgent } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId');

    if (!agentId) {
      return NextResponse.json({ error: 'agentId query parameter is required' }, { status: 400 });
    }

    let agent: OnboardingAgent | null = getAgentById(agentId);

    // If not found in in-memory store, attempt look up from Supabase DB
    if (!agent) {
      const supabase = getSupabaseServiceClient();
      if (supabase) {
        const { data: dbAgent } = await supabase
          .from('onboarding_agents')
          .select('*')
          .eq('id', agentId)
          .single();

        if (dbAgent) {
          agent = {
            id: dbAgent.id,
            fullName: dbAgent.full_name || 'Field Officer',
            email: dbAgent.email || '',
            phone: dbAgent.phone || '',
            agentCode: dbAgent.agent_code || `QMA-${dbAgent.id.slice(0, 4).toUpperCase()}`,
            bankDetails: dbAgent.bank_name ? {
              bankName: dbAgent.bank_name,
              accountNumber: dbAgent.account_number,
              accountName: dbAgent.account_name,
            } : undefined,
            status: (dbAgent.status || 'active') as 'active' | 'suspended',
            totalDjsOnboarded: dbAgent.total_djs_onboarded || 0,
            totalDjsActivated: dbAgent.total_djs_activated || 0,
            lockedBountyBalance: dbAgent.locked_bounty_balance || 0,
            availablePayoutBalance: dbAgent.available_payout_balance || 0,
            lifetimeEarnings: dbAgent.lifetime_earnings || 0,
            createdAt: dbAgent.created_at,
            updatedAt: dbAgent.updated_at,
          };
        }
      }
    }

    if (!agent) {
      // Auto-provision a zero-state agent record for authenticated users visiting the agent portal
      const agentCode = `QMA-${agentId.slice(0, 4).toUpperCase()}`;
      const now = new Date().toISOString();
      agent = {
        id: agentId,
        fullName: 'Field Officer',
        email: '',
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
      };
    }

    const currentAgent = agent;
    const referrals = getReferralsByAgentId(agentId);
    const policy = getAgentReferralPolicy();

    return NextResponse.json({
      success: true,
      policy: {
        defaultBountyAmount: policy.defaultBountyAmount,
        defaultQualificationThreshold: policy.defaultQualificationThreshold,
        defaultRevSharePercent: policy.defaultRevSharePercent,
      },
      agent: {
        id: currentAgent.id,
        fullName: currentAgent.fullName,
        email: currentAgent.email,
        phone: currentAgent.phone,
        agentCode: currentAgent.agentCode,
        bankDetails: currentAgent.bankDetails,
        status: currentAgent.status,
        metrics: {
          totalDjsOnboarded: currentAgent.totalDjsOnboarded,
          totalDjsActivated: currentAgent.totalDjsActivated,
          lockedBountyBalance: currentAgent.lockedBountyBalance,
          availablePayoutBalance: currentAgent.availablePayoutBalance,
          lifetimeEarnings: currentAgent.lifetimeEarnings,
        },
      },
      referrals: referrals.map((r) => ({
        id: r.id,
        djId: r.djId,
        bountyAmount: r.bountyAmount,
        platformEarningsThreshold: r.platformEarningsThreshold,
        platformEarningsAccumulated: r.platformEarningsAccumulated,
        djGrossEarningsAccumulated: r.djGrossEarningsAccumulated,
        bountyStatus: r.bountyStatus,
        progressPercent: Math.min(
          100,
          Math.round((r.platformEarningsAccumulated / r.platformEarningsThreshold) * 100)
        ),
      })),
    });
  } catch (error) {
    console.error('Agent dashboard stats error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
