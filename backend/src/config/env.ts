/**
 * Environment variable validation schema
 * Defines required and optional environment variables with their types
 */
interface EnvSchema {
  required: string[];
  optional: {
    [key: string]: {
      type: 'string' | 'number' | 'boolean';
      defaultValue?: string | number | boolean;
    };
  };
}

const envSchema: EnvSchema = {
  required: [
    'DATABASE_URL',
    'JWT_SECRET',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_S3_BUCKET',
    'OPENAI_API_KEY',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
  ],
  optional: {
    // Server configuration
    NODE_ENV: { type: 'string', defaultValue: 'development' },
    PORT: { type: 'number', defaultValue: 3000 },
    CORS_ORIGIN: { type: 'string', defaultValue: '*' },
    
    // Database configuration
    DB_SSL: { type: 'boolean', defaultValue: false },
    DB_SSL_REJECT_UNAUTHORIZED: { type: 'boolean', defaultValue: true },
    DB_POOL_MAX: { type: 'number', defaultValue: 20 },
    DB_POOL_MIN: { type: 'number', defaultValue: 2 },
    DB_IDLE_TIMEOUT: { type: 'number', defaultValue: 30000 },
    DB_CONNECTION_TIMEOUT: { type: 'number', defaultValue: 2000 },
    DB_STATEMENT_TIMEOUT: { type: 'number', defaultValue: 30000 },
    
    // AWS S3 configuration
    AWS_REGION: { type: 'string', defaultValue: 'us-east-1' },
    
    // JWT configuration
    JWT_EXPIRES_IN: { type: 'string', defaultValue: '7d' },
    
    // Stripe configuration
    STRIPE_PUBLISHABLE_KEY: { type: 'string' },
    
    // Google OAuth configuration
    GOOGLE_REDIRECT_URI: { type: 'string' },
  },
};

/**
 * Validates that all required environment variables are set
 * Throws an error if any required variables are missing
 */
export function validateEnv(): void {
  const missingVars: string[] = [];

  // Check required variables
  for (const varName of envSchema.required) {
    if (!process.env[varName] || process.env[varName]?.trim() === '') {
      missingVars.push(varName);
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.\n' +
      'See backend/.env.example for a complete template.'
    );
  }

  // Validate optional variables have correct types
  for (const [varName, config] of Object.entries(envSchema.optional)) {
    const value = process.env[varName];
    if (value !== undefined) {
      try {
        if (config.type === 'number') {
          const num = parseInt(value, 10);
          if (isNaN(num)) {
            console.warn(`Warning: ${varName} should be a number, got: ${value}`);
          }
        } else if (config.type === 'boolean') {
          const lowerValue = value.toLowerCase();
          if (lowerValue !== 'true' && lowerValue !== 'false') {
            console.warn(`Warning: ${varName} should be a boolean (true/false), got: ${value}`);
          }
        }
      } catch (error) {
        // Ignore validation errors for optional variables
      }
    }
  }
}

/**
 * Get environment variable with optional default value
 */
export function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${key} is not set and no default value provided`);
  }
  return value;
}

/**
 * Get environment variable as number
 */
export function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${key} is not set and no default value provided`);
  }
  const num = parseInt(value, 10);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${key} is not a valid number: ${value}`);
  }
  return num;
}

/**
 * Get environment variable as boolean
 */
export function getEnvBoolean(key: string, defaultValue?: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${key} is not set and no default value provided`);
  }
  return value.toLowerCase() === 'true';
}

