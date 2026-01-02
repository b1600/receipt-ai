import { queryOne, insert, update } from '../utils/db';

/**
 * User interface matching database schema
 */
export interface User {
  id: string;
  google_id: string | null;
  email: string;
  name: string | null;
  subscription_tier: 'free' | 'premium';
  stripe_customer_id: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * User creation data (without auto-generated fields)
 */
export interface CreateUserData {
  google_id: string;
  email: string;
  name?: string;
  subscription_tier?: 'free' | 'premium';
}

/**
 * User update data
 */
export interface UpdateUserData {
  name?: string;
  subscription_tier?: 'free' | 'premium';
  stripe_customer_id?: string | null;
}

/**
 * Find user by Google ID
 * @param googleId Google user ID
 * @returns User or null if not found
 */
export async function findUserByGoogleId(googleId: string): Promise<User | null> {
  return queryOne<User>(
    'SELECT * FROM users WHERE google_id = $1',
    [googleId]
  );
}

/**
 * Find user by email
 * @param email User email
 * @returns User or null if not found
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  return queryOne<User>(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
}

/**
 * Find user by ID
 * @param userId User UUID
 * @returns User or null if not found
 */
export async function findUserById(userId: string): Promise<User | null> {
  return queryOne<User>(
    'SELECT * FROM users WHERE id = $1',
    [userId]
  );
}

/**
 * Create a new user
 * @param userData User data
 * @returns Created user
 */
export async function createUser(userData: CreateUserData): Promise<User> {
  const defaultTier = userData.subscription_tier || 'free';
  
  return insert<User>(
    'users',
    {
      google_id: userData.google_id,
      email: userData.email,
      name: userData.name || null,
      subscription_tier: defaultTier,
    }
  );
}

/**
 * Update user information
 * @param userId User UUID
 * @param userData Data to update
 * @returns Updated user
 */
export async function updateUser(
  userId: string,
  userData: UpdateUserData
): Promise<User | null> {
  const updated = await update<User>(
    'users',
    userData,
    { id: userId }
  );

  return updated.length > 0 ? updated[0] : null;
}

/**
 * Create or update user (upsert by Google ID)
 * If user exists, update name and email if provided
 * If user doesn't exist, create new user
 * @param userData User data
 * @returns User (created or updated)
 */
export async function upsertUserByGoogleId(userData: CreateUserData): Promise<User> {
  const existingUser = await findUserByGoogleId(userData.google_id);

  if (existingUser) {
    // Update existing user
    const updateData: UpdateUserData = {};
    if (userData.name) {
      updateData.name = userData.name;
    }
    if (userData.email && userData.email !== existingUser.email) {
      // Email change is rare, but handle it
      // Note: This might fail if new email already exists
      const updated = await update<User>(
        'users',
        { email: userData.email, name: userData.name || existingUser.name },
        { id: existingUser.id }
      );
      return updated[0] || existingUser;
    }
    if (userData.name && userData.name !== existingUser.name) {
      const updated = await update<User>(
        'users',
        { name: userData.name },
        { id: existingUser.id }
      );
      return updated[0] || existingUser;
    }
    return existingUser;
  } else {
    // Create new user
    return createUser(userData);
  }
}

