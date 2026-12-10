import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secure-college-notice-board-secret-key-12345!';

function safeEqualHexOrUtf8(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Hash a password using PBKDF2 with SHA-512
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored hash (timing-safe)
 */
export function verifyPassword(password, storedPassword) {
  try {
    const [salt, originalHash] = String(storedPassword || '').split(':');
    if (!salt || !originalHash) return false;
    const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
    return safeEqualHexOrUtf8(hash, originalHash);
  } catch {
    return false;
  }
}

/**
 * Sign a payload as a zero-dependency JWT token using HMAC-SHA256
 */
export function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

/**
 * Verify and decode a JWT token. Returns null if invalid or expired.
 */
export function verifyToken(token) {
  if (!token) return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (!safeEqualHexOrUtf8(signature, expectedSignature)) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));

    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Get authenticated user from request cookie (Server Side)
 */
export async function getSessionUser(cookiesStore) {
  const tokenCookie = cookiesStore.get('token');
  if (!tokenCookie) return null;

  const payload = verifyToken(tokenCookie.value);
  if (!payload) return null;

  return {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

/**
 * Resolve cookie security options cleanly for both HTTPS production and local HTTP LAN deployments
 */
export function getAuthCookieOptions(request) {
  let isHttps = false;
  try {
    const forwardedProto = request?.headers?.get?.('x-forwarded-proto');
    if (forwardedProto) {
      isHttps = forwardedProto.split(',')[0].trim() === 'https';
    } else if (request?.url) {
      isHttps = new URL(request.url).protocol === 'https:';
    }
  } catch {
    isHttps = false;
  }

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  };
}

/**
 * Resolve Admin authorization from session cookie or Bearer JWT / admin passcode
 */
export async function resolveAdminUser(request, cookieStore) {
  let user = await getSessionUser(cookieStore);
  if (!user) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
    if (token) {
      const verifiedToken = verifyToken(token);
      if (verifiedToken) {
        user = { id: verifiedToken.id, role: verifiedToken.role };
      } else {
        const adminPasscode = process.env.ADMIN_PASSCODE || 'admin123';
        if (safeEqualHexOrUtf8(token, adminPasscode)) {
          user = { id: null, role: 'ADMIN' };
        }
      }
    }
  }
  if (!user || user.role !== 'ADMIN') return null;
  return user;
}
