import { date, decimal, int, mysqlTable, timestamp, tinyint, unique } from "drizzle-orm/mysql-core";
import { habitsTable } from "./habits";

export const habitLogsTable = mysqlTable(
  "habit_logs",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    habitId: int("habit_id", { unsigned: true }).notNull().references(() => habitsTable.id, { onDelete: "cascade" }),
    logDate: date("log_date", { mode: "string" }).notNull(),
    value: decimal("value", { precision: 6, scale: 2 }),
    completed: tinyint("completed").notNull().default(1),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [unique("habit_logs_habit_date_unique").on(table.habitId, table.logDate)],
);

export type HabitLog = typeof habitLogsTable.$inferSelect;
