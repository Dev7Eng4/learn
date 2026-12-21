import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";

// Áp các migration chưa chạy trong src/db/migrations. Chạy lại không đổi gì.
// Bọc trong main() vì tsx chạy file .ts dạng CJS (không có top-level await).
async function main() {
  const client = postgres(getServerEnv().DATABASE_URL, {
    max: 1,
    onnotice: () => {}, // bỏ NOTICE "already exists, skipping" khi chạy lại
  });
  try {
    await migrate(drizzle(client), { migrationsFolder: "src/db/migrations" });
  } finally {
    await client.end();
  }
  console.log("✓ Migration xong");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
