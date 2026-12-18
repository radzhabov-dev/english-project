import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Встроенная в Node (≥ 22.5) SQLite: аккаунты, сессии и прогресс в одном файле.
 * Путь задаётся DATABASE_PATH, по умолчанию data/app.db в корне проекта.
 * Для бессерверного хостинга (Vercel) файл не сохраняется между вызовами —
 * там этот модуль нужно заменить на Postgres с тем же набором функций.
 */
const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");

declare global {
  var __englishDb: DatabaseSync | undefined;
}

function open() {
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

// Открываем при первом запросе (не при сборке), один экземпляр на процесс.
function db(): DatabaseSync {
  return (globalThis.__englishDb ??= open());
}

export type UserRow = { id: string; email: string; name: string; password_hash: string; created_at: string };

export function findUserByEmail(email: string) {
  return db().prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
}

export function insertUser(u: UserRow) {
  db().prepare("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)").run(
    u.id,
    u.email,
    u.name,
    u.password_hash,
    u.created_at,
  );
}

export function deleteUser(id: string) {
  db().prepare("DELETE FROM users WHERE id = ?").run(id);
}

export function insertSession(tokenHash: string, userId: string, expiresAt: number) {
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(tokenHash, userId, expiresAt);
}

export function findSessionUser(tokenHash: string) {
  return db()
    .prepare(
      `SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(tokenHash, Date.now()) as { id: string; email: string; name: string; expires_at: number } | undefined;
}

export function deleteSession(tokenHash: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export function readProgress(userId: string) {
  return db().prepare("SELECT data, updated_at FROM progress WHERE user_id = ?").get(userId) as
    | { data: string; updated_at: string }
    | undefined;
}

export function writeProgress(userId: string, data: string) {
  const now = new Date().toISOString();
  db().prepare(
    `INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
  ).run(userId, data, now);
  return now;
}
