import 'dotenv/config';
import pool from '../config/database';
import { runMigrations, rollbackLastMigration, getMigrationStatus } from '../config/migrations';

const command = process.argv[2];

async function main() {
  try {
    switch (command) {
      case 'up':
        await runMigrations();
        break;
      case 'down':
        await rollbackLastMigration();
        break;
      case 'status':
        await getMigrationStatus();
        break;
      default:
        console.log('Usage: npm run migrate:<command>');
        console.log('Commands:');
        console.log('  up     - Run all pending migrations');
        console.log('  down   - Rollback the last migration');
        console.log('  status - Show migration status');
        process.exit(1);
    }
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  } finally {
    // Close database connection pool
    await pool.end();
  }
}

main();

