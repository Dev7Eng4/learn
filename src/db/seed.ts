import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";
import { seed } from "./seed-data";

// Nạp dữ liệu mẫu (upsert trong một transaction). Chạy lại vẫn an toàn.
async function main() {
  const client = postgres(getServerEnv().DATABASE_URL, {
    max: 1,
    onnotice: () => {}, // bỏ NOTICE "already exists, skipping" khi chạy lại
  });
  try {
    await seed(drizzle(client, { schema }));
  } finally {
    await client.end();
  }
  console.log("✓ Seed xong");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
