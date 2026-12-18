import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { deleteSession, findSessionUser, insertSession } from "./db";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "english_session";
const SESSION_DAYS = 30;

export type SessionUser = { id: string; email: string; name: string };

// ── Пароли: scrypt с солью, формат "scrypt$<salt>$<hash>" ──
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltB64, hashB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64url");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64url"), expected.length);
  return timingSafeEqual(actual, expected);
}

// Хеш для сравнения, когда пользователя нет: время ответа не выдаёт, зарегистрирован ли email.
let dummyHash: Promise<string> | undefined;
export function getDummyHash() {
  return (dummyHash ??= hashPassword(randomUUID()));
}

// ── Сессии: в cookie случайный токен, в базе только его SHA-256 ──
const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await insertSession(sha256(token), userId, new Date(expires));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(sha256(token)).catch((err) => console.error("endSession", err));
  store.delete(SESSION_COOKIE);
}

/** Текущий пользователь или null. Читает cookie — вызывать за <Suspense> или в action/route. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Дальше запрос к базе (в SQLite синхронный, с Date.now()): выполняем только во время запроса.
  await io();
  try {
    const row = await findSessionUser(sha256(token));
    return row ? { id: row.id, email: row.email, name: row.name } : null;
  } catch (err) {
    // База недоступна — показываем сайт как гостю, а не страницу ошибки.
    console.error("getCurrentUser: база недоступна", err);
    return null;
  }
}

// ── Простое ограничение попыток входа (в памяти процесса) ──
const attempts = new Map<string, { count: number; until: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;

export function isLockedOut(key: string) {
  const a = attempts.get(key);
  return !!a && a.until > Date.now() && a.count >= MAX_FAILS;
}

export function registerFailure(key: string) {
  const a = attempts.get(key);
  if (!a || a.until < Date.now()) attempts.set(key, { count: 1, until: Date.now() + WINDOW_MS });
  else a.count++;
}

export function clearFailures(key: string) {
  attempts.delete(key);
}
