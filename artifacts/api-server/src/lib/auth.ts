import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { usersTable } from "@workspace/db";
import { db } from "@workspace/db";
import { eq } from "drizzle-orm";

const sessions = new Map<string, number>();
export const sessionCookieName = "habits_session";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(expected, "hex"));
}

export function createSession(userId: number): string {
  const token = randomUUID();
  sessions.set(token, userId);
  return token;
}

export function removeSession(token: string | undefined): void {
  if (token) sessions.delete(token);
}

export function getSessionUserId(token: string | undefined): number | undefined {
  return token ? sessions.get(token) : undefined;
}

export async function getUserById(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user;
}

export function publicUser(user: { id: number; username: string; email: string }) {
  return { id: user.id, username: user.username, email: user.email };
}

// Une journée de rituels se termine à 01h00 du matin.
// Entre 00h00 et 00h59, la date active reste celle de la veille (journée en cours).
// À partir de 01h00, la date bascule automatiquement sur le nouveau jour.
export function getEffectiveTrackingDate(date = new Date()): string {
  const adjusted = new Date(date.getTime() - 1 * 60 * 60 * 1000);
  return adjusted.toISOString().slice(0, 10);
}

export function dateString(date = new Date()): string {
  return getEffectiveTrackingDate(date);
}

export function getTomorrowDate(date = new Date()): string {
  const current = getEffectiveTrackingDate(date);
  return addDays(current, 1);
}

export function toDateString(d: Date | string | null | undefined): string {
  if (!d) return dateString();
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

export function addDays(date: string, amount: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

export function calculateHabitStreak(completedDates: string[], todayStr = dateString()): number {
  const dateSet = new Set(completedDates);
  let streak = 0;
  let cursor = todayStr;

  if (dateSet.has(cursor)) {
    while (dateSet.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
  } else {
    cursor = addDays(todayStr, -1);
    while (dateSet.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return streak;
}

export function calculateMaxHabitStreak(completedDates: string[]): number {
  if (!completedDates || completedDates.length === 0) return 0;
  const sorted = Array.from(new Set(completedDates)).sort();
  let maxStreak = 0;
  let currentStreak = 0;
  let prevDate: string | null = null;

  for (const date of sorted) {
    if (prevDate && addDays(prevDate, 1) === date) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
    }
    prevDate = date;
  }

  return maxStreak;
}

export function checksum(value: string): string {
  return createHash("sha1").update(value).digest("hex");
}