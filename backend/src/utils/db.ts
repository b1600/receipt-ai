import pool from '../config/database';
import { QueryResult, QueryConfig, PoolClient } from 'pg';

/**
 * Custom database error class
 */
export class DatabaseError extends Error {
  constructor(
    message: string,
    public code?: string,
    public detail?: string,
    public hint?: string
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

/**
 * Convert PostgreSQL error to DatabaseError
 */
function handleDatabaseError(error: any): DatabaseError {
  const pgError = error as any;
  return new DatabaseError(
    pgError.message || 'Database operation failed',
    pgError.code,
    pgError.detail,
    pgError.hint
  );
}

/**
 * Execute a query and return results
 * @param text SQL query text
 * @param params Query parameters
 * @returns Query result
 */
export async function query<T = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  try {
    const result = await pool.query<T>(text, params);
    return result;
  } catch (error) {
    throw handleDatabaseError(error);
  }
}

/**
 * Execute a query using a query config object
 * @param config Query configuration
 * @returns Query result
 */
export async function queryConfig<T = any>(
  config: QueryConfig
): Promise<QueryResult<T>> {
  try {
    const result = await pool.query<T>(config);
    return result;
  } catch (error) {
    throw handleDatabaseError(error);
  }
}

/**
 * Get a single row from a query result
 * @param text SQL query text
 * @param params Query parameters
 * @returns First row or null if no results
 */
export async function queryOne<T = any>(
  text: string,
  params?: any[]
): Promise<T | null> {
  const result = await query<T>(text, params);
  return result.rows[0] || null;
}

/**
 * Get multiple rows from a query result
 * @param text SQL query text
 * @param params Query parameters
 * @returns Array of rows
 */
export async function queryMany<T = any>(
  text: string,
  params?: any[]
): Promise<T[]> {
  const result = await query<T>(text, params);
  return result.rows;
}

/**
 * Execute a transaction with automatic commit/rollback
 * @param callback Function that receives a client and performs queries
 * @returns Result of the callback function
 */
export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw handleDatabaseError(error);
  } finally {
    client.release();
  }
}

/**
 * Execute a query within a transaction using a client
 * @param client Database client (from transaction)
 * @param text SQL query text
 * @param params Query parameters
 * @returns Query result
 */
export async function queryWithClient<T = any>(
  client: PoolClient,
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  try {
    const result = await client.query<T>(text, params);
    return result;
  } catch (error) {
    throw handleDatabaseError(error);
  }
}

/**
 * Get a single row using a client (for transactions)
 * @param client Database client
 * @param text SQL query text
 * @param params Query parameters
 * @returns First row or null
 */
export async function queryOneWithClient<T = any>(
  client: PoolClient,
  text: string,
  params?: any[]
): Promise<T | null> {
  const result = await queryWithClient<T>(client, text, params);
  return result.rows[0] || null;
}

/**
 * Check if a record exists
 * @param table Table name
 * @param conditions WHERE conditions (object with column: value pairs)
 * @returns True if record exists
 */
export async function exists(
  table: string,
  conditions: Record<string, any>
): Promise<boolean> {
  const keys = Object.keys(conditions);
  const values = Object.values(conditions);
  const whereClause = keys.map((key, index) => `${key} = $${index + 1}`).join(' AND ');
  
  const text = `SELECT 1 FROM ${table} WHERE ${whereClause} LIMIT 1`;
  const result = await query(text, values);
  return result.rowCount > 0;
}

/**
 * Insert a record and return the inserted row
 * @param table Table name
 * @param data Object with column: value pairs
 * @param returning Columns to return (default: '*')
 * @returns Inserted row
 */
export async function insert<T = any>(
  table: string,
  data: Record<string, any>,
  returning: string = '*'
): Promise<T> {
  const keys = Object.keys(data);
  const values = Object.values(data);
  const placeholders = keys.map((_, index) => `$${index + 1}`).join(', ');
  const columns = keys.join(', ');
  
  const text = `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING ${returning}`;
  const result = await query<T>(text, values);
  
  if (result.rows.length === 0) {
    throw new DatabaseError(`Failed to insert into ${table}`);
  }
  
  return result.rows[0];
}

/**
 * Update records and return updated rows
 * @param table Table name
 * @param data Object with column: value pairs to update
 * @param conditions WHERE conditions (object with column: value pairs)
 * @param returning Columns to return (default: '*')
 * @returns Updated rows
 */
export async function update<T = any>(
  table: string,
  data: Record<string, any>,
  conditions: Record<string, any>,
  returning: string = '*'
): Promise<T[]> {
  const updateKeys = Object.keys(data);
  const updateValues = Object.values(data);
  const conditionKeys = Object.keys(conditions);
  const conditionValues = Object.values(conditions);
  
  const updateClause = updateKeys
    .map((key, index) => `${key} = $${index + 1}`)
    .join(', ');
  
  const whereClause = conditionKeys
    .map((key, index) => `${key} = $${updateKeys.length + index + 1}`)
    .join(' AND ');
  
  const values = [...updateValues, ...conditionValues];
  const text = `UPDATE ${table} SET ${updateClause} WHERE ${whereClause} RETURNING ${returning}`;
  
  const result = await query<T>(text, values);
  return result.rows;
}

/**
 * Delete records and return deleted rows
 * @param table Table name
 * @param conditions WHERE conditions (object with column: value pairs)
 * @param returning Columns to return (default: '*')
 * @returns Deleted rows
 */
export async function remove<T = any>(
  table: string,
  conditions: Record<string, any>,
  returning: string = '*'
): Promise<T[]> {
  const keys = Object.keys(conditions);
  const values = Object.values(conditions);
  const whereClause = keys.map((key, index) => `${key} = $${index + 1}`).join(' AND ');
  
  const text = `DELETE FROM ${table} WHERE ${whereClause} RETURNING ${returning}`;
  const result = await query<T>(text, values);
  return result.rows;
}

/**
 * Build a WHERE clause from conditions object
 * @param conditions Object with column: value pairs
 * @param startIndex Starting index for parameter placeholders (default: 1)
 * @returns Object with whereClause string and values array
 */
export function buildWhereClause(
  conditions: Record<string, any>,
  startIndex: number = 1
): { whereClause: string; values: any[] } {
  const keys = Object.keys(conditions);
  const values = Object.values(conditions);
  
  if (keys.length === 0) {
    return { whereClause: '', values: [] };
  }
  
  const whereClause = keys
    .map((key, index) => `${key} = $${startIndex + index}`)
    .join(' AND ');
  
  return { whereClause, values };
}

/**
 * Build pagination parameters for LIMIT/OFFSET
 * @param page Page number (1-indexed)
 * @param pageSize Number of items per page
 * @returns Object with limit and offset
 */
export function buildPagination(page: number = 1, pageSize: number = 10): {
  limit: number;
  offset: number;
} {
  const limit = Math.max(1, Math.min(pageSize, 100)); // Cap at 100
  const offset = Math.max(0, (page - 1) * limit);
  return { limit, offset };
}

