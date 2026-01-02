import { Pool, PoolConfig } from 'pg';
import { getEnv, getEnvNumber, getEnvBoolean } from './env';

/**
 * Database connection pool configuration
 */
const poolConfig: PoolConfig = {
  connectionString: getEnv('DATABASE_URL'),
  ssl: process.env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: getEnvBoolean('DB_SSL_REJECT_UNAUTHORIZED', true) }
    : getEnvBoolean('DB_SSL', false),
  max: getEnvNumber('DB_POOL_MAX', 20),
  min: getEnvNumber('DB_POOL_MIN', 2),
  idleTimeoutMillis: getEnvNumber('DB_IDLE_TIMEOUT', 30000),
  connectionTimeoutMillis: getEnvNumber('DB_CONNECTION_TIMEOUT', 2000),
  statement_timeout: getEnvNumber('DB_STATEMENT_TIMEOUT', 30000),
};

/**
 * PostgreSQL connection pool
 */
const pool = new Pool(poolConfig);

/**
 * Test database connection
 */
export async function testConnection(): Promise<boolean> {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database connection successful:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Connection event handlers
pool.on('connect', () => {
  console.log('New database client connected');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
  // Don't exit in production, let the app handle reconnection
  if (process.env.NODE_ENV !== 'production') {
    process.exit(-1);
  }
});

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down database pool...');
  try {
    await pool.end();
    console.log('Database pool closed successfully');
  } catch (error) {
    console.error('Error closing database pool:', error);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export default pool;

