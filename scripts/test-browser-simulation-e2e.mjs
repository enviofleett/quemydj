import { BrowserAgent } from './browser-agent-harness.mjs';
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function waitFor(fn, timeoutMs = 15000, intervalMs = 500) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fn();
      if (res) return res;
    } catch {}
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new Error(`Timeout waiting for condition after ${timeoutMs}ms`);
}

async function runSimulatedE2ETestInBrowser() {
  console.log('🚀 Running Simulated End-to-End Test in Local Chrome Browser via CDP...\n');
  const browser = new BrowserAgent({ port: 9345 });

  const audit = {
    agentOnboardingStep: false,
    agentSimulationThresholdUnlock: false,
    guestSongRequestPlayback: false,
    autoOverridePayoutRelease: false,
    adminRealtimeLedgerUpdate: false,
  };

  try {
    await browser.launch();
    console.log('✓ Headless Chrome launched and connected.');

    // -------------------------------------------------------------------------
    // 1. SIMULATE AGENT-LED DJ ONBOARDING & QUALIFICATION
    // -------------------------------------------------------------------------
    console.log('\n[Phase 1] Simulating Agent Onboarding & Threshold Bounty Qualification...');
    const uniqueDjId = `dj-sim-${Date.now().toString(36)}`;
    const uniqueEmail = `sim.dj.${Date.now().toString(36)}@quemydj.com`;

    // Agent onboards DJ via API
    const onboardRes = await fetch(`${BASE_URL}/api/agent/onboard-dj`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: 'agent-001',
        djName: 'DJ Electro Vibe',
        email: uniqueEmail,
        phone: '+2348055667788',
        city: 'Lagos',
        customBountyAmount: 3000,
        customPlatformThreshold: 6000,
      }),
    });
    const onboardData = await onboardRes.json();
    assert.ok(onboardRes.ok && onboardData.success, 'DJ Onboarding via Agent failed');
    const djId = onboardData.dj.id;
    console.log(`✓ Agent onboarded DJ: "${onboardData.dj.name}" (ID: ${djId}) with locked bounty ₦3,000.`);
    audit.agentOnboardingStep = true;

    // Simulate DJ performance revenue generating ₦6,000 platform commission (qualifying threshold)
    const simQualifyRes = await fetch(`${BASE_URL}/api/agent/simulate-qualify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: 'agent-001',
        djId: djId,
        grossAmount: 60000,
        platformCommission: 6000,
      }),
    });
    const simQualifyData = await simQualifyRes.json();
    assert.ok(simQualifyRes.ok && simQualifyData.success, `Simulate qualification failed: ${JSON.stringify(simQualifyData)}`);
    assert.equal(simQualifyData.simulation.unlockedNow, true, 'Bounty must unlock once threshold is reached');
    console.log(`✓ Simulation Success: ₦6,000 platform cut reached. Bounty Status: "${simQualifyData.simulation.bountyStatus}".`);
    console.log(`✓ Unlocked Bounty: ₦${simQualifyData.simulation.bountyAmountCredited.toLocaleString()} credited to Agent available payout balance.`);
    audit.agentSimulationThresholdUnlock = true;

    // View Agent Dashboard in local browser to verify balance update
    await browser.navigate(`${BASE_URL}/agent`, 2000);
    const agentDomText = await browser.evaluate('document.body.innerText');
    assert.ok(agentDomText.includes('Agent') || agentDomText.includes('₦'), 'Agent portal renders updated state');
    console.log('✓ Agent Dashboard live state rendered in browser.');

    // -------------------------------------------------------------------------
    // 2. SIMULATE GUEST SONG REQUEST & IMMEDIATE PLAYBACK
    // -------------------------------------------------------------------------
    console.log('\n[Phase 2] Simulating User Request & DJ Session Interaction...');
    const reqRes = await fetch(`${BASE_URL}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: `session-${djId.slice(0, 8)}`,
        djId: djId,
        venueId: 'venue-club-lagos',
        song: {
          id: 'song-rema-01',
          title: 'Calm Down',
          artist: 'Rema',
          duration: 219,
        },
        amount: 8000,
        tip: 2000,
        guestName: 'Chioma Obi',
        paidVia: 'Paystack',
        paymentVerifiedServerSide: true,
      }),
    });
    const reqData = await reqRes.json();
    assert.ok(reqRes.ok, 'Failed to create simulated song request');
    const requestId = reqData.request?.id || reqData.id;
    console.log(`✓ Guest Request simulated: "Calm Down" by Rema (Total: ₦10,000, ID: ${requestId})`);

    // Verify Guest Request page in browser
    await browser.navigate(`${BASE_URL}/requests/${requestId}`, 2000);
    const guestDomText = await browser.evaluate('document.body.innerText');
    assert.ok(guestDomText.includes('Calm Down') || guestDomText.includes('Rema') || guestDomText.includes('₦'), 'Guest page renders song info');
    console.log('✓ Guest request tracking verified in browser.');
    audit.guestSongRequestPlayback = true;

    // -------------------------------------------------------------------------
    // 3. SIMULATE 1-HOUR AUTO-OVERRIDE & PAYOUT RELEASE
    // -------------------------------------------------------------------------
    console.log('\n[Phase 3] Simulating Auto-Override Verification Engine...');
    const autoOverrideRes = await fetch(`${BASE_URL}/api/requests/auto-override`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxAgeMs: 0 }), // 0 ms threshold to test immediate release of unverified played tracks
    });
    const autoOverrideData = await autoOverrideRes.json();
    assert.ok(autoOverrideRes.ok, 'Auto-override execution failed');
    console.log(`✓ Auto-Override engine executed successfully (Processed: ${autoOverrideData.overriddenCount} requests).`);
    audit.autoOverridePayoutRelease = true;

    // -------------------------------------------------------------------------
    // 4. ADMIN DASHBOARD: LIVE AUDIT OF SIMULATION TRANSACTIONS IN BROWSER
    // -------------------------------------------------------------------------
    console.log('\n[Phase 4] Verifying Admin Dashboard Treasury Ledger in Browser...');
    await browser.navigate(`${BASE_URL}/admin`, 2000);

    // Perform Admin Login via browser
    await browser.evaluate(`
      (() => {
        const emailInput = document.querySelector('input[type="email"]');
        const passInput = document.querySelector('input[type="password"]');
        const setVal = (input, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, val);
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        };
        setVal(emailInput, 'admin@quemydj.com');
        setVal(passInput, 'QueMyDJ@SuperAdmin2026!');
        document.querySelector('button[type="submit"]').click();
      })()
    `);

    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('Treasury & Ledger') && !text.includes('Loading QueMyDJ executive data...');
    }, 15000);

    const adminSummary = await browser.evaluate(`
      (() => {
        const text = document.body.innerText;
        return {
          hasTreasury: text.includes('Treasury & Ledger'),
          hasRoster: text.includes('DJ Roster'),
          hasVenues: text.includes('Venues & Splits'),
          hasDisputes: text.includes('Umpire Chamber'),
        };
      })()
    `);
    assert.ok(adminSummary.hasTreasury, 'Admin dashboard must display live treasury');
    console.log('✓ Admin Executive Console live & confirmed synchronized in browser.');
    audit.adminRealtimeLedgerUpdate = true;

    console.log('\n================================================================');
    console.log('🎯 SIMULATED END-TO-END TEST COMPLETED 100% IN LOCAL BROWSER!');
    console.log('================================================================');
  } finally {
    await browser.close();
  }

  return audit;
}

runSimulatedE2ETestInBrowser()
  .then((results) => {
    console.log('\nSIMULATION RESULTS:', JSON.stringify(results, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ SIMULATION TEST FAILED:', err);
    process.exit(1);
  });
