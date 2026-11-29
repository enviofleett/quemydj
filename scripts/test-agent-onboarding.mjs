import assert from 'node:assert/strict';
import {
  getAgentById,
  onboardDjByAgent,
  attributeEarningsToAgent,
  getReferralByDjId,
} from '../src/services/agentService.ts';

console.log('🧪 Starting Onboarding Agent & Referral System Verification Tests...');

// 1. Verify Seed Agent
const agent = getAgentById('agent-001');
assert.ok(agent, 'Seed agent-001 should exist');
assert.equal(agent.status, 'active');
assert.equal(agent.lockedBountyBalance, 0);
assert.equal(agent.availablePayoutBalance, 0);
console.log('✅ Seed agent-001 verified.');

// 2. Test Agent-led DJ Onboarding
const onboardResult = await onboardDjByAgent({
  agentId: 'agent-001',
  djName: 'DJ Starboy',
  phone: '08099887766',
  email: 'starboy@example.com',
  city: 'Abuja',
  customBountyAmount: 3000,
  customPlatformThreshold: 6000, // Platform must earn ₦6,000 from this DJ before unlocking ₦3,000
});

assert.ok(onboardResult.success, 'DJ onboarding should succeed');
assert.ok(onboardResult.dj, 'DJ record should be returned');
assert.ok(onboardResult.temporaryPasscode, 'Temporary passcode should be generated');
assert.equal(onboardResult.dj.name, 'DJ Starboy');
assert.equal(onboardResult.referral?.bountyStatus, 'locked');
assert.equal(onboardResult.referral?.bountyAmount, 3000);
assert.equal(onboardResult.referral?.platformEarningsThreshold, 6000);

const updatedAgent1 = getAgentById('agent-001');
assert.equal(updatedAgent1?.totalDjsOnboarded, 1);
assert.equal(updatedAgent1?.lockedBountyBalance, 3000, 'Bounty should be locked initially');
assert.equal(updatedAgent1?.availablePayoutBalance, 0, 'No payout available before threshold is met');
console.log('✅ Agent-led DJ onboarding completed with locked bounty.');

// 3. Test Incomplete Milestone (Under Platform Threshold)
// Suppose DJ plays a set and platform collects ₦2,000 in platform fee (out of ₦20,000 gross)
const attribution1 = attributeEarningsToAgent({
  djId: onboardResult.dj.id,
  grossAmount: 20000,
  platformAmount: 2000, // Platform collected ₦2,000
});

assert.equal(attribution1.unlockedNow, false, 'Bounty should NOT unlock under threshold');
assert.equal(attribution1.bountyUnlocked, 0);
// Agent gets 20% of platform's ₦2,000 cut = ₦400
assert.equal(attribution1.agentRevShareCredited, 400);

const updatedAgent2 = getAgentById('agent-001');
assert.equal(updatedAgent2?.lockedBountyBalance, 3000, 'Bounty remains locked');
assert.equal(updatedAgent2?.availablePayoutBalance, 400, 'Agent earns ₦400 from platform cut');
assert.equal(updatedAgent2?.totalDjsActivated, 0);
console.log('✅ Incomplete milestone verified: platform profit protected, recurring cut credited.');

// 4. Test Crossing Milestone Threshold (Self-Funding Constraint)
// Suppose DJ plays another set and platform earns another ₦4,500 in platform cut (Total platform = ₦6,500 >= ₦6,000)
const attribution2 = attributeEarningsToAgent({
  djId: onboardResult.dj.id,
  grossAmount: 45000,
  platformAmount: 4500, // Platform collected ₦4,500
});

assert.equal(attribution2.unlockedNow, true, 'Bounty should unlock now that platform earned >= ₦6,000');
assert.equal(attribution2.bountyUnlocked, 3000);
// Agent gets 20% of ₦4,500 = ₦900
assert.equal(attribution2.agentRevShareCredited, 900);

const referralAfter = getReferralByDjId(onboardResult.dj.id);
assert.equal(referralAfter?.bountyStatus, 'unlocked');

const updatedAgent3 = getAgentById('agent-001');
assert.equal(updatedAgent3?.lockedBountyBalance, 0, 'Locked balance should be cleared');
// Available = 400 (prev) + 900 (rev share) + 3000 (unlocked bounty) = 4,300
assert.equal(updatedAgent3?.availablePayoutBalance, 4300, 'Full available balance unlocked');
assert.equal(updatedAgent3?.totalDjsActivated, 1);
console.log('✅ Milestone threshold crossed: ₦3,000 bounty safely unlocked strictly from platform profit!');

console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
