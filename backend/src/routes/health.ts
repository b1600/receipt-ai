import { Router, Request, Response } from 'express';
import pool from '../config/database';

const router = Router();

/**
 * Health check endpoint
 * Returns API status and optionally database connection status
 */
router.get('/', async (req: Request, res: Response) => {
  const healthCheck = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  };

  // Optionally check database connection
  const checkDatabase = req.query.db === 'true';
  
  if (checkDatabase) {
    try {
      await pool.query('SELECT 1');
      res.json({
        ...healthCheck,
        database: 'connected',
      });
    } catch (error) {
      res.status(503).json({
        ...healthCheck,
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  } else {
    res.json(healthCheck);
  }
});

export default router;

