import { decimal, int, mysqlEnum, mysqlTable, timestamp, tinyint, varchar } from "drizzle-orm/mysql-core";
import { usersTable } from "./users";

export const habitsTable = mysqlTable("habits", {
  id: int("id", { unsigned: true }).autoincrement().primaryKey(),
  userId: int("user_id", { unsigned: true }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 150 }).notNull(),
  description: varchar("description", { length: 255 }),
  frequency: mysqlEnum("frequency", ["daily", "weekly"]).notNull().default("daily"),
  type: mysqlEnum("type", ["boolean", "numeric"]).notNull().default("boolean"),
  unit: varchar("unit", { length: 30 }),
  targetValue: decimal("target_value", { precision: 6, scale: 2 }),
  color: varchar("color", { length: 20 }).default("#7c5cff"),
  icon: varchar("icon", { length: 50 }).default("✅"),
  position: int("position", { unsigned: true }).notNull().default(0),
  isArchived: tinyint("is_archived").notNull().default(0),
  pinned: tinyint("pinned").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export type Habit = typeof habitsTable.$inferSelect;
