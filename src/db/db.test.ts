import { PGlite } from "@electric-sql/pglite";
import { count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "./schema";
import { seed } from "./seed-data";

// Postgres chạy ngay trong tiến trình test (PGlite): không cần Docker hay Supabase.
const client = new PGlite();
const db = drizzle(client, { schema });
const migrationsFolder = "src/db/migrations";

async function tableCounts() {
  const tables = {
    languages: schema.languages,
    levelSystems: schema.levelSystems,
    topics: schema.topics,
    topicTranslations: schema.topicTranslations,
    lessons: schema.lessons,
    segments: schema.segments,
    segmentTranslations: schema.segmentTranslations,
    pathUnitLessons: schema.pathUnitLessons,
  };
  const entries = await Promise.all(
    Object.entries(tables).map(async ([name, table]) => {
      const [row] = await db.select({ n: count() }).from(table);
      return [name, row.n] as const;
    }),
  );
  return Object.fromEntries(entries);
}

describe("database", () => {
  beforeAll(async () => {
    await migrate(db, { migrationsFolder });
  });

  afterAll(async () => {
    await client.close();
  });

  it("chạy migration lần 2 không lỗi", async () => {
    await expect(migrate(db, { migrationsFolder })).resolves.not.toThrow();
  });

  it("seed tạo đủ dữ liệu mẫu và chạy lại không nhân đôi", async () => {
    await seed(db);
    const first = await tableCounts();
    expect(first).toMatchObject({
      languages: 2,
      topics: 2,
      topicTranslations: 4,
      lessons: 3,
      segments: 10,
      segmentTranslations: 10,
      pathUnitLessons: 2,
    });

    await seed(db);
    expect(await tableCounts()).toEqual(first);
  });

  it("mốc thời gian các câu liên tiếp, không chồng lên nhau", async () => {
    const [lesson] = await db
      .select()
      .from(schema.lessons)
      .where(eq(schema.lessons.slug, "first-snowfall"));
    const rows = await db
      .select()
      .from(schema.segments)
      .where(eq(schema.segments.lessonId, lesson.id))
      .orderBy(schema.segments.idx);

    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].startMs).toBeGreaterThanOrEqual(rows[i - 1].endMs);
    }
    expect(lesson.durationMs).toBeGreaterThan(rows.at(-1)!.endMs);
  });

  // Supabase mở schema public qua Data API: bảng nào thiếu RLS là ai có anon key cũng đọc/ghi được.
  // Bảng mới nhớ thêm .enableRLS() trong schema.ts.
  it("mọi bảng trong public đều bật RLS", async () => {
    const { rows } = await client.query<{
      tablename: string;
      rowsecurity: boolean;
    }>(
      "select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1",
    );
    expect(rows.length).toBe(18);
    expect(rows.filter((r) => !r.rowsecurity).map((r) => r.tablename)).toEqual(
      [],
    );
  });

  it("role không phải chủ bảng, chưa có policy, không đọc được dòng nào", async () => {
    await client.exec(`
      create role test_anon nologin;
      grant usage on schema public to test_anon;
      grant select on all tables in schema public to test_anon;
    `);
    try {
      await client.exec("set role test_anon");
      const { rows } = await client.query<{ n: number }>(
        "select count(*)::int as n from languages",
      );
      expect(rows[0].n).toBe(0);
    } finally {
      await client.exec("reset role");
    }
    // Chủ bảng (role app dùng để kết nối) vẫn thấy dữ liệu.
    const [row] = await db.select({ n: count() }).from(schema.languages);
    expect(row.n).toBe(2);
  });

  it("chặn câu có end_ms <= start_ms", async () => {
    const [lesson] = await db.select().from(schema.lessons).limit(1);
    await expect(
      db.insert(schema.segments).values({
        lessonId: lesson.id,
        idx: 999,
        startMs: 1000,
        endMs: 1000,
        text: "x",
      }),
    ).rejects.toThrow();
  });
});
