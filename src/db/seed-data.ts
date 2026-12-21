import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

type SeedLesson = {
  slug: string;
  title: string;
  level: string;
  levelRank: number;
  accent: string;
  /** [câu tiếng Anh, bản dịch tiếng Việt, độ dài ms, cách viết khác] */
  segments: [text: string, vi: string, ms: number, alt?: string[]][];
};

type SeedTopic = {
  slug: string;
  levelMin: number;
  levelMax: number;
  sort: number;
  translations: Record<"vi" | "en", { title: string; description: string }>;
  lessons: SeedLesson[];
};

// Nội dung mẫu tự soạn cho môi trường dev (chưa có file audio: media_url để trống).
const TOPICS: SeedTopic[] = [
  {
    slug: "daily-life",
    levelMin: 1,
    levelMax: 2,
    sort: 1,
    translations: {
      vi: {
        title: "Đời sống hằng ngày",
        description: "Những câu nói quen thuộc mỗi ngày.",
      },
      en: {
        title: "Daily life",
        description: "Everyday phrases you hear all the time.",
      },
    },
    lessons: [
      {
        slug: "morning-routine",
        title: "My morning routine",
        level: "A1",
        levelRank: 1,
        accent: "en-US",
        segments: [
          [
            "I wake up at seven every morning.",
            "Mỗi sáng tôi thức dậy lúc bảy giờ.",
            2600,
            ["I wake up at 7 every morning."],
          ],
          [
            "First, I drink a glass of water.",
            "Đầu tiên, tôi uống một cốc nước.",
            2400,
          ],
          [
            "Then I make coffee and read the news.",
            "Sau đó tôi pha cà phê và đọc tin tức.",
            2900,
          ],
          [
            "I leave home at half past eight.",
            "Tôi ra khỏi nhà lúc tám giờ rưỡi.",
            2500,
          ],
        ],
      },
      {
        slug: "at-the-market",
        title: "At the market",
        level: "A2",
        levelRank: 2,
        accent: "en-GB",
        segments: [
          [
            "How much are these apples?",
            "Mấy quả táo này bao nhiêu tiền?",
            2000,
          ],
          [
            "They're two dollars a kilo.",
            "Hai đô la một cân.",
            2100,
            ["They are two dollars a kilo.", "They're $2 a kilo."],
          ],
          ["Can I have three kilos, please?", "Cho tôi ba cân nhé.", 2300],
        ],
      },
    ],
  },
  {
    slug: "short-stories",
    levelMin: 1,
    levelMax: 3,
    sort: 2,
    translations: {
      vi: {
        title: "Truyện ngắn",
        description: "Những câu chuyện nhỏ dễ nghe.",
      },
      en: {
        title: "Short stories",
        description: "Little stories that are easy to follow.",
      },
    },
    lessons: [
      {
        slug: "first-snowfall",
        title: "The first snowfall",
        level: "A1",
        levelRank: 1,
        accent: "en-US",
        segments: [
          [
            "Today is the first snowfall of the year.",
            "Hôm nay là trận tuyết đầu tiên trong năm.",
            2800,
          ],
          [
            "Mia runs to the window and smiles.",
            "Mia chạy tới cửa sổ và mỉm cười.",
            2500,
          ],
          [
            "She can't wait to build a snowman.",
            "Cô bé nóng lòng muốn đắp người tuyết.",
            2400,
            ["She cannot wait to build a snowman."],
          ],
        ],
      },
    ],
  },
];

/** Khoảng đệm giữa hai câu trong file audio giả định */
const GAP_MS = 400;

/**
 * Nạp dữ liệu mẫu. Chạy lại nhiều lần vẫn an toàn: mọi lệnh đều là upsert.
 */
