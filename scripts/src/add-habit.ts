import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), "../.env") });

import { db } from "@workspace/db";
import { habitsTable } from "@workspace/db/schema";

async function main() {
  const [habit] = await db.insert(habitsTable).values({
    userId: 1,
    name: "Sport",
    description: "30 min jogging",
    frequency: "daily",
    type: "boolean",
    color: "#7c5cff",
    icon: "🏃",
  }).$returningId();

  console.log("✅ Habit zed:", habit);

  const habits = await db.select().from(habitsTable);
  console.log("📋 Habits:", habits);

  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
