import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

function createDb() {
  // prepare: false để chạy được qua pooler chế độ transaction của Supabase (cổng 6543)
  const client = postgres(getServerEnv().DATABASE_URL, { prepare: false });
  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as {
  db?: ReturnType<typeof createDb>;
};

/** Kết nối dùng chung; khi dev giữ qua các lần hot reload để không mở thừa kết nối. */
export function getDb() {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}

export { schema };
