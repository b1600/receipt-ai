import { OAuth2Client } from 'google-auth-library';
import { getEnv } from '../config/env';
import { upsertUserByGoogleId, User } from '../models/userModel';
import { generateToken, JWTPayload } from '../utils/jwt';

/**
 * Google OAuth client
 */
const client = new OAuth2Client(
  getEnv('GOOGLE_CLIENT_ID'),
  getEnv('GOOGLE_CLIENT_SECRET')
);

/**
 * Google token verification result
 */
export interface GoogleTokenInfo {
  googleId: string;
  email: string;
  name?: string;
  picture?: string;
}

/**
 * Authentication result
 */
export interface AuthResult {
  user: User;
  token: string;
}

/**
 * Verify Google ID token and extract user information
 * @param idToken Google ID token from client
 * @returns User information from Google
 * @throws Error if token is invalid
 */
export async function verifyGoogleToken(idToken: string): Promise<GoogleTokenInfo> {
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: getEnv('GOOGLE_CLIENT_ID'),
    });

    const payload = ticket.getPayload();
    
    if (!payload) {
      throw new Error('Invalid token payload');
    }

    if (!payload.sub) {
      throw new Error('Missing Google user ID in token');
    }

    if (!payload.email) {
      throw new Error('Missing email in token');
    }

    return {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name || undefined,
      picture: payload.picture || undefined,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Google token verification failed: ${error.message}`);
    }
    throw new Error('Google token verification failed: Unknown error');
  }
}

/**
 * Authenticate user with Google OAuth token
 * Creates or updates user in database and generates JWT token
 * @param idToken Google ID token from client
 * @returns Authentication result with user and JWT token
 */
export async function authenticateWithGoogle(idToken: string): Promise<AuthResult> {
  // Verify Google token
  const googleInfo = await verifyGoogleToken(idToken);

  // Create or update user in database
  const user = await upsertUserByGoogleId({
    google_id: googleInfo.googleId,
    email: googleInfo.email,
    name: googleInfo.name,
    subscription_tier: 'free', // Default to free tier
  });

  // Generate JWT token
  const jwtPayload: JWTPayload = {
    userId: user.id,
    email: user.email,
    subscriptionTier: user.subscription_tier,
  };

  const token = generateToken(jwtPayload);

  return {
    user,
    token,
  };
}

