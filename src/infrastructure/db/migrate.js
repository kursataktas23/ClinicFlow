import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './connection.js';
import logger from '../../utils/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, 'migrations');

const runMigrations = async () => {
    const client = await pool.connect();

    try {
        // Ensure migrations tracking table exists
        await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // Read all .sql files sorted by name
        const files = (await readdir(MIGRATIONS_DIR))
            .filter((f) => f.endsWith('.sql'))
            .sort();

        // Get already-executed migrations
        const { rows: executed } = await client.query('SELECT filename FROM _migrations');
        const executedSet = new Set(executed.map((r) => r.filename));

        let count = 0;
        for (const file of files) {
            if (executedSet.has(file)) {
                logger.debug(`Skipping already executed: ${file}`);
                continue;
            }

            const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf-8');

            await client.query('BEGIN');
            try {
                await client.query(sql);
                await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
                await client.query('COMMIT');
                logger.info(`✅ Migrated: ${file}`);
                count++;
            } catch (err) {
                await client.query('ROLLBACK');
                logger.error(`❌ Migration failed: ${file}`, { error: err.message });
                throw err;
            }
        }

        if (count === 0) {
            logger.info('No new migrations to run.');
        } else {
            logger.info(`${count} migration(s) completed.`);
        }
    } finally {
        client.release();
        await pool.end();
    }
};

// Run if called directly
runMigrations().catch((err) => {
    logger.error('Migration process failed', { error: err.message });
    process.exit(1);
});
