import "dotenv/config";
import { db } from "@workspace/db";
import { usersTable, habitsTable, habitLogsTable, eq, and } from "@workspace/db";
import { addDays, calculateHabitStreak, calculateMaxHabitStreak, dateString, toDateString } from "../../artifacts/api-server/src/lib/auth";

async function runTest() {
  console.log("🧪 Starting Habits Tracker Logic & Progress Test...");

  const today = dateString();
  const dayMinus3 = addDays(today, -3);
  const dayMinus2 = addDays(today, -2);
  const dayMinus1 = addDays(today, -1);

  // 1. Create a test user
  const email = `test_flow_${Date.now()}@example.com`;
  const [userResult] = await db.insert(usersTable).values({
    username: "test_flow",
    email,
    passwordHash: "hash123",
  }).$returningId();
  const userId = userResult.id;
  console.log(`✅ Created test user ${userId} (${email})`);

  // 2. Create Habit 1 (simulated created 3 days ago)
  const [h1Result] = await db.insert(habitsTable).values({
    userId,
    name: "Reading",
    description: "Read 20 pages",
    frequency: "daily",
    type: "boolean",
    createdAt: new Date(`${dayMinus3}T10:00:00Z`),
  }).$returningId();
  const habit1Id = h1Result.id;
  console.log(`✅ Created Habit 1 (id=${habit1Id}, created on ${dayMinus3})`);

  // 3. Log Habit 1 on Day -3, Day -2, Day -1, Day 0
  for (const d of [dayMinus3, dayMinus2, dayMinus1, today]) {
    await db.insert(habitLogsTable).values({
      habitId: habit1Id,
      logDate: d,
      completed: 1,
    });
  }
  console.log(`✅ Logged Habit 1 completions on ${dayMinus3}, ${dayMinus2}, ${dayMinus1}, ${today}`);

  // Test simulation function matching dashboard route
  async function computeDashboard(uid: number) {
    const start = addDays(today, -6);
    const allUserHabits = await db.select().from(habitsTable).where(eq(habitsTable.userId, uid));
    const allLogs = await db.select({
      habitId: habitLogsTable.habitId,
      date: habitLogsTable.logDate,
      completed: habitLogsTable.completed,
    }).from(habitLogsTable)
      .innerJoin(habitsTable, eq(habitLogsTable.habitId, habitsTable.id))
      .where(eq(habitsTable.userId, uid));

    const logsByHabit = new Map<number, string[]>();
    for (const log of allLogs) {
      if (log.completed === 1) {
        const dateKey = toDateString(log.date);
        const list = logsByHabit.get(log.habitId) ?? [];
        list.push(dateKey);
        logsByHabit.set(log.habitId, list);
      }
    }

    let bestStreak = 0;
    for (const habit of allUserHabits) {
      const dates = logsByHabit.get(habit.id) ?? [];
      const maxStreak = calculateMaxHabitStreak(dates);
      const currStreak = calculateHabitStreak(dates, today);
      const streak = Math.max(maxStreak, currStreak);
      if (streak > bestStreak) bestStreak = streak;
    }

    const weekly = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index);
      const activeHabitsOnDate = allUserHabits.filter((habit) => {
        const createdDate = toDateString(habit.createdAt);
        const deletedDate = habit.deletedAt ? toDateString(habit.deletedAt) : null;
        const habitLogDates = logsByHabit.get(habit.id) ?? [];
        const hasLogOnDate = habitLogDates.includes(date);
        const wasCreated = createdDate <= date;
        const wasNotDeletedYet = !deletedDate || deletedDate >= date;
        return (wasCreated && wasNotDeletedYet) || hasLogOnDate;
      });
      const activeHabitIds = new Set(activeHabitsOnDate.map((h) => h.id));
      const completed = allLogs.filter(
        (log) => toDateString(log.date) === date && log.completed === 1 && activeHabitIds.has(log.habitId)
      ).length;
      return {
        date,
        completed,
        total: activeHabitsOnDate.length,
      };
    });

    const activeToday = allUserHabits.filter((habit) => {
      if (habit.deletedAt) return false;
      const createdDate = toDateString(habit.createdAt);
      return createdDate <= today;
    });
    const activeTodayIds = new Set(activeToday.map((h) => h.id));
    const completedToday = allLogs.filter(
      (log) => toDateString(log.date) === today && log.completed === 1 && activeTodayIds.has(log.habitId)
    ).length;

    let weeklyTotal = 0;
    let weeklyCompleted = 0;
    for (const day of weekly) {
      weeklyTotal += day.total;
      weeklyCompleted += day.completed;
    }
    const completionRate = weeklyTotal > 0 ? Math.round((weeklyCompleted / weeklyTotal) * 100) : 0;

    return { totalHabits: activeToday.length, completedToday, completionRate, bestStreak, weekly };
  }

  // Phase 1 Check
  let dash = await computeDashboard(userId);
  console.log("\n📊 Phase 1 (1 habit, 4 days logged):");
  console.log(`  - Today: ${dash.completedToday}/${dash.totalHabits}`);
  console.log(`  - Best streak: ${dash.bestStreak}`);
  console.log(`  - Weekly completion rate: ${dash.completionRate}%`);
  console.log(`  - Day -1: ${dash.weekly.find(d => d.date === dayMinus1)?.completed}/${dash.weekly.find(d => d.date === dayMinus1)?.total}`);
  if (dash.bestStreak !== 4) throw new Error(`Expected best streak 4, got ${dash.bestStreak}`);
  if (dash.completionRate !== 100) throw new Error(`Expected 100% completion rate, got ${dash.completionRate}%`);

  // Phase 2: Add Habit 2 today
  const [h2Result] = await db.insert(habitsTable).values({
    userId,
    name: "Drink water",
    description: "2L daily",
    frequency: "daily",
    type: "boolean",
    createdAt: new Date(`${today}T08:00:00Z`),
  }).$returningId();
  const habit2Id = h2Result.id;
  console.log(`\n✅ Added Habit 2 (id=${habit2Id}) today (${today})`);

  dash = await computeDashboard(userId);
  console.log("\n📊 Phase 2 (After adding Habit 2 today):");
  console.log(`  - Today: ${dash.completedToday}/${dash.totalHabits} (Habit 1 done, Habit 2 pending)`);
  console.log(`  - Day -1: ${dash.weekly.find(d => d.date === dayMinus1)?.completed}/${dash.weekly.find(d => d.date === dayMinus1)?.total}`);
  const dayMinus1Stat = dash.weekly.find(d => d.date === dayMinus1);
  if (dayMinus1Stat?.total !== 1 || dayMinus1Stat?.completed !== 1) {
    throw new Error(`CRITICAL BUG: Adding habit today corrupted Day -1! Expected 1/1, got ${dayMinus1Stat?.completed}/${dayMinus1Stat?.total}`);
  }
  console.log("  ✅ Day -1 is STILL 1/1 (100%)! New habit did not lower previous days!");

  // Phase 3: Delete Habit 1 today
  await db.update(habitsTable).set({ deletedAt: new Date() }).where(eq(habitsTable.id, habit1Id));
  console.log(`\n✅ Soft-deleted Habit 1 today`);

  dash = await computeDashboard(userId);
  console.log("\n📊 Phase 3 (After deleting Habit 1):");
  console.log(`  - Today: ${dash.completedToday}/${dash.totalHabits}`);
  console.log(`  - Best streak: ${dash.bestStreak}`);
  const dayMinus1AfterDelete = dash.weekly.find(d => d.date === dayMinus1);
  console.log(`  - Day -1 after delete: ${dayMinus1AfterDelete?.completed}/${dayMinus1AfterDelete?.total}`);
  if (dayMinus1AfterDelete?.total !== 1 || dayMinus1AfterDelete?.completed !== 1) {
    throw new Error(`CRITICAL BUG: Deleting habit erased Day -1 progress! Expected 1/1, got ${dayMinus1AfterDelete?.completed}/${dayMinus1AfterDelete?.total}`);
  }
  if (dash.bestStreak !== 4) {
    throw new Error(`CRITICAL BUG: Deleting habit wiped best streak! Expected 4, got ${dash.bestStreak}`);
  }
  console.log("  ✅ Day -1 STILL shows 1/1 (100%)!");
  console.log("  ✅ Best streak of 4 is preserved!");

  // Cleanup test user
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY! No historical progress lost, no cross-day corruption!");
  process.exit(0);
}

runTest().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
