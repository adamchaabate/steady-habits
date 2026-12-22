import { Router } from "express";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, habitLogsTable, habitsTable } from "@workspace/db";
import {
  CreateHabitBody,
  CreateHabitResponse,
  DeleteHabitParams,
  GetHabitsResponse,
  UpdateHabitBody,
  UpdateHabitParams,
  UpdateHabitResponse,
} from "@workspace/api-zod";
import {
  addDays,
  calculateHabitStreak,
  dateString,
  getEffectiveTrackingDate,
  getSessionUserId,
  getTomorrowDate,
  getUserById,
  sessionCookieName,
  toDateString,
} from "../lib/auth";

const router = Router();

async function userIdFromRequest(req: any) {
  const id = getSessionUserId(req.cookies?.[sessionCookieName]);
  return id && await getUserById(id) ? id : undefined;
}

function parseId(value: string | string[]): number {
  return Number(Array.isArray(value) ? value[0] : value);
}

// Convertit le champ tinyint "pinned" (0/1) en booléen propre
function normalizePinned(val: number | boolean | null | undefined): boolean {
  return val === 1 || val === true;
}

router.get("/habits", async (req, res): Promise<void> => {
  const userId = await userIdFromRequest(req);
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }

  const today = dateString();
  const habits = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.userId, userId), isNull(habitsTable.deletedAt)))
    .orderBy(desc(habitsTable.createdAt));

  const logs = await db.select().from(habitLogsTable)
    .innerJoin(habitsTable, eq(habitLogsTable.habitId, habitsTable.id))
    .where(and(eq(habitsTable.userId, userId), isNull(habitsTable.deletedAt)));

  const output = habits.map((habit) => {
    const habitLogs = logs
      .filter((row) => row.habit_logs.habitId === habit.id && row.habit_logs.completed === 1)
      .map((row) => toDateString(row.habit_logs.logDate));

    const streak = calculateHabitStreak(habitLogs, today);
    const createdDateStr = toDateString(habit.createdAt);
    const pinned = normalizePinned(habit.pinned);

    // Habitude pas encore active (créée pour demain ou plus tard) : constance = 0
    if (createdDateStr > today) {
      return {
        ...habit,
        pinned,
        description: habit.description ?? "",
        currentStreak: 0,
        completionRate: 0,
      };
    }

    const daysSinceCreation = Math.max(
      1,
      Math.round((new Date(`${today}T00:00:00Z`).getTime() - new Date(`${createdDateStr}T00:00:00Z`).getTime()) / 86400000) + 1
    );
    const windowDays = Math.min(30, daysSinceCreation);
    const windowStart = addDays(today, -(windowDays - 1));
    const recentLogs = habitLogs.filter((d) => d >= windowStart && d <= today);
    const completionRate = Math.min(100, Math.round((recentLogs.length / windowDays) * 100));

    return {
      ...habit,
      pinned,
      description: habit.description ?? "",
      currentStreak: streak,
      completionRate,
    };
  });

  res.json(GetHabitsResponse.parse(output));
});

router.post("/habits", async (req, res): Promise<void> => {
  const userId = await userIdFromRequest(req);
  const parsed = CreateHabitBody.safeParse(req.body);
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  // Support pour la préparation de demain : ne commence qu'à demain (à 01h00 du matin)
  let createdAt = new Date();
  if (req.body?.startDate) {
    createdAt = new Date(`${req.body.startDate}T00:00:00Z`);
  } else if (req.body?.scheduleForTomorrow) {
    const tomorrowStr = getTomorrowDate();
    createdAt = new Date(`${tomorrowStr}T00:00:00Z`);
  }

  const pinned = parsed.data.pinned ? 1 : 0;

  // MySQL: $returningId() + select
  const [result] = await db.insert(habitsTable).values({
    ...parsed.data,
    pinned,
    userId,
    createdAt,
  }).$returningId();
  const [habit] = await db.select().from(habitsTable).where(eq(habitsTable.id, result.id));
  if (!habit) { res.status(500).json({ error: "Failed to create habit." }); return; }

  res.status(201).json(CreateHabitResponse.parse({
    ...habit,
    pinned: normalizePinned(habit.pinned),
    description: habit.description ?? "",
    currentStreak: 0,
    completionRate: 0,
  }));
});

router.patch("/habits/:id", async (req, res): Promise<void> => {
  const userId = await userIdFromRequest(req);
  const params = UpdateHabitParams.safeParse({ id: parseId(req.params.id) });
  const parsed = UpdateHabitBody.safeParse(req.body);
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }
  if (!params.success || !parsed.success) { res.status(400).json({ error: "Invalid habit." }); return; }

  // Convertit pinned boolean → tinyint pour MySQL
  const updateData: Record<string, any> = { ...parsed.data };
  if (typeof parsed.data.pinned === "boolean") {
    updateData.pinned = parsed.data.pinned ? 1 : 0;
  }

  // MySQL: update o mn ba3d select
  await db.update(habitsTable).set(updateData)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));

  const [habit] = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId)));

  if (!habit) { res.status(404).json({ error: "Habit not found." }); return; }
  res.json(UpdateHabitResponse.parse({
    ...habit,
    pinned: normalizePinned(habit.pinned),
    description: habit.description ?? "",
    currentStreak: 0,
    completionRate: 0,
  }));
});

router.delete("/habits/:id", async (req, res): Promise<void> => {
  const userId = await userIdFromRequest(req);
  const params = DeleteHabitParams.safeParse({ id: parseId(req.params.id) });
  if (!userId) { res.status(401).json({ error: "Not signed in." }); return; }
  if (!params.success) { res.status(400).json({ error: "Invalid habit." }); return; }

  // Soft delete: ma kay-msse7ch, ghir kay-dir deleted_at
  const [existing] = await db.select().from(habitsTable)
    .where(and(eq(habitsTable.id, params.data.id), eq(habitsTable.userId, userId), isNull(habitsTable.deletedAt)));

  if (!existing) { res.status(404).json({ error: "Habit not found." }); return; }

  // Soft delete: la date de suppression correspond à la journée "logique" (coupure 01h)
  // pour que l'historique des jours passés reste intact.
  const effectiveDeleteDate = getEffectiveTrackingDate();
  await db.update(habitsTable).set({ deletedAt: new Date(`${effectiveDeleteDate}T12:00:00Z`) })
    .where(eq(habitsTable.id, params.data.id));

  res.sendStatus(204);
});

export default router;
