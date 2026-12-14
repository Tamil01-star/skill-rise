import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing in .env');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS skillrise_users (
        user_id TEXT PRIMARY KEY,
        state_json JSONB NOT NULL,
        current_day INTEGER NOT NULL DEFAULT 1,
        total_practice_seconds INTEGER NOT NULL DEFAULT 0,
        streak_current INTEGER NOT NULL DEFAULT 0,
        streak_longest INTEGER NOT NULL DEFAULT 0,
        xp INTEGER NOT NULL DEFAULT 0,
        display_name TEXT NOT NULL DEFAULT 'Learner',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE skillrise_users ADD COLUMN IF NOT EXISTS xp INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE skillrise_users ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT 'Learner';

      CREATE TABLE IF NOT EXISTS skillrise_auth_users (
        user_id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS skillrise_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS skillrise_evaluations (
        user_id TEXT NOT NULL,
        day_number INTEGER NOT NULL,
        average_score NUMERIC(4,2) NOT NULL,
        ratings JSONB NOT NULL,
        learned_today TEXT,
        mistakes_made TEXT,
        improve_tomorrow TEXT,
        submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, day_number)
      );

      CREATE TABLE IF NOT EXISTS skillrise_journal (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        day_number INTEGER NOT NULL,
        entry_date TEXT NOT NULL,
        content JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS skillrise_practice_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        module_type TEXT NOT NULL,
        score NUMERIC(5,2),
        summary JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  } finally {
    client.release();
  }
}
