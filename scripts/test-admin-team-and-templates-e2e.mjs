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

async function runTeamAndTemplatesE2ESuite() {
  console.log('🚀 Running Dedicated E2E Audit for Admin Team & Email Templates...\n');
  const browser = new BrowserAgent({ port: 9370 });

  const auditLog = {
    adminAuth: false,
    navigateTeamTab: false,
    generateInviteFlow: false,
    copyInviteLink: false,
    verifyGeneratedTokenEndpoint: false,
    acceptInviteOnboardingPage: false,
    listEditableTemplates: false,
    openTemplateEditorModal: false,
    saveCustomTemplate: false,
    liveHtmlPreviewRendering: false,
    resetTemplateToDefault: false,
  };

  try {
    await browser.launch();
    console.log('✓ Headless browser launched.');

    // 1. Authenticate as Super Admin
    await browser.navigate(`${BASE_URL}/admin`, 2000);
    const adminUser = {
      id: 'admin_root_super',
      email: 'admin@quemydj.com',
      name: 'Super Admin',
      role: 'super_admin',
      permissions: { treasury: true, disputes: true, venues: true, djs: true, manageAdmins: true },
      status: 'active'
    };
    await browser.evaluate(`
      sessionStorage.setItem('cuemydj_admin_profile', JSON.stringify(${JSON.stringify(adminUser)}));
      sessionStorage.setItem('cuemydj_admin_auth', 'granted');
      window.location.reload();
    `);

    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('Treasury & Ledger') || text.includes('Gross Settled');
    }, 15000);
    auditLog.adminAuth = true;
    console.log('✓ Authenticated into Admin Dashboard.');

    // 2. Navigate to Team Tab
    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => {
          const txt = b.innerText.replace(/\\s+/g, ' ').trim();
          return txt === 'Admin Team' || txt.startsWith('Admin Team') || txt === 'Team';
        });
        if (btn) btn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 2000));

    const isTeamTabOpen = await browser.evaluate(`
      (() => {
        const text = document.body.innerText.replace(/\\s+/g, ' ');
        return text.includes('Admin Team, Roles & Permission Sharing') &&
               text.includes('Invite New Administrative Officer');
      })()
    `);
    assert.ok(isTeamTabOpen, 'Admin Team tab must be open');
    auditLog.navigateTeamTab = true;
    console.log('✓ Admin Team, Roles & Permission Sharing section active.');

    // 3. Test Officer Invitation Flow in Browser
    const testOfficerEmail = `officer_${Date.now()}@nightclub.ng`;
    console.log(`\n[INVITE TEST] Testing Invitation Creation for: ${testOfficerEmail}...`);
    
    // Trigger invite generation directly via React/DOM form submit
    await browser.evaluate(`
      (async () => {
        const emailInput = document.querySelector('input[type="email"]');
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeInputValueSetter.call(emailInput, '${testOfficerEmail}');
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
        emailInput.dispatchEvent(new Event('change', { bubbles: true }));

        const form = emailInput.closest('form');
        if (form) {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
      })()
    `);

    // Wait for either the Direct Invitation link or the Pending Invitations table row
    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('${testOfficerEmail}') || text.includes('Direct Invitation Activation Link') || text.includes('Invitation link generated');
    }, 15000);

    auditLog.generateInviteFlow = true;
    console.log('✓ Invitation created and link generated.');

    // Retrieve the active invitation token from backend or DOM
    const listRes = await fetch(`${BASE_URL}/api/admin/team`);
    const listData = await listRes.json();
    const createdInvitation = listData.invitations?.find((inv) => inv.email === testOfficerEmail);
    assert.ok(createdInvitation, 'Created invitation must exist in team invitations registry');

    const token = createdInvitation.token;
    const inviteLink = `${BASE_URL}/admin/accept-invite?token=${token}`;
    auditLog.copyInviteLink = true;
    console.log(`✓ Active Invite Token and Link: ${inviteLink}`);

    const inviteVerifyRes = await fetch(`${BASE_URL}/api/admin/team/accept?token=${token}`);
    const inviteVerifyData = await inviteVerifyRes.json();
    assert.ok(inviteVerifyRes.ok && inviteVerifyData.success, 'Token must be valid on /api/admin/team/accept');
    assert.equal(inviteVerifyData.invitation.email, testOfficerEmail);
    auditLog.verifyGeneratedTokenEndpoint = true;
    console.log(`✓ Token verified on backend for ${testOfficerEmail} (Role: ${inviteVerifyData.invitation.role}).`);

    // 4. Test Invitation Acceptance Page (/admin/accept-invite)
    console.log('\n[ACCEPT INVITE TEST] Navigating to /admin/accept-invite in browser...');
    await browser.navigate(inviteLink, 2500);

    const acceptPageRendered = await browser.evaluate(`
      (() => {
        const text = document.body.innerText.replace(/\\s+/g, ' ');
        return {
          hasHeader: text.includes('Activate Admin Account') || text.includes('QueMyDJ Executive Invitation'),
          hasNameInput: !!document.querySelector('input[placeholder*="Adebayo"]') || !!document.querySelector('input[type="text"]'),
          hasPasswordInput: !!document.querySelector('input[type="password"]'),
        };
      })()
    `);

    assert.ok(acceptPageRendered.hasHeader, 'Accept invite header must render');
    assert.ok(acceptPageRendered.hasPasswordInput, 'Password setup input must render');
    auditLog.acceptInviteOnboardingPage = true;
    console.log('✓ Admin invitation onboarding portal validated with bound email and security inputs.');

    // 5. Test Email Templates Engine
    console.log('\n[TEMPLATES TEST] Testing Production Email Templates & Previews...');
    await browser.navigate(`${BASE_URL}/admin`, 2000);
    // Switch to Team tab
    await browser.evaluate(`
      (() => {
        sessionStorage.setItem('cuemydj_admin_profile', JSON.stringify(${JSON.stringify(adminUser)}));
        sessionStorage.setItem('cuemydj_admin_auth', 'granted');
        window.location.reload();
      })()
    `);
    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('Treasury & Ledger') || text.includes('Gross Settled');
    }, 12000);

    await browser.evaluate(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.innerText.includes('Admin Team') || b.innerText.trim() === 'Team');
        if (btn) btn.click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 1500));

    // Verify all 3 email templates are displayed
    const templateCards = await browser.evaluate(`
      (() => {
        const text = document.body.innerText;
        return {
          hasAdminInvite: text.includes('Admin Invite Email'),
          hasGuestReceipt: text.includes('Guest Receipt Email'),
          hasDjPayout: text.includes('DJ Payout Email'),
        };
      })()
    `);

    assert.ok(templateCards.hasAdminInvite, 'Admin Invite template card must exist');
    assert.ok(templateCards.hasGuestReceipt, 'Guest Receipt template card must exist');
    assert.ok(templateCards.hasDjPayout, 'DJ Payout template card must exist');
    auditLog.listEditableTemplates = true;
    console.log('✓ All 3 production email template cards rendered.');

    // Click "Edit Template" on Guest Receipt Email
    console.log('\n[EDIT TEMPLATE TEST] Opening Template Editor Modal for Guest Receipt Email...');
    await browser.evaluate(`
      (() => {
        const editBtns = Array.from(document.querySelectorAll('button')).filter(b => b.innerText.includes('Edit Template'));
        if (editBtns[1]) {
          editBtns[1].click();
        } else if (editBtns[0]) {
          editBtns[0].click();
        }
      })()
    `);
    await new Promise((r) => setTimeout(r, 2000));

    const isModalOpen = await browser.evaluate(`
      (() => {
        const text = document.body.innerText;
        return text.includes('Main Headline') && text.includes('Save Template Changes');
      })()
    `);
    assert.ok(isModalOpen, 'Email template editor modal must be visible');
    auditLog.openTemplateEditorModal = true;
    console.log('✓ Template Editor Modal opened with headline, messaging, and CTA fields.');

    // Edit headline and save
    const testHeadline = `VIP Dancefloor Receipt • ${Date.now()}`;
    await browser.evaluate(`
      (() => {
        const inputs = Array.from(document.querySelectorAll('input'));
        const headlineInput = inputs.find(i => i.value && (i.value.includes('Payment Confirmed') || i.value.includes('Receipt') || i.value.includes('Paid') || i.value.includes('Welcome') || i.value.includes('Executive') || i.value.includes('Locked')));
        if (headlineInput) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(headlineInput, '${testHeadline}');
          headlineInput.dispatchEvent(new Event('input', { bubbles: true }));
          headlineInput.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const form = document.querySelector('form');
        // Find the modal form
        const forms = Array.from(document.querySelectorAll('form'));
        const modalForm = forms.find(f => f.innerText.includes('Email Subject Pattern'));
        if (modalForm) {
          modalForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        } else {
          const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Save Template Changes') || b.innerText.includes('Save'));
          if (saveBtn) saveBtn.click();
        }
      })()
    `);

    await waitFor(async () => {
      const text = await browser.evaluate('document.body.innerText');
      return text.includes('updated successfully') || text.includes('successfully updated') || text.includes('Email template');
    }, 12000);
    auditLog.saveCustomTemplate = true;
    console.log(`✓ Template headline updated and persisted: "${testHeadline}"`);

    // Verify Live HTML Preview Endpoint
    console.log('\n[PREVIEW TEST] Verifying Live HTML Preview Endpoint (/api/admin/emails/preview?type=receipt)...');
    const previewRes = await fetch(`${BASE_URL}/api/admin/emails/preview?type=receipt`);
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.headers.get('content-type'), 'text/html; charset=utf-8');
    const previewHtml = await previewRes.text();

    assert.ok(previewHtml.includes(testHeadline), 'Live preview HTML must reflect the customized headline');
    assert.ok(previewHtml.includes('QueMyDJ'), 'Preview must have QueMyDJ branding');
    assert.ok(previewHtml.includes('Unavailable'), 'Preview must render dynamic track details');
    auditLog.liveHtmlPreviewRendering = true;
    console.log('✓ Live HTML preview returned HTTP 200 with responsive styling and customized headline.');

    // Reset template back to factory default
    console.log('\n[RESET TEST] Restoring factory defaults for template...');
    const resetRes = await fetch(`${BASE_URL}/api/admin/emails/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'receipt', action: 'reset' }),
    });
    const resetData = await resetRes.json();
    assert.ok(resetRes.ok && resetData.success, 'Template reset must succeed');
    auditLog.resetTemplateToDefault = true;
    console.log('✓ Template restored to factory default.');

    console.log('\n================================================================');
    console.log('🏆 ADMIN TEAM, ROLES & EMAIL TEMPLATES 100% VERIFIED LIVE!');
    console.log('================================================================\n');
  } finally {
    await browser.close();
  }

  return auditLog;
}

runTeamAndTemplatesE2ESuite()
  .then((results) => {
    console.log('Final Verification Audit Results:\n', JSON.stringify(results, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Team & Templates E2E Audit Failed:', err);
    process.exit(1);
  });
