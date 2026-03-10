const { Pool } = require('pg');
const { getDatabaseUrl, getDatabaseSsl, isDatabaseConfigured } = require('./config');

let pool = null;

function getPool() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (!pool) {
    pool = new Pool({
      connectionString: getDatabaseUrl(),
      ssl: getDatabaseSsl(),
    });
    pool.on('error', (error) => {
      console.error('PostgreSQL pool error:', error);
    });
  }

  return pool;
}

async function initDatabase() {
  if (!isDatabaseConfigured()) {
    console.warn('DATABASE_URL is not configured. Auth and cloud save APIs are disabled.');
    return;
  }

  const db = getPool();

  await db.query(`
    CREATE TABLE IF NOT EXISTS app_users (
      id BIGSERIAL PRIMARY KEY,
      provider TEXT NOT NULL,
      provider_user_id TEXT NOT NULL,
      email TEXT,
      display_name TEXT NOT NULL,
      avatar_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (provider, provider_user_id)
    );
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS game_saves (
      user_id BIGINT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
      state_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_app_users_provider_lookup
    ON app_users (provider, provider_user_id);
  `);
}

function mapUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: String(row.id),
    provider: row.provider,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at,
  };
}

async function upsertOAuthUser(profile) {
  const db = getPool();
  const result = await db.query(
    `
      INSERT INTO app_users (provider, provider_user_id, email, display_name, avatar_url)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (provider, provider_user_id)
      DO UPDATE SET
        email = EXCLUDED.email,
        display_name = EXCLUDED.display_name,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = NOW(),
        last_login_at = NOW()
      RETURNING *;
    `,
    [
      profile.provider,
      profile.providerUserId,
      profile.email,
      profile.displayName,
      profile.avatarUrl,
    ]
  );

  return mapUser(result.rows[0]);
}

async function getUserById(userId) {
  const db = getPool();
  const result = await db.query('SELECT * FROM app_users WHERE id = $1 LIMIT 1;', [userId]);
  return mapUser(result.rows[0]);
}

async function getSaveByUserId(userId) {
  const db = getPool();
  const result = await db.query(
    'SELECT state_json, updated_at FROM game_saves WHERE user_id = $1 LIMIT 1;',
    [userId]
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    state: row.state_json,
    updatedAt: row.updated_at,
  };
}

async function upsertGameSave(userId, state) {
  const db = getPool();
  const result = await db.query(
    `
      INSERT INTO game_saves (user_id, state_json)
      VALUES ($1, $2::jsonb)
      ON CONFLICT (user_id)
      DO UPDATE SET
        state_json = EXCLUDED.state_json,
        updated_at = NOW()
      RETURNING state_json, updated_at;
    `,
    [userId, JSON.stringify(state)]
  );

  return {
    state: result.rows[0].state_json,
    updatedAt: result.rows[0].updated_at,
  };
}

async function deleteGameSave(userId) {
  const db = getPool();
  await db.query('DELETE FROM game_saves WHERE user_id = $1;', [userId]);
}

module.exports = {
  initDatabase,
  upsertOAuthUser,
  getUserById,
  getSaveByUserId,
  upsertGameSave,
  deleteGameSave,
};
