import http from 'node:http';
import { initDatabase, pool } from './db.mjs';

const PORT = Number(process.env.PORT || 4000);

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const path = url.pathname;

  try {
    if (req.method === 'GET' && path === '/api/health') {
      await pool.query('SELECT 1');
      return sendJson(res, 200, { ok: true, database: 'neon-postgresql' });
    }

    const match = path.match(/^\/api\/progress\/([a-zA-Z0-9_-]+)$/);
    if (match) {
      const userId = match[1];

      if (req.method === 'GET') {
        const result = await pool.query(
          'SELECT state_json, updated_at FROM skillrise_users WHERE user_id = $1',
          [userId]
        );
        if (result.rows.length === 0) {
          return sendJson(res, 404, { found: false });
        }
        return sendJson(res, 200, {
          found: true,
          state: result.rows[0].state_json,
          updatedAt: result.rows[0].updated_at,
        });
      }

      if (req.method === 'PUT') {
        const body = await readBody(req);
        const state = body.state;
        if (!state || typeof state !== 'object') {
          return sendJson(res, 400, { error: 'Missing state object' });
        }

        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query(
            `INSERT INTO skillrise_users (user_id, state_json, current_day, total_practice_seconds, streak_current, streak_longest, updated_at)
             VALUES ($1, $2::jsonb, $3, $4, $5, $6, NOW())
             ON CONFLICT (user_id) DO UPDATE SET
               state_json = EXCLUDED.state_json,
               current_day = EXCLUDED.current_day,
               total_practice_seconds = EXCLUDED.total_practice_seconds,
               streak_current = EXCLUDED.streak_current,
               streak_longest = EXCLUDED.streak_longest,
               updated_at = NOW()`,
            [
              userId,
              JSON.stringify(state),
              Number(state.currentDay || 1),
              Number(state.totalPracticeSeconds || 0),
              Number(state.streak?.current || 0),
              Number(state.streak?.longest || 0),
            ]
          );

          // Sync evaluations into relational table
          if (state.days && typeof state.days === 'object') {
            for (const day of Object.values(state.days)) {
              if (day?.selfEvaluation) {
                const ev = day.selfEvaluation;
                await client.query(
                  `INSERT INTO skillrise_evaluations (user_id, day_number, average_score, ratings, learned_today, mistakes_made, improve_tomorrow, submitted_at)
                   VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8)
                   ON CONFLICT (user_id, day_number) DO UPDATE SET
                     average_score = EXCLUDED.average_score,
                     ratings = EXCLUDED.ratings,
                     learned_today = EXCLUDED.learned_today,
                     mistakes_made = EXCLUDED.mistakes_made,
                     improve_tomorrow = EXCLUDED.improve_tomorrow,
                     submitted_at = EXCLUDED.submitted_at`,
                  [
                    userId,
                    Number(day.dayNumber),
                    Number(ev.averageScore || 0),
                    JSON.stringify(ev.ratings || {}),
                    ev.learnedToday || '',
                    ev.mistakesMade || '',
                    ev.improveTomorrow || '',
                    ev.submittedAt || new Date().toISOString(),
                  ]
                );
              }
            }
          }

          // Sync journal entries
          if (Array.isArray(state.journal)) {
            await client.query('DELETE FROM skillrise_journal WHERE user_id = $1', [userId]);
            for (const entry of state.journal) {
              await client.query(
                `INSERT INTO skillrise_journal (id, user_id, day_number, entry_date, content, updated_at)
                 VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
                [
                  String(entry.id),
                  userId,
                  Number(entry.dayNumber || 1),
                  String(entry.date || ''),
                  JSON.stringify(entry),
                  entry.updatedAt || new Date().toISOString(),
                ]
              );
            }
          }

          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }

        return sendJson(res, 200, { ok: true, syncedAt: new Date().toISOString() });
      }

      if (req.method === 'DELETE') {
        await pool.query('DELETE FROM skillrise_evaluations WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM skillrise_journal WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM skillrise_users WHERE user_id = $1', [userId]);
        return sendJson(res, 200, { ok: true });
      }
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: 'Database operation failed' });
  }
});

initDatabase()
  .then(() => {
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`SkillRise Neon API running at http://127.0.0.1:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize Neon PostgreSQL:', err);
    process.exit(1);
  });
