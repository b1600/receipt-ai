import jwt, { SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env';

/**
 * JWT payload interface
 */
export interface JWTPayload {
  userId: string;
  email: string;
  subscriptionTier: string;
}

/**
 * Generate a JWT token for a user
 * @param payload User data to encode in token
 * @returns JWT token string
 */
export function generateToken(payload: JWTPayload): string {
  const secret = getEnv('JWT_SECRET');
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    payload,
    secret,
    {
      expiresIn,
      issuer: 'receiptai-api',
      audience: 'receiptai-client',
    } as SignOptions
  );
}

/**
 * Verify and decode a JWT token
 * @param token JWT token string
 * @returns Decoded payload or null if invalid
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const secret = getEnv('JWT_SECRET');
    const decoded = jwt.verify(token, secret, {
      issuer: 'receiptai-api',
      audience: 'receiptai-client',
    }) as JWTPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return null;
    }
    if (error instanceof jwt.TokenExpiredError) {
      return null;
    }
    throw error;
  }
}

/**
 * Extract token from Authorization header
 * @param authHeader Authorization header value (e.g., "Bearer <token>")
 * @returns Token string or null
 */
export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

