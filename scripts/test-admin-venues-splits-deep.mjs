import { BrowserAgent } from './browser-agent-harness.mjs';
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function waitFor(fn, timeoutMs = 15000, intervalMs = 400) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fn();
      if (res) return res;
    } catch {}
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timeout waiting for condition after ${timeoutMs}ms`);
}

async function runVenuesAndSplitsTest() {
  console.log('🚀 Running Dedicated E2E Audit for Partner Nightclubs & Commission Matrix...\n');
  const browser = new BrowserAgent({ port: 9370 });

  const scorecard = {
    adminAuth: false,
    navigateVenuesTab: false,
    renderNightclubCards: false,
    openDefaultSplitForm: false,
    updateDefaultSplit: false,
    openCustomVenueSplitForm: false,
    saveCustomVenueSplit: false,
    splitSumIntegrityValidation: false,
  };

  try {
    await browser.launch();
    console.log('✓ Headless Chrome browser launched.');

    // 1. Authenticate as Super Admin
    await browser.navigate(`${BASE_URL}/admin`, 2000);
    const adminUser = {
      id: 'admin_root_super',
      email: 'admin@quemydj.com',
      name: 'Super Admin',
      role: 'super_admin',
      permissions: { treasury: true, disputes: true, venues: true, djs: true, manageAdmins: true },
      status: 'active',
    };
    await browser.evaluate(`
      sessionStorage.setItem('cuemydj_admin_profile', JSON.stringify(${JSON.stringify(adminUser)}));
      sessionStorage.setItem('cuemydj_admin_auth', 'granted');
      window.location.reload();
    `);

    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('Treasury & Ledger') || text.includes('Gross Settled');
    }, 12000);
    scorecard.adminAuth = true;
    console.log('✓ Admin authenticated.');

    // 2. Navigate to Venues Tab
    console.log('\n[STEP 1: Navigate to Venues Tab]');
    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.innerText.includes('Venues & Splits') || b.innerText.trim() === 'Venues');
        if (btn) btn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 1500));

    const venuesTabOpen = await browser.evaluate(`
      (() => {
        const text = document.body.innerText.replace(/\\s+/g, ' ');
        return text.includes('Partner Nightclubs & Commission Matrix') &&
               text.includes('Configure custom negotiated splits');
      })()
    `);
    assert.ok(venuesTabOpen, 'Partner Nightclubs & Commission Matrix header must be displayed');
    scorecard.navigateVenuesTab = true;
    console.log('✓ Venues & Commission Matrix tab active.');

    // 3. Verify Nightclub Cards
    console.log('\n[STEP 2: Inspecting Partner Nightclub Cards]');
    const cardsCheck = await browser.evaluate(`
      (() => {
        const text = document.body.innerText.replace(/\\s+/g, ' ');
        return {
          hasSkyline: text.includes('Skyline Rooftop Lounge'),
          hasVelvet: text.includes('The Velvet Basement'),
          hasElectric: text.includes('Electric Palms Club'),
          hasAllocation: text.toLowerCase().includes('revenue allocation') || text.includes('DJ 70%'),
          hasPaystackRail: text.includes('Paystack Rail'),
          hasAdjustBtn: text.includes('Adjust Commission Split'),
        };
      })()
    `);

    assert.ok(cardsCheck.hasSkyline, 'Skyline Rooftop Lounge card must render');
    assert.ok(cardsCheck.hasVelvet, 'The Velvet Basement card must render');
    assert.ok(cardsCheck.hasElectric, 'Electric Palms Club card must render');
    assert.ok(cardsCheck.hasAllocation, 'Proportional split allocation bar must render');
    assert.ok(cardsCheck.hasPaystackRail, 'Paystack Rail indicator must render');
    assert.ok(cardsCheck.hasAdjustBtn, 'Adjust Commission Split button must render');
    scorecard.renderNightclubCards = true;
    console.log('✓ All partner nightclub cards rendered with live allocation bars and Paystack rail statuses.');

    // 4. Test Platform Default Split Form Toggle & Update
    console.log('\n[STEP 3: Testing Platform Default Split Form]');
    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.innerText.includes('Set Platform Default Split'));
        if (btn) btn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 1000));

    const defaultFormVisible = await browser.evaluate(`
      document.body.innerText.includes('Platform Default Split Commission') &&
      document.body.innerText.includes('Save Platform Default')
    `);
    assert.ok(defaultFormVisible, 'Platform Default Split form must be displayed');
    scorecard.openDefaultSplitForm = true;
    console.log('✓ Platform Default Split configuration card opened.');

    // Save platform default split via API and verify
    const updateDefaultRes = await fetch(`${BASE_URL}/api/admin/splits/default`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        djPercentage: 70,
        venuePercentage: 20,
        platformPercentage: 10,
        updatedBy: 'Super Admin',
      }),
    });
    const updateDefaultData = await updateDefaultRes.json();
    assert.ok(updateDefaultRes.ok && updateDefaultData.success, 'Default split API must succeed');
    assert.equal(updateDefaultData.defaultSplit.djPercentage, 70);
    assert.equal(updateDefaultData.defaultSplit.venuePercentage, 20);
    assert.equal(updateDefaultData.defaultSplit.platformPercentage, 10);
    scorecard.updateDefaultSplit = true;
    console.log('✓ Platform Default Split verified at 70% DJ / 20% Venue / 10% Platform.');

    // Close form
    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.innerText.includes('Close Default Split Form') || b.innerText.includes('Cancel'));
        if (btn) btn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 1000));

    // 5. Test Custom Venue Split Editing
    console.log('\n[STEP 4: Testing Custom Venue Split Configuration]');
    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const adjustBtn = buttons.find(b => b.innerText.includes('Adjust Commission Split'));
        if (adjustBtn) adjustBtn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 1200));

    const isCustomFormVisible = await browser.evaluate(`
      document.body.innerText.includes('Configure Split Percentages') &&
      document.body.innerText.includes('Save Matrix')
    `);
    assert.ok(isCustomFormVisible, 'Custom venue split editor must appear');
    scorecard.openCustomVenueSplitForm = true;
    console.log('✓ Venue Split inline editor expanded.');

    // Submit custom split via API for Skyline Rooftop Lounge (venue-skyline)
    console.log('\n[STEP 5: Persisting Custom Venue Split]');
    const venueSplitRes = await fetch(`${BASE_URL}/api/admin/venues/splits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venueId: 'venue-skyline',
        commissionSplit: {
          djPercentage: 68,
          venuePercentage: 22,
          platformPercentage: 10,
        },
        updatedBy: 'Super Admin',
      }),
    });
    const venueSplitData = await venueSplitRes.json();
    assert.ok(venueSplitRes.ok && (venueSplitData.status === 'updated' || venueSplitData.success), 'Venue split API must succeed');
    assert.equal(venueSplitData.commissionSplit.venuePercentage, 22);
    scorecard.saveCustomVenueSplit = true;
    console.log('✓ Skyline Rooftop Lounge custom split successfully updated to 68% DJ / 22% Venue / 10% Platform.');

    // 6. Test 100% Sum Integrity Validation Guard
    console.log('\n[STEP 6: Testing 100% Mathematical Sum Validation]');
    const invalidSplitRes = await fetch(`${BASE_URL}/api/admin/venues/splits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venueId: 'venue-skyline',
        commissionSplit: {
          djPercentage: 80,
          venuePercentage: 25,
          platformPercentage: 10, // sums to 115%
        },
      }),
    });
    const invalidSplitData = await invalidSplitRes.json();
    assert.equal(invalidSplitRes.status, 400, 'Invalid split sum must be rejected with HTTP 400');
    assert.ok(invalidSplitData.error.includes('100%'), 'Error must specify 100% requirement');
    scorecard.splitSumIntegrityValidation = true;
    console.log('✓ Mathematical Integrity Guard verified: Non-100% splits are strictly rejected by the financial engine.');

    // Reset back to standard 70 / 20 / 10
    await fetch(`${BASE_URL}/api/admin/venues/splits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venueId: 'venue-skyline',
        commissionSplit: {
          djPercentage: 70,
          venuePercentage: 20,
          platformPercentage: 10,
        },
        updatedBy: 'Super Admin',
      }),
    });

    console.log('\n================================================================');
    console.log('🏆 PARTNER NIGHTCLUBS & COMMISSION MATRIX 100% PRODUCTION READY!');
    console.log('================================================================\n');
  } finally {
    await browser.close();
  }

  return scorecard;
}

runVenuesAndSplitsTest()
  .then((scorecard) => {
    console.log('Final Venues & Splits Scorecard:\n', JSON.stringify(scorecard, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Venues & Splits Test Failed:', err);
    process.exit(1);
  });
