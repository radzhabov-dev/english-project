import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ProgressRow, SessionUserRow, Store, UserRow } from "./db";

/**
 * Встроенная в Node (≥ 22.5) SQLite для локального запуска.
 * Путь задаётся DATABASE_PATH, по умолчанию data/app.db в корне проекта.
 * На бессерверном хостинге файл не сохраняется — там задайте DATABASE_URL (Postgres).
 */
declare global {
  var __englishDb: DatabaseSync | undefined;
}

function open() {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS progress (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  return db;
}

export function createSqliteStore(): Store {
  const db = (globalThis.__englishDb ??= open());

  return {
    async findUserByEmail(email) {
      return db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
    },

    async insertUser(u) {
      db.prepare("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)").run(
        u.id,
        u.email,
        u.name,
        u.password_hash,
        u.created_at,
      );
    },

    async deleteUser(id) {
      db.prepare("DELETE FROM users WHERE id = ?").run(id);
    },

    async insertSession(tokenHash, userId, expiresAt) {
      db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
      db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
        tokenHash,
        userId,
        expiresAt.getTime(),
      );
    },

    async findSessionUser(tokenHash) {
      return db
        .prepare(
          `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ? AND s.expires_at > ?`,
        )
        .get(tokenHash, Date.now()) as SessionUserRow | undefined;
    },

    async deleteSession(tokenHash) {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    },

    async readProgress(userId) {
      return db.prepare("SELECT data, updated_at FROM progress WHERE user_id = ?").get(userId) as
        | ProgressRow
        | undefined;
    },

    async writeProgress(userId, data) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      ).run(userId, data, now);
      return now;
    },
  };
}
