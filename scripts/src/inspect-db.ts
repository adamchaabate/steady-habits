import "dotenv/config";
import { db } from "@workspace/db";
import { usersTable, habitsTable, habitLogsTable } from "@workspace/db/schema";

async function main() {
  console.log("=== DB INSPECTION ===");
  const users = await db.select().from(usersTable);
  console.log("USERS:", users.map(u => ({ id: u.id, username: u.username, email: u.email })));

  const habits = await db.select().from(habitsTable);
  console.log("HABITS (count = " + habits.length + "):");
  for (const h of habits) {
    console.log(`  Habit #${h.id} [User ${h.userId}]: "${h.name}" | created: ${h.createdAt?.toISOString()} | deleted: ${h.deletedAt?.toISOString() ?? 'null'} | archived: ${h.isArchived}`);
  }

  const logs = await db.select().from(habitLogsTable);
  console.log("LOGS (count = " + logs.length + "):");
  for (const l of logs) {
    console.log(`  Log #${l.id} | habitId: ${l.habitId} | logDate: ${l.logDate} | completed: ${l.completed}`);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
