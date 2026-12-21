import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Chỉ cần cho migrate / push / studio; `drizzle-kit generate` không kết nối DB.
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
