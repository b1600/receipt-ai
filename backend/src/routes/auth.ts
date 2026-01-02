import { Router, Request, Response } from 'express';
import { authenticateWithGoogle } from '../services/authService';
import { DatabaseError } from '../utils/db';

const router = Router();

/**
 * POST /api/auth/google
 * Authenticate user with Google OAuth token
 * 
 * Request body:
 * {
 *   "idToken": "google-id-token-string"
 * }
 * 
 * Response:
 * {
 *   "user": {
 *     "id": "uuid",
 *     "email": "user@example.com",
 *     "name": "User Name",
 *     "subscription_tier": "free"
 *   },
 *   "token": "jwt-token-string"
 * }
 */
router.post('/google', async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body;

    // Validate request
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({
        error: 'Missing or invalid idToken',
        message: 'Please provide a valid Google ID token in the request body',
      });
    }

    // Authenticate user
    const authResult = await authenticateWithGoogle(idToken);

    // Return user and token
    res.status(200).json({
      user: {
        id: authResult.user.id,
        email: authResult.user.email,
        name: authResult.user.name,
        subscription_tier: authResult.user.subscription_tier,
        created_at: authResult.user.created_at,
        updated_at: authResult.user.updated_at,
      },
      token: authResult.token,
    });
  } catch (error) {
    // Handle specific error types
    if (error instanceof DatabaseError) {
      return res.status(500).json({
        error: 'Database error',
        message: error.message,
      });
    }

    if (error instanceof Error) {
      // Check if it's a Google verification error
      if (error.message.includes('Google token verification failed')) {
        return res.status(401).json({
          error: 'Authentication failed',
          message: error.message,
        });
      }

      // Generic error
      return res.status(500).json({
        error: 'Authentication error',
        message: error.message,
      });
    }

    // Unknown error
    return res.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred during authentication',
    });
  }
});

export default router;

