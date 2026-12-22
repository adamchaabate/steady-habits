import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, habitLogsTable, habitsTable } from "@workspace/db";
import { GetDashboardResponse } from "@workspace/api-zod";
import {
  addDays,
  calculateHabitStreak,
  calculateMaxHabitStreak,
  dateString,
  getSessionUserId,
  getUserById,
  sessionCookieName,
  toDateString,
} from "../lib/auth";

const router = Router();

router.get("/dashboard", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req.cookies?.[sessionCookieName]);
  if (!userId || !(await getUserById(userId))) {
    res.status(401).json({ error: "Not signed in." });
    return;
  }

  const today = dateString();
  const start = addDays(today, -6);

  // 1. Get ALL habits for the user (including deleted ones to accurately reconstruct historical days)
  const allUserHabits = await db
    .select()
    .from(habitsTable)
    .where(eq(habitsTable.userId, userId));

  // 2. Get ALL completed logs for the user across all habits
  const allLogs = await db
    .select({
      habitId: habitLogsTable.habitId,
      date: habitLogsTable.logDate,
      completed: habitLogsTable.completed,
    })
    .from(habitLogsTable)
    .innerJoin(habitsTable, eq(habitLogsTable.habitId, habitsTable.id))
    .where(eq(habitsTable.userId, userId));

  // Group completed dates by habit
  const logsByHabit = new Map<number, string[]>();
  for (const log of allLogs) {
    if (log.completed === 1) {
      const dateKey = toDateString(log.date);
      const list = logsByHabit.get(log.habitId) ?? [];
      list.push(dateKey);
      logsByHabit.set(log.habitId, list);
    }
  }

  // 3. Calculate true best streak across all user habits (all-time & current)
  let bestStreak = 0;
  for (const habit of allUserHabits) {
    const dates = logsByHabit.get(habit.id) ?? [];
    const maxStreak = calculateMaxHabitStreak(dates);
    const currStreak = calculateHabitStreak(dates, today);
    const streak = Math.max(maxStreak, currStreak);
    if (streak > bestStreak) {
      bestStreak = streak;
    }
  }

  // 4. Calculate 7-day weekly breakdown.
  // Fair historical calculation:
  // For each date in history, only habits that actually existed on that date
  // (created on/before date AND not deleted before date, or had a check-in) are counted in 'total'.
  // This guarantees:
  // - Adding new habits today does NOT lower yesterday's percentage.
  // - Deleting habits today does NOT erase yesterday's recorded progress.
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);

    const activeHabitsOnDate = allUserHabits.filter((habit) => {
      const createdDate = toDateString(habit.createdAt);
      const deletedDate = habit.deletedAt ? toDateString(habit.deletedAt) : null;
      const habitLogDates = logsByHabit.get(habit.id) ?? [];
      const hasLogOnDate = habitLogDates.includes(date);
      const isPinned = habit.pinned === 1;

      // Une habitude comptait dans le total d'un jour si :
      // - elle existait ce jour-là (créée avant ou le jour même)
      // - elle n'avait PAS encore été supprimée ce jour-là (supprimée le lendemain ou après)
      //   → on utilise > et non >= pour que le jour de suppression compte encore
      const wasNotDeletedYet = !deletedDate || deletedDate > date;

      if (isPinned) {
        // Épinglée : active depuis sa création jusqu'à sa suppression
        return (createdDate <= date && wasNotDeletedYet) || hasLogOnDate;
      } else {
        // Non-épinglée : active uniquement le jour de sa création
        return (createdDate === date && wasNotDeletedYet) || hasLogOnDate;
      }
    });

    const activeHabitIds = new Set(activeHabitsOnDate.map((h) => h.id));
    const completed = allLogs.filter(
      (log) => toDateString(log.date) === date && log.completed === 1 && activeHabitIds.has(log.habitId)
    ).length;

    return {
      date,
      label: new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short" }),
      completed,
      total: activeHabitsOnDate.length,
    };
  });

  // 5. Habitudes actives aujourd'hui :
  //    - épinglées (pinned=1) : actives depuis leur création jusqu'à aujourd'hui (comportement permanent)
  //    - non-épinglées : actives uniquement le jour de leur création (éphémères, 1 seul jour)
  const activeToday = allUserHabits.filter((habit) => {
    if (habit.deletedAt) return false;
    const createdDate = toDateString(habit.createdAt);
    const isPinned = habit.pinned === 1;
    if (isPinned) {
      return createdDate <= today;
    } else {
      // Non-épinglée : apparaît uniquement le jour de sa création
      return createdDate === today;
    }
  });
  const activeTodayIds = new Set(activeToday.map((h) => h.id));
  const completedToday = allLogs.filter(
    (log) => toDateString(log.date) === today && log.completed === 1 && activeTodayIds.has(log.habitId)
  ).length;

  // 6. Weekly average completion rate across days that had active habits
  let weeklyTotal = 0;
  let weeklyCompleted = 0;
  for (const day of weekly) {
    weeklyTotal += day.total;
    weeklyCompleted += day.completed;
  }
  const completionRate = weeklyTotal > 0 ? Math.round((weeklyCompleted / weeklyTotal) * 100) : 0;

  res.json(
    GetDashboardResponse.parse({
      today: new Date(`${today}T00:00:00Z`),
      totalHabits: activeToday.length,
      completedToday,
      completionRate,
      bestStreak,
      weekly: weekly.map((day) => ({ ...day, date: new Date(`${day.date}T00:00:00Z`) })),
    })
  );
});

export default router;
