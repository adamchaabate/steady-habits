import { Router } from "express";
import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db, habitLogsTable, habitsTable } from "@workspace/db";
import { GetLogsQueryParams, GetLogsResponse, ToggleLogBody, ToggleLogResponse } from "@workspace/api-zod";
import { getSessionUserId, getUserById, sessionCookieName } from "../lib/auth";

const router = Router();

function toDateKey(value: Date | string): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function toApiDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

async function getUserId(req: any) {
  const id = getSessionUserId(req.cookies?.[sessionCookieName]);
  return id && await getUserById(id) ? id : undefined;
}

router.get("/logs", async (req, res): Promise<void> => {
  const userId = await getUserId(req);
  const query = GetLogsQueryParams.safeParse({
    startDate: req.query.startDate ? new Date(String(req.query.startDate)) : undefined,
    endDate: req.query.endDate ? new Date(String(req.query.endDate)) : undefined,
  });
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  const conditions = [eq(habitsTable.userId, userId), isNull(habitsTable.deletedAt)];
  if (query.data.startDate) conditions.push(gte(habitLogsTable.logDate, toDateKey(query.data.startDate)));
  if (query.data.endDate) conditions.push(lte(habitLogsTable.logDate, toDateKey(query.data.endDate)));

  const rows = await db.select({
    id: habitLogsTable.id,
    habitId: habitLogsTable.habitId,
    logDate: habitLogsTable.logDate,
    completed: habitLogsTable.completed,
  }).from(habitLogsTable)
    .innerJoin(habitsTable, eq(habitLogsTable.habitId, habitsTable.id))
    .where(and(...conditions));

  res.json(GetLogsResponse.parse(rows.map((log) => ({
    id: log.id,
    habitId: log.habitId,
    date: toApiDate(log.logDate),
    completed: log.completed === 1,
  }))));
});

router.post("/logs", async (req, res): Promise<void> => {
  const userId = await getUserId(req);
  const parsed = ToggleLogBody.safeParse(req.body);
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [habit] = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.id, parsed.data.habitId), eq(habitsTable.userId, userId), isNull(habitsTable.deletedAt)));
  if (!habit) { res.status(404).json({ error: "Habit not found." }); return; }

  const date = toDateKey(parsed.data.date);
  const [existing] = await db.select().from(habitLogsTable)
    .where(and(eq(habitLogsTable.habitId, parsed.data.habitId), eq(habitLogsTable.logDate, date)));

  if (existing) {
    if (!parsed.data.completed) {
      await db.delete(habitLogsTable).where(eq(habitLogsTable.id, existing.id));
      res.json(ToggleLogResponse.parse({
        id: existing.id,
        habitId: existing.habitId,
        date: toApiDate(existing.logDate),
        completed: false,
      }));
      return;
    }

    // MySQL: update o mn ba3d select
    await db.update(habitLogsTable).set({ completed: 1 }).where(eq(habitLogsTable.id, existing.id));
    const [updated] = await db.select().from(habitLogsTable).where(eq(habitLogsTable.id, existing.id));

    res.json(ToggleLogResponse.parse({
      id: updated.id,
      habitId: updated.habitId,
      date: toApiDate(updated.logDate),
      completed: true,
    }));
    return;
  }

  // MySQL: insert + $returningId() + select
  const [result] = await db.insert(habitLogsTable).values({
    habitId: parsed.data.habitId,
    logDate: date,
    completed: parsed.data.completed ? 1 : 0,
  }).$returningId();

  const [created] = await db.select().from(habitLogsTable).where(eq(habitLogsTable.id, result.id));

  res.json(ToggleLogResponse.parse({
    id: created.id,
    habitId: created.habitId,
    date: toApiDate(created.logDate),
    completed: parsed.data.completed,
  }));
});

export default router;
