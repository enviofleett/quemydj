import { NextRequest, NextResponse } from 'next/server';
import { getAgentById, saveAgent } from '@/services/agentService';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { agentId, bankName, accountNumber, accountName } = body;

    if (!agentId || !bankName || !accountNumber || !accountName) {
      return NextResponse.json(
        { error: 'agentId, bankName, accountNumber, and accountName are required' },
        { status: 400 }
      );
    }

    // Update in-memory store if agent exists
    const agent = getAgentById(agentId);
    if (agent) {
      agent.bankDetails = {
        bankName,
        accountNumber,
        accountName,
      };
      saveAgent(agent);
    }

    // Update in Supabase if connected
    const supabase = getSupabaseServiceClient();
    if (supabase) {
      const { error: dbError } = await supabase
        .from('onboarding_agents')
        .update({
          bank_name: bankName,
          account_number: accountNumber,
          account_name: accountName,
          updated_at: new Date().toISOString(),
        })
        .eq('id', agentId);

      if (dbError) {
        console.warn('Note: Could not update Supabase onboarding_agents bank details directly:', dbError.message);
      }
    }

    return NextResponse.json({
      success: true,
      bankDetails: {
        bankName,
        accountNumber,
        accountName,
      },
      message: 'Settlement bank details successfully updated.',
    });
  } catch (error) {
    console.error('Error updating agent bank details:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
