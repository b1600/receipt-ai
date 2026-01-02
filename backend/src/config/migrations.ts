import pool from './database';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

const MIGRATIONS_DIR = join(process.cwd(), 'database', 'migrations');

/**
 * Initialize the migrations table if it doesn't exist
 */
async function initMigrationsTable(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } finally {
    client.release();
  }
}

/**
 * Get list of executed migrations
 */
async function getExecutedMigrations(): Promise<string[]> {
  const client = await pool.connect();
  try {
    const result = await client.query<{ name: string }>(
      'SELECT name FROM migrations ORDER BY id ASC'
    );
    return result.rows.map((row) => row.name);
  } finally {
    client.release();
  }
}

/**
 * Record a migration as executed
 */
async function recordMigration(name: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
  } finally {
    client.release();
  }
}

/**
 * Remove a migration record (for rollback)
 */
async function removeMigration(name: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('DELETE FROM migrations WHERE name = $1', [name]);
  } finally {
    client.release();
  }
}

/**
 * Get all migration files from the migrations directory
 */
async function getMigrationFiles(): Promise<string[]> {
  try {
    const files = await readdir(MIGRATIONS_DIR);
    return files
      .filter((file) => file.endsWith('.sql'))
      .sort(); // Sort alphabetically to ensure order
  } catch (error) {
    throw new Error(`Failed to read migrations directory: ${error}`);
  }
}

/**
 * Execute a migration file
 */
async function executeMigration(name: string, sql: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await recordMigration(name);
    await client.query('COMMIT');
    console.log(`✓ Executed migration: ${name}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw new Error(`Failed to execute migration ${name}: ${error}`);
  } finally {
    client.release();
  }
}

/**
 * Rollback a migration (removes the migration record)
 * Note: This doesn't reverse the SQL changes - that would require down migrations
 */
async function rollbackMigration(name: string): Promise<void> {
  await removeMigration(name);
  console.log(`✓ Rolled back migration: ${name}`);
}

/**
 * Run all pending migrations
 */
export async function runMigrations(): Promise<void> {
  console.log('Running migrations...');
  
  await initMigrationsTable();
  
  const executedMigrations = await getExecutedMigrations();
  const migrationFiles = await getMigrationFiles();
  
  const pendingMigrations = migrationFiles.filter(
    (file) => !executedMigrations.includes(file)
  );
  
  if (pendingMigrations.length === 0) {
    console.log('No pending migrations.');
    return;
  }
  
  console.log(`Found ${pendingMigrations.length} pending migration(s)`);
  
  for (const migrationFile of pendingMigrations) {
    const migrationPath = join(MIGRATIONS_DIR, migrationFile);
    const sql = await readFile(migrationPath, 'utf-8');
    await executeMigration(migrationFile, sql);
  }
  
  console.log('All migrations completed successfully!');
}

/**
 * Rollback the last migration
 */
export async function rollbackLastMigration(): Promise<void> {
  console.log('Rolling back last migration...');
  
  await initMigrationsTable();
  
  const executedMigrations = await getExecutedMigrations();
  
  if (executedMigrations.length === 0) {
    console.log('No migrations to rollback.');
    return;
  }
  
  const lastMigration = executedMigrations[executedMigrations.length - 1];
  await rollbackMigration(lastMigration);
  
  console.log('Rollback completed!');
}

/**
 * Get migration status
 */
export async function getMigrationStatus(): Promise<void> {
  await initMigrationsTable();
  
  const executedMigrations = await getExecutedMigrations();
  const migrationFiles = await getMigrationFiles();
  
  console.log('\nMigration Status:');
  console.log('==================');
  
  for (const file of migrationFiles) {
    const isExecuted = executedMigrations.includes(file);
    const status = isExecuted ? '✓ Executed' : '○ Pending';
    console.log(`${status} - ${file}`);
  }
  
  console.log(`\nTotal: ${executedMigrations.length}/${migrationFiles.length} executed\n`);
}

