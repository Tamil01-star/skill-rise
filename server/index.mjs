import crypto from 'node:crypto';
import http from 'node:http';
import {
  evaluateInterviewTurn,
  evaluateSpeech,
  generatePersonalCoachPlan,
  isGeminiConfigured,
  runConversationTurn,
  runDebateTurn,
  runGdTurn,
  runSituationTurn,
} from './ai.mjs';
import { initDatabase, pool, withDbRetry } from './db.mjs';

const PORT = Number(process.env.PORT || 4000);

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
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

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, expected] = String(stored || '').split(':');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

async function getSessionUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const res = await pool.query(
    `SELECT u.user_id, u.email, u.display_name
     FROM skillrise_sessions s
     JOIN skillrise_auth_users u ON u.user_id = s.user_id
     WHERE s.token = $1 AND s.expires_at > NOW()`,
    [token]
  );
  return res.rows[0] || null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const path = url.pathname;

  try {
    if (req.method === 'GET' && path === '/api/health') {
      let databaseReachable = false;
      try {
        await withDbRetry(() => pool.query('SELECT 1'), 1);
        databaseReachable = true;
      } catch {
        databaseReachable = false;
      }
      return sendJson(res, 200, {
        ok: true,
        database: databaseReachable ? 'neon-postgresql' : 'local-fallback',
        databaseReachable,
        geminiConfigured: isGeminiConfigured(),
      });
    }

    // Auth endpoints
    if (req.method === 'POST' && path === '/api/auth/register') {
      const { email, password, displayName } = await readBody(req);
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanName = String(displayName || '').trim();
      if (!cleanEmail.includes('@') || String(password || '').length < 6 || !cleanName) {
        return sendJson(res, 400, {
          error: 'Provide a valid email, display name, and password (6+ chars).',
        });
      }

      const existing = await pool.query('SELECT user_id FROM skillrise_auth_users WHERE email = $1', [cleanEmail]);
      if (existing.rows.length > 0) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const userId = `u_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const pwHash = hashPassword(String(password));
      await pool.query(
        'INSERT INTO skillrise_auth_users (user_id, email, display_name, password_hash) VALUES ($1, $2, $3, $4)',
        [userId, cleanEmail, cleanName, pwHash]
      );

      const token = crypto.randomBytes(32).toString('hex');
      await pool.query(
        `INSERT INTO skillrise_sessions (token, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
        [token, userId]
      );

      return sendJson(res, 201, {
        token,
        user: { userId, email: cleanEmail, displayName: cleanName },
      });
    }

    if (req.method === 'POST' && path === '/api/auth/login') {
      const { email, password } = await readBody(req);
      const cleanEmail = String(email || '').trim().toLowerCase();
      const found = await pool.query(
        'SELECT user_id, email, display_name, password_hash FROM skillrise_auth_users WHERE email = $1',
        [cleanEmail]
      );
      if (found.rows.length === 0 || !verifyPassword(String(password || ''), found.rows[0].password_hash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      const user = found.rows[0];
      const token = crypto.randomBytes(32).toString('hex');
      await pool.query(
        `INSERT INTO skillrise_sessions (token, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
        [token, user.user_id]
      );
      return sendJson(res, 200, {
        token,
        user: { userId: user.user_id, email: user.email, displayName: user.display_name },
      });
    }

    if (req.method === 'POST' && path === '/api/auth/logout') {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      if (token) {
        await pool.query('DELETE FROM skillrise_sessions WHERE token = $1', [token]);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && path === '/api/auth/me') {
      const user = await getSessionUser(req);
      if (!user) return sendJson(res, 401, { authenticated: false });
      return sendJson(res, 200, {
        authenticated: true,
        user: { userId: user.user_id, email: user.email, displayName: user.display_name },
      });
    }

    // Real Leaderboard from Neon DB
    if (req.method === 'GET' && path === '/api/leaderboard') {
      const rows = await withDbRetry(() =>
        pool.query(
          `SELECT user_id, display_name, current_day, streak_current, xp, updated_at
           FROM skillrise_users
           ORDER BY xp DESC, current_day DESC
           LIMIT 20`
        )
      );
      return sendJson(res, 200, { entries: rows.rows });
    }

    // AI Endpoints
    if (req.method === 'GET' && path === '/api/ai/status') {
      return sendJson(res, 200, {
        geminiConfigured: isGeminiConfigured(),
        mode: isGeminiConfigured() ? 'gemini' : 'local-nlp',
      });
    }

    if (req.method === 'POST' && path === '/api/ai/evaluate-speech') {
      const body = await readBody(req);
      const result = await evaluateSpeech(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/conversation') {
      const body = await readBody(req);
      const result = await runConversationTurn(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/interview') {
      const body = await readBody(req);
      const result = await evaluateInterviewTurn(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/gd') {
      const body = await readBody(req);
      const result = await runGdTurn(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/debate') {
      const body = await readBody(req);
      const result = await runDebateTurn(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/situation') {
      const body = await readBody(req);
      const result = await runSituationTurn(body);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && path === '/api/ai/coach') {
      const body = await readBody(req);
      const result = await generatePersonalCoachPlan(body);
      return sendJson(res, 200, result);
    }

    // User Progress CRUD
    const match = path.match(/^\/api\/progress\/([a-zA-Z0-9_-]+)$/);
    if (match) {
      const userId = match[1];
      if (userId !== 'default-learner') {
        const sessionUser = await getSessionUser(req);
        if (!sessionUser || sessionUser.user_id !== userId) {
          return sendJson(res, 403, { error: 'Unauthorized user data access' });
        }
      }

      if (req.method === 'GET') {
        const result = await withDbRetry(() =>
          pool.query(
            'SELECT state_json, updated_at FROM skillrise_users WHERE user_id = $1',
            [userId]
          )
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

        await withDbRetry(async () => {
          const client = await pool.connect();
          try {
            await client.query('BEGIN');
          await client.query(
            `INSERT INTO skillrise_users (user_id, state_json, current_day, total_practice_seconds, streak_current, streak_longest, xp, display_name, updated_at)
             VALUES ($1, $2::jsonb, $3, $4, $5, $6, $7, $8, NOW())
             ON CONFLICT (user_id) DO UPDATE SET
               state_json = EXCLUDED.state_json,
               current_day = EXCLUDED.current_day,
               total_practice_seconds = EXCLUDED.total_practice_seconds,
               streak_current = EXCLUDED.streak_current,
               streak_longest = EXCLUDED.streak_longest,
               xp = EXCLUDED.xp,
               display_name = EXCLUDED.display_name,
               updated_at = NOW()`,
            [
              userId,
              JSON.stringify(state),
              Number(state.currentDay || 1),
              Number(state.totalPracticeSeconds || 0),
              Number(state.streak?.current || 0),
              Number(state.streak?.longest || 0),
              Number(state.gamification?.xp || 0),
              String(state.settings?.userName || 'Learner'),
            ]
          );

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
        });

        return sendJson(res, 200, { ok: true, syncedAt: new Date().toISOString() });
      }

      if (req.method === 'DELETE') {
        await pool.query('DELETE FROM skillrise_evaluations WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM skillrise_journal WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM skillrise_practice_history WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM skillrise_users WHERE user_id = $1', [userId]);
        return sendJson(res, 200, { ok: true });
      }
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: 'Server operation failed' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`SkillRise Neon & AI API running at http://127.0.0.1:${PORT}`);
});

initDatabase().catch((err) => {
  console.warn('Neon PostgreSQL initial warm-up warning (will retry on requests):', err.message);
});