export async function seed(db: Db) {
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.languages)
      .values([
        {
          code: "en",
          nameNative: "English",
          script: "Latn",
          gradingPack: "en",
          isLearnable: true,
          isUi: true,
          status: "active",
        },
        {
          code: "vi",
          nameNative: "Tiếng Việt",
          script: "Latn",
          gradingPack: "latin",
          isLearnable: false,
          isUi: true,
          status: "active",
        },
      ])
      .onConflictDoUpdate({
        target: schema.languages.code,
        set: {
          nameNative: sql`excluded.name_native`,
          script: sql`excluded.script`,
          gradingPack: sql`excluded.grading_pack`,
          isLearnable: sql`excluded.is_learnable`,
          isUi: sql`excluded.is_ui`,
          status: sql`excluded.status`,
        },
      });

    await tx
      .insert(schema.levelSystems)
      .values([
        { id: "cefr", labels: ["A1", "A2", "B1", "B2", "C1", "C2"] },
        { id: "jlpt", labels: ["N5", "N4", "N3", "N2", "N1"] },
        { id: "hsk", labels: ["1", "2", "3", "4", "5", "6", "7", "8", "9"] },
        { id: "topik", labels: ["1", "2", "3", "4", "5", "6"] },
      ])
      .onConflictDoUpdate({
        target: schema.levelSystems.id,
        set: { labels: sql`excluded.labels` },
      });

    const lessonIdsBySlug = new Map<string, string>();

    for (const topic of TOPICS) {
      const [{ id: topicId }] = await tx
        .insert(schema.topics)
        .values({
          targetLang: "en",
          slug: topic.slug,
          levelSystem: "cefr",
          levelMin: topic.levelMin,
          levelMax: topic.levelMax,
          sort: topic.sort,
          isPublished: true,
        })
        .onConflictDoUpdate({
          target: [schema.topics.targetLang, schema.topics.slug],
          set: {
            levelMin: topic.levelMin,
            levelMax: topic.levelMax,
            sort: topic.sort,
            isPublished: true,
          },
        })
        .returning({ id: schema.topics.id });

      await tx
        .insert(schema.topicTranslations)
        .values(
          Object.entries(topic.translations).map(([locale, t]) => ({
            topicId,
            locale,
            title: t.title,
            description: t.description,
          })),
        )
        .onConflictDoUpdate({
          target: [
            schema.topicTranslations.topicId,
            schema.topicTranslations.locale,
          ],
          set: {
            title: sql`excluded.title`,
            description: sql`excluded.description`,
          },
        });

      for (const lesson of topic.lessons) {
        let cursor = 0;
        const timed = lesson.segments.map(([text, vi, ms, alt], idx) => {
          const startMs = cursor;
          cursor += ms + GAP_MS;
          return {
            idx,
            text,
            vi,
            alt: alt ?? [],
            startMs,
            endMs: startMs + ms,
          };
        });

        const [{ id: lessonId }] = await tx
          .insert(schema.lessons)
          .values({
            topicId,
            targetLang: "en",
            slug: lesson.slug,
            title: lesson.title,
            levelSystem: "cefr",
            level: lesson.level,
            levelRank: lesson.levelRank,
            accent: lesson.accent,
            mediaType: "audio",
            durationMs: cursor,
            status: "published",
          })
          .onConflictDoUpdate({
            target: [schema.lessons.targetLang, schema.lessons.slug],
            set: {
              topicId,
              title: lesson.title,
              level: lesson.level,
              levelRank: lesson.levelRank,
              accent: lesson.accent,
              durationMs: cursor,
              status: "published",
            },
          })
          .returning({ id: schema.lessons.id });
        lessonIdsBySlug.set(lesson.slug, lessonId);

        const segmentRows = await tx
          .insert(schema.segments)
          .values(
            timed.map((s) => ({
              lessonId,
              idx: s.idx,
              startMs: s.startMs,
              endMs: s.endMs,
              text: s.text,
              altTexts: s.alt,
            })),
          )
          .onConflictDoUpdate({
            target: [schema.segments.lessonId, schema.segments.idx],
            set: {
              startMs: sql`excluded.start_ms`,
              endMs: sql`excluded.end_ms`,
              text: sql`excluded.text`,
              altTexts: sql`excluded.alt_texts`,
            },
          })
          .returning({ id: schema.segments.id, idx: schema.segments.idx });

        await tx
          .insert(schema.segmentTranslations)
          .values(
            segmentRows.map((row) => ({
              segmentId: row.id,
              locale: "vi",
              text: timed[row.idx].vi,
              source: "human" as const,
            })),
          )
          .onConflictDoUpdate({
            target: [
              schema.segmentTranslations.segmentId,
              schema.segmentTranslations.locale,
            ],
            set: { text: sql`excluded.text` },
          });
      }
    }

    // Lộ trình A1 mẫu: 1 chặng gồm 2 bài A1
    const [{ id: pathId }] = await tx
      .insert(schema.paths)
      .values({
        targetLang: "en",
        levelSystem: "cefr",
        level: "A1",
        slug: "a1-foundations",
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: [schema.paths.targetLang, schema.paths.slug],
        set: { isPublished: true },
      })
      .returning({ id: schema.paths.id });

    const [{ id: unitId }] = await tx
      .insert(schema.pathUnits)
      .values({ pathId, idx: 0 })
      .onConflictDoUpdate({
        target: [schema.pathUnits.pathId, schema.pathUnits.idx],
        set: { unlockRatio: sql`excluded.unlock_ratio` },
      })
      .returning({ id: schema.pathUnits.id });

    await tx
      .insert(schema.pathUnitLessons)
      .values(
        ["morning-routine", "first-snowfall"].map((slug, idx) => ({
          unitId,
          lessonId: lessonIdsBySlug.get(slug)!,
          idx,
        })),
      )
      .onConflictDoUpdate({
        target: [
          schema.pathUnitLessons.unitId,
          schema.pathUnitLessons.lessonId,
        ],
        set: { idx: sql`excluded.idx` },
      });
  });
}
