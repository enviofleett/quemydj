import crypto from 'crypto';

interface ResetTokenPayload {
  email: string;
  userType: 'admin' | 'user';
  exp: number;
}

function getResetSecret(): string {
  return (
    process.env.PASSWORD_RESET_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'quemydj-secure-password-reset-2026'
  );
}

export function createPasswordResetToken(params: {
  email: string;
  userType?: 'admin' | 'user';
  ttlMs?: number;
}): string {
  const payload: ResetTokenPayload = {
    email: params.email.toLowerCase().trim(),
    userType: params.userType === 'admin' ? 'admin' : 'user',
    exp: Date.now() + (params.ttlMs ?? 60 * 60 * 1000), // 1 hour default
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getResetSecret())
    .update(encoded)
    .digest('base64url');

  return `${encoded}.${sig}`;
}

export function verifyPasswordResetToken(
  token: string
): { valid: true; email: string; userType: 'admin' | 'user' } | { valid: false; error: string } {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, error: 'Invalid password reset link.' };
    }

    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getResetSecret())
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: false, error: 'Invalid or tampered password reset link.' };
    }

    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ResetTokenPayload;
    if (!parsed.email || !parsed.exp) {
      return { valid: false, error: 'Malformed password reset token.' };
    }

    if (Date.now() > parsed.exp) {
      return { valid: false, error: 'This password reset link has expired. Please request a new one.' };
    }

    return {
      valid: true,
      email: parsed.email.toLowerCase().trim(),
      userType: parsed.userType === 'admin' ? 'admin' : 'user',
    };
  } catch {
    return { valid: false, error: 'Invalid password reset link.' };
  }
}
