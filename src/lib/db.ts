import "server-only";

/**
 * Хранилище аккаунтов, сессий и прогресса.
 * Задан DATABASE_URL (или POSTGRES_URL от интеграции Neon в Vercel) — Postgres,
 * иначе встроенная SQLite в data/app.db: удобно для локального запуска без настроек.
 */
export type UserRow = { id: string; email: string; name: string; password_hash: string; created_at: string };
export type SessionUserRow = { id: string; email: string; name: string };
export type ProgressRow = { data: string; updated_at: string };

export interface Store {
  findUserByEmail(email: string): Promise<UserRow | undefined>;
  insertUser(u: UserRow): Promise<void>;
  deleteUser(id: string): Promise<void>;
  insertSession(tokenHash: string, userId: string, expiresAt: Date): Promise<void>;
  findSessionUser(tokenHash: string): Promise<SessionUserRow | undefined>;
  deleteSession(tokenHash: string): Promise<void>;
  readProgress(userId: string): Promise<ProgressRow | undefined>;
  /** Сохраняет прогресс, возвращает время записи (ISO). */
  writeProgress(userId: string, data: string): Promise<string>;
}

export const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

let store: Promise<Store> | undefined;

// Модуль драйвера подгружаем при первом запросе, а не при сборке.
function getStore(): Promise<Store> {
  if (!databaseUrl && process.env.VERCEL) {
    // Файловая система Vercel только для чтения: SQLite там не работает.
    return Promise.reject(new Error("DATABASE_URL не задан: подключите Postgres (Neon) к проекту Vercel"));
  }
  return (store ??= databaseUrl
    ? import("./db-postgres").then((m) => m.createPostgresStore(databaseUrl))
    : import("./db-sqlite").then((m) => m.createSqliteStore())
  ).catch((err) => {
    store = undefined; // база была недоступна — следующий запрос попробует снова
    throw err;
  });
}

export const findUserByEmail = async (email: string) => (await getStore()).findUserByEmail(email);
export const insertUser = async (u: UserRow) => (await getStore()).insertUser(u);
export const deleteUser = async (id: string) => (await getStore()).deleteUser(id);
export const insertSession = async (tokenHash: string, userId: string, expiresAt: Date) =>
  (await getStore()).insertSession(tokenHash, userId, expiresAt);
export const findSessionUser = async (tokenHash: string) => (await getStore()).findSessionUser(tokenHash);
export const deleteSession = async (tokenHash: string) => (await getStore()).deleteSession(tokenHash);
export const readProgress = async (userId: string) => (await getStore()).readProgress(userId);
export const writeProgress = async (userId: string, data: string) => (await getStore()).writeProgress(userId, data);
