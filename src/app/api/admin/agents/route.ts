import { NextRequest, NextResponse } from 'next/server';
import {
  listAllAgents,
  getAgentReferralPolicy,
  updateAgentReferralPolicy,
  saveAgent,
  getAgentById,
} from '@/services/agentService';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

export async function GET() {
  try {
    let agents = listAllAgents();
    const policy = getAgentReferralPolicy();

    // Query Supabase agents if available
    const supabase = getSupabaseServiceClient();
    if (supabase) {
      try {
        const { data: dbAgents } = await supabase
          .from('onboarding_agents')
          .select('*')
          .order('created_at', { ascending: false });

        if (dbAgents && dbAgents.length > 0) {
          const mapped = dbAgents.map((dbAgent) => ({
            id: dbAgent.id,
            fullName: dbAgent.full_name || 'Field Officer',
            email: dbAgent.email || '',
            phone: dbAgent.phone || '',
            agentCode: dbAgent.agent_code || `QMA-${dbAgent.id.slice(0, 4).toUpperCase()}`,
            bankDetails: dbAgent.bank_name
              ? {
                  bankName: dbAgent.bank_name,
                  accountNumber: dbAgent.account_number,
                  accountName: dbAgent.account_name,
                }
              : undefined,
            status: (dbAgent.status || 'active') as 'active' | 'suspended',
            totalDjsOnboarded: dbAgent.total_djs_onboarded || 0,
            totalDjsActivated: dbAgent.total_djs_activated || 0,
            lockedBountyBalance: dbAgent.locked_bounty_balance || 0,
            availablePayoutBalance: dbAgent.available_payout_balance || 0,
            lifetimeEarnings: dbAgent.lifetime_earnings || 0,
            createdAt: dbAgent.created_at,
            updatedAt: dbAgent.updated_at,
          }));

          // Merge without duplicates
          const seen = new Set(agents.map((a) => a.id));
          for (const m of mapped) {
            if (!seen.has(m.id)) {
              agents.push(m);
              seen.add(m.id);
            }
          }
        }
      } catch (dbErr) {
        console.warn('[Admin Agents API] Supabase query fallback:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      agents,
      policy,
      summary: {
        totalAgents: agents.length,
        totalLockedBounty: agents.reduce((sum, a) => sum + (a.lockedBountyBalance || 0), 0),
        totalAvailablePayout: agents.reduce((sum, a) => sum + (a.availablePayoutBalance || 0), 0),
        totalDjsOnboarded: agents.reduce((sum, a) => sum + (a.totalDjsOnboarded || 0), 0),
        totalDjsActivated: agents.reduce((sum, a) => sum + (a.totalDjsActivated || 0), 0),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch field agents';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, agentId, policyUpdates, payoutAmount } = body;

    // Action 1: Update Platform Referral Policy
    if (action === 'update_policy' && policyUpdates) {
      const updatedPolicy = updateAgentReferralPolicy(policyUpdates);
      return NextResponse.json({
        success: true,
        message: 'Platform Agent Policy updated successfully.',
        policy: updatedPolicy,
      });
    }

    // Action 2: Mark/Disburse Agent Payout
    if (action === 'disburse_payout' && agentId) {
      const agent = getAgentById(agentId);
      if (!agent) {
        return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
      }

      const disburseAmount = Number(payoutAmount || agent.availablePayoutBalance || 0);
      if (disburseAmount <= 0) {
        return NextResponse.json({ error: 'No available balance to disburse' }, { status: 400 });
      }

      agent.availablePayoutBalance = Math.max(0, agent.availablePayoutBalance - disburseAmount);
      saveAgent(agent);

      return NextResponse.json({
        success: true,
        message: `Successfully disbursed ₦${disburseAmount.toLocaleString()} to ${agent.fullName}.`,
        agent,
      });
    }

    // Action 3: Toggle Agent Status (active / suspended)
    if (action === 'toggle_status' && agentId) {
      const agent = getAgentById(agentId);
      if (!agent) {
        return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
      }

      agent.status = agent.status === 'active' ? 'suspended' : 'active';
      saveAgent(agent);

      return NextResponse.json({
        success: true,
        message: `Agent ${agent.fullName} is now ${agent.status}.`,
        agent,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
