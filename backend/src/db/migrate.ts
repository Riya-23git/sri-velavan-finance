/** Applies SQL migrations from ./drizzle – safe to run on every deploy. */
import path from 'path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';

async function main() {
  const folder = path.resolve(__dirname, '../../drizzle');
  console.log(`Applying migrations from ${folder} …`);
  await migrate(db, { migrationsFolder: folder });
  console.log('✅ Migrations applied');
  await pool.end();
}
main().catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
