import { AgentDjReferral, AgentPayoutBatch, DJ, OnboardingAgent } from '@/types';
import { getSupabaseServiceClient } from '@/services/supabaseClient';
import { getDjById, saveDj } from '@/services/serverDataStore';

// Initialize in-memory storage for development/simulations
const inMemoryAgents = new Map<string, OnboardingAgent>();
const inMemoryReferrals = new Map<string, AgentDjReferral>();
const inMemoryPayoutBatches = new Map<string, AgentPayoutBatch>();

// Helper to seed a fallback test agent only when explicitly requested
function getOrCreateDefaultAgent(): OnboardingAgent {
  const existing = inMemoryAgents.get('agent-001');
  if (existing) return existing;

  const defaultAgent: OnboardingAgent = {
    id: 'agent-001',
    fullName: 'Field Officer',
    email: 'agent@qmydj.com',
    phone: '08023456789',
    agentCode: 'LAG-AGY-01',
    status: 'active',
    totalDjsOnboarded: 0,
    totalDjsActivated: 0,
    lockedBountyBalance: 0,
    availablePayoutBalance: 0,
    lifetimeEarnings: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  inMemoryAgents.set(defaultAgent.id, defaultAgent);
  return defaultAgent;
}

// Global Admin-configurable referral policy
export interface AgentReferralPolicy {
  defaultBountyAmount: number;
  defaultQualificationThreshold: number;
  defaultRevSharePercent: number;
}

let activeReferralPolicy: AgentReferralPolicy = {
  defaultBountyAmount: 3000,
  defaultQualificationThreshold: 6000,
  defaultRevSharePercent: 20.0,
};

export function getAgentReferralPolicy(): AgentReferralPolicy {
  return { ...activeReferralPolicy };
}

export function updateAgentReferralPolicy(newPolicy: Partial<AgentReferralPolicy>): AgentReferralPolicy {
  activeReferralPolicy = {
    defaultBountyAmount:
      typeof newPolicy.defaultBountyAmount === 'number' && newPolicy.defaultBountyAmount >= 0
        ? newPolicy.defaultBountyAmount
        : activeReferralPolicy.defaultBountyAmount,
    defaultQualificationThreshold:
      typeof newPolicy.defaultQualificationThreshold === 'number' && newPolicy.defaultQualificationThreshold >= 0
        ? newPolicy.defaultQualificationThreshold
        : activeReferralPolicy.defaultQualificationThreshold,
    defaultRevSharePercent:
      typeof newPolicy.defaultRevSharePercent === 'number' &&
      newPolicy.defaultRevSharePercent >= 0 &&
      newPolicy.defaultRevSharePercent <= 100
        ? newPolicy.defaultRevSharePercent
        : activeReferralPolicy.defaultRevSharePercent,
  };
  return { ...activeReferralPolicy };
}

export function getAgentById(agentId: string): OnboardingAgent | null {
  if (agentId === 'agent-001') {
    return inMemoryAgents.get(agentId) || getOrCreateDefaultAgent();
  }
  return inMemoryAgents.get(agentId) || null;
}

export function listAllAgents(): OnboardingAgent[] {
  getOrCreateDefaultAgent();
  return Array.from(inMemoryAgents.values());
}

export function saveAgent(agent: OnboardingAgent): OnboardingAgent {
  agent.updatedAt = new Date().toISOString();
  inMemoryAgents.set(agent.id, agent);
  return agent;
}

export function getReferralByDjId(djId: string): AgentDjReferral | null {
  for (const referral of inMemoryReferrals.values()) {
    if (referral.djId === djId) return referral;
  }
  return null;
}

export function getReferralsByAgentId(agentId: string): AgentDjReferral[] {
  return Array.from(inMemoryReferrals.values()).filter((r) => r.agentId === agentId);
}

export function saveReferral(referral: AgentDjReferral): AgentDjReferral {
  referral.updatedAt = new Date().toISOString();
  inMemoryReferrals.set(referral.id, referral);
  return referral;
}

export interface OnboardDjInput {
  agentId: string;
  djName: string;
  phone: string;
  email: string;
  city?: string;
  customBountyAmount?: number;
  customPlatformThreshold?: number;
}

export interface OnboardDjResult {
  success: boolean;
  dj?: DJ;
  referral?: AgentDjReferral;
  temporaryPasscode?: string;
  error?: string;
}

/**
 * Creates a DJ profile on behalf of an onboarding agent, sets up temporary credentials,
 * and attaches the agent-DJ referral linkage with self-funding platform thresholds.
 */
export async function onboardDjByAgent(input: OnboardDjInput): Promise<OnboardDjResult> {
  const agent = getAgentById(input.agentId);
  if (!agent) {
    return { success: false, error: 'Agent not found' };
  }
  if (agent.status !== 'active') {
    return { success: false, error: 'Agent account is not active' };
  }

  // Generate DJ handle from name
  const rawHandle = input.djName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
  const handle = rawHandle.startsWith('dj') ? rawHandle : `dj${rawHandle}`;
  const djId = `dj-${handle}-${Date.now().toString().slice(-4)}`;

  // Generate temporary 6-digit passcode
  const temporaryPasscode = Math.floor(100000 + Math.random() * 900000).toString();

  const newDj: DJ = {
    id: djId,
    name: input.djName,
    handle,
    avatarUrl: 'https://images.unsplash.com/photo-1571266028243-3716f02d2d2e?w=300&auto=format&fit=crop&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1600&auto=format&fit=crop',
    bio: `Resident DJ onboarded by field agent ${agent.fullName}`,
    genres: ['Afrobeats', 'Amapiano', 'Hip Hop'],
    rating: 5.0,
    totalSets: 0,
    currentVenue: {
      name: input.city ? `${input.city} Resident Club` : 'Club DNA',
      city: input.city || 'Lagos',
      address: 'Victoria Island',
      distance: '0.5 km',
      lat: 6.4281,
      lng: 3.4219,
    },
    liveSession: {
      id: `sess-${djId}`,
      title: `${input.djName} Live Set`,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
      isAcceptingRequests: true,
      basePrice: 5000,
      serviceFee: 500,
      requestRules: ['No repetitive requests', 'Upbeat vibes only'],
      passcode: temporaryPasscode,
    },
  };

  saveDj(newDj);

  const policy = getAgentReferralPolicy();
  const bountyAmount = input.customBountyAmount ?? policy.defaultBountyAmount;
  // Financial rule: platform threshold configured by admin
  const platformThreshold = input.customPlatformThreshold ?? policy.defaultQualificationThreshold;

  const referral: AgentDjReferral = {
    id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    agentId: agent.id,
    djId: newDj.id,
    bountyAmount,
    platformEarningsThreshold: platformThreshold,
    platformEarningsAccumulated: 0,
    djGrossEarningsAccumulated: 0,
    bountyStatus: 'locked',
    agentRevSharePercentOfPlatform: policy.defaultRevSharePercent,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  saveReferral(referral);

  // Update agent stats
  agent.totalDjsOnboarded += 1;
  agent.lockedBountyBalance += bountyAmount;
  saveAgent(agent);

  return {
    success: true,
    dj: newDj,
    referral,
    temporaryPasscode,
  };
}

export interface PlatformAttributionInput {
  djId: string;
  grossAmount: number;
  platformAmount: number; // The actual cut platform collected from this transaction
}

/**
 * Attributes transaction earnings to the referral ledger.
 * STRICT FINANCIAL CONSTRAINT: Agent earnings and unlock events are solely funded
 * from the platform cut (platformAmount). DJ and Venue splits are 100% untouched.
 */
export function attributeEarningsToAgent(input: PlatformAttributionInput): {
  unlockedNow: boolean;
  bountyUnlocked: number;
  agentRevShareCredited: number;
  agent?: OnboardingAgent;
} {
  const referral = getReferralByDjId(input.djId);
  if (!referral) {
    return { unlockedNow: false, bountyUnlocked: 0, agentRevShareCredited: 0 };
  }

  const agent = getAgentById(referral.agentId);
  if (!agent) {
    return { unlockedNow: false, bountyUnlocked: 0, agentRevShareCredited: 0 };
  }

  // Update gross & platform cumulative metrics
  referral.djGrossEarningsAccumulated += input.grossAmount;
  referral.platformEarningsAccumulated += input.platformAmount;

  // Agent's slice from this session: derived strictly from platform cut
  // E.g. 20% of platform earnings
  const agentShareFromSession = (input.platformAmount * referral.agentRevSharePercentOfPlatform) / 100;

  let unlockedNow = false;
  let bountyUnlocked = 0;

  // Check if platform earnings threshold is now crossed
  if (
    referral.bountyStatus === 'locked' &&
    referral.platformEarningsAccumulated >= referral.platformEarningsThreshold
  ) {
    referral.bountyStatus = 'unlocked';
    referral.unlockedAt = new Date().toISOString();
    unlockedNow = true;
    bountyUnlocked = referral.bountyAmount;

    // Shift bounty from locked to available payout balance
    agent.lockedBountyBalance = Math.max(0, agent.lockedBountyBalance - referral.bountyAmount);
    agent.availablePayoutBalance += referral.bountyAmount;
    agent.lifetimeEarnings += referral.bountyAmount;
    agent.totalDjsActivated += 1;
  }

  // Credit recurring cut to available balance
  if (agentShareFromSession > 0) {
    agent.availablePayoutBalance += agentShareFromSession;
    agent.lifetimeEarnings += agentShareFromSession;
  }

  saveReferral(referral);
  saveAgent(agent);

  return {
    unlockedNow,
    bountyUnlocked,
    agentRevShareCredited: agentShareFromSession,
    agent,
  };
}
