import crypto from 'node:crypto';

interface StoredAdminHash {
  salt: string;
  hash: string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalAdminStore = globalThis as unknown as {
  __reachflowAdminHash?: StoredAdminHash | null;
  __reachflowSessionKey?: Buffer;
  __reachflowAdminRateLimit?: Map<string, RateLimitEntry>;
};

function getSessionSecretKey(): Buffer {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (!globalAdminStore.__reachflowSessionKey) {
    globalAdminStore.__reachflowSessionKey = crypto.randomBytes(32);
  }
  return globalAdminStore.__reachflowSessionKey;
}

function getEnvPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function getAdminAuthStatus(): { configured: boolean; source: 'env' | 'claimed' | 'unset' } {
  if (getEnvPasscode()) {
    return { configured: true, source: 'env' };
  }
  if (globalAdminStore.__reachflowAdminHash) {
    return { configured: true, source: 'claimed' };
  }
  return { configured: false, source: 'unset' };
}

export function claimInitialAdminPasscode(password: string): { ok: boolean; error?: string } {
  const status = getAdminAuthStatus();
  if (status.configured) {
    return { ok: false, error: 'Admin password is already configured.' };
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return { ok: false, error: 'Password must be between 6 and 128 characters.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  globalAdminStore.__reachflowAdminHash = { salt, hash: derived };
  return { ok: true };
}

export function verifyAdminPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
    return false;
  }

  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest();
    const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
    return crypto.timingSafeEqual(expectedDigest, candidateDigest);
  }

  const stored = globalAdminStore.__reachflowAdminHash;
  if (!stored) return false;

  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const storedBuf = Buffer.from(stored.hash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function createAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', getSessionSecretKey())
    .update(payload)
    .digest('base64url');

  return `${payload}.${signature}`;
}

export function verifyAdminToken(token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecretKey())
    .update(payloadB64)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return false;
  }

  if (expectedSig.length !== providedSig.length) return false;
  if (!crypto.timingSafeEqual(expectedSig, providedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

const MAX_ATTEMPTS_PER_WINDOW = 10;
const WINDOW_MS = 5 * 60 * 1000;

export function checkLoginRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  if (!globalAdminStore.__reachflowAdminRateLimit) {
    globalAdminStore.__reachflowAdminRateLimit = new Map();
  }
  const store = globalAdminStore.__reachflowAdminRateLimit;
  const now = Date.now();
  const entry = store.get(clientKey);

  if (!entry || entry.resetAt <= now) {
    store.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  store.set(clientKey, entry);
  return { allowed: true };
}
