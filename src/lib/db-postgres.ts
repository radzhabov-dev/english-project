import "server-only";
import postgres from "postgres";
import type { ProgressRow, SessionUserRow, Store, UserRow } from "./db";

declare global {
  var __englishPg: postgres.Sql | undefined;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires_at);
  CREATE TABLE IF NOT EXISTS progress (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

export async function createPostgresStore(url: string): Promise<Store> {
  // Один пул на процесс (и на горячую перезагрузку в dev).
  // prepare: false — совместимо с пулером Neon/PgBouncer в режиме транзакций.
  const sql = (globalThis.__englishPg ??= postgres(url, {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => {},
  }));

  // Схема создаётся при первом обращении процесса; IF NOT EXISTS делает это идемпотентным.
  await sql.unsafe(SCHEMA);

  return {
    async findUserByEmail(email) {
      const [row] = await sql<UserRow[]>`
        SELECT id, email, name, password_hash, created_at::text AS created_at
        FROM users WHERE email = ${email}`;
      return row;
    },

    async insertUser(u) {
      await sql`
        INSERT INTO users (id, email, name, password_hash, created_at)
        VALUES (${u.id}, ${u.email}, ${u.name}, ${u.password_hash}, ${u.created_at})`;
    },

    async deleteUser(id) {
      await sql`DELETE FROM users WHERE id = ${id}`;
    },

    async insertSession(tokenHash, userId, expiresAt) {
      await sql`DELETE FROM sessions WHERE expires_at < now()`;
      await sql`
        INSERT INTO sessions (token_hash, user_id, expires_at)
        VALUES (${tokenHash}, ${userId}, ${expiresAt.toISOString()})`;
    },

    async findSessionUser(tokenHash) {
      const [row] = await sql<SessionUserRow[]>`
        SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ${tokenHash} AND s.expires_at > now()`;
      return row;
    },

    async deleteSession(tokenHash) {
      await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
    },

    async readProgress(userId) {
      const [row] = await sql<ProgressRow[]>`
        SELECT data::text AS data,
               to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS updated_at
        FROM progress WHERE user_id = ${userId}`;
      return row;
    },

    async writeProgress(userId, data) {
      const now = new Date().toISOString();
      await sql`
        INSERT INTO progress (user_id, data, updated_at) VALUES (${userId}, ${data}::text::jsonb, ${now})
        ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`;
      return now;
    },
  };
}
