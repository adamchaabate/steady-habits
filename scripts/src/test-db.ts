import "dotenv/config";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";

async function main() {
  console.log("🔌 Testing MySQL connection...");

  // 1. Test connection
  const users = await db.select().from(usersTable).limit(5);
  console.log("✅ Connection OK!");
  console.log("👥 Users f database:", users);

  // 2. Zid user test
  const [newUser] = await db
    .insert(usersTable)
    .values({
      username: "test_user",
      email: `test_${Date.now()}@example.com`,
      passwordHash: "test_hash_123",
    })
    .$returningId();

  console.log("✅ User zed:", newUser);

  // 3. Verifi bli tzad
  const allUsers = await db.select().from(usersTable);
  console.log("👥 Users daba:", allUsers);

  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
