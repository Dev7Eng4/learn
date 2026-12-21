/**
 * Schema theo docs/02-phuong-an-xay-dung.md mục 3.3 và 3.9.
 *
 * Ba chiều ngôn ngữ luôn tách riêng:
 * - ui_locale: ngôn ngữ giao diện (users.ui_locale)
 * - target_lang: ngôn ngữ đang học (lessons.target_lang, user_languages)
 * - native_lang: ngôn ngữ bản dịch (users.native_lang, *_translations.locale)
 *
 * Audio không cắt nhỏ: 1 file/bài, mỗi câu chỉ là cặp start_ms / end_ms.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ─── Enum ────────────────────────────────────────────────────────────────────

export const textDirection = pgEnum("text_direction", ["ltr", "rtl"]);
export const languageStatus = pgEnum("language_status", [
  "active",
  "beta",
  "hidden",
]);
export const mediaType = pgEnum("media_type", ["audio", "youtube"]);
export const lessonStatus = pgEnum("lesson_status", [
  "draft",
  "processing",
  "published",
  "archived",
]);
export const translationSource = pgEnum("translation_source", ["ai", "human"]);
export const userPlan = pgEnum("user_plan", ["free", "pro"]);
export const themePreference = pgEnum("theme_preference", [
  "light",
  "dark",
  "system",
]);
export const fontSize = pgEnum("font_size", ["s", "m", "l", "xl"]);
export const homeTab = pgEnum("home_tab", ["path", "library"]);
export const mistakeCategory = pgEnum("mistake_category", [
  "final_sound", // âm cuối -s, -ed
  "number", // số đếm
  "linking", // nối âm
  "function_word", // từ chức năng: can/can't, a/the, in/on
  "homophone", // đồng âm: their/there
  "spelling",
  "other",
]);

// ─── Ngôn ngữ và thang cấp độ ────────────────────────────────────────────────

export const languages = pgTable("languages", {
  /** BCP 47: en, ja, zh-Hans, ko, fr, es, de, vi… */
  code: text("code").primaryKey(),
  nameNative: text("name_native").notNull(),
  /** ISO 15924: Latn, Jpan, Hans, Kore, Arab… */
  script: text("script").notNull(),
  direction: textDirection("direction").notNull().default("ltr"),
  /** Bộ chấm điểm (LanguagePack): en, latin, cjk-ja, cjk-zh, ko… */
  gradingPack: text("grading_pack"),
  isLearnable: boolean("is_learnable").notNull().default(false),
  isUi: boolean("is_ui").notNull().default(false),
  status: languageStatus("status").notNull().default("hidden"),
}).enableRLS();

export const levelSystems = pgTable("level_systems", {
  /** cefr | jlpt | hsk | topik */
  id: text("id").primaryKey(),
  /** ["A1", …, "C2"] hoặc ["N5", …, "N1"]: thứ tự trong mảng là thứ hạng */
  labels: jsonb("labels").$type<string[]>().notNull(),
}).enableRLS();

// ─── Người dùng ──────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  /** Trùng với id của Supabase Auth (auth.users.id) */
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  uiLocale: text("ui_locale")
    .notNull()
    .default("vi")
    .references(() => languages.code),
  nativeLang: text("native_lang")
    .notNull()
    .default("vi")
    .references(() => languages.code),
  dailyGoalMin: smallint("daily_goal_min").notNull().default(10),
  plan: userPlan("plan").notNull().default("free"),
  createdAt: createdAt(),
}).enableRLS();

/** Một người có thể học nhiều ngôn ngữ */
export const userLanguages = pgTable(
  "user_languages",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetLang: text("target_lang")
      .notNull()
      .references(() => languages.code),
    level: text("level"),
    placementDone: boolean("placement_done").notNull().default(false),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetLang] })],
).enableRLS();

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  replayKey: text("replay_key").notNull().default("Control"),
  playKey: text("play_key").notNull().default("`"),
  autoReplay: boolean("auto_replay").notNull().default(false),
  replayGapMs: integer("replay_gap_ms").notNull().default(1000),
  defaultSpeed: real("default_speed").notNull().default(1),
  fontSize: fontSize("font_size").notNull().default("m"),
  showTranslation: boolean("show_translation").notNull().default(true),
  theme: themePreference("theme").notNull().default("system"),
  focusMode: boolean("focus_mode").notNull().default(false),
  homeTab: homeTab("home_tab").notNull().default("path"),
}).enableRLS();

// ─── Nội dung ────────────────────────────────────────────────────────────────

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    targetLang: text("target_lang")
      .notNull()
      .references(() => languages.code),
    slug: text("slug").notNull(),
    coverUrl: text("cover_url"),
    levelSystem: text("level_system")
      .notNull()
      .references(() => levelSystems.id),
    /** Thứ hạng 1–6 (quy đổi chung giữa các thang) */
    levelMin: smallint("level_min").notNull(),
    levelMax: smallint("level_max").notNull(),
    sort: integer("sort").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("topics_target_lang_slug_key").on(t.targetLang, t.slug),
    check("topics_level_range", sql`${t.levelMin} <= ${t.levelMax}`),
  ],
).enableRLS();

/** Chữ hiển thị của chủ đề, theo ngôn ngữ giao diện */
export const topicTranslations = pgTable(
  "topic_translations",
  {
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    locale: text("locale")
      .notNull()
      .references(() => languages.code),
    title: text("title").notNull(),
    description: text("description"),
  },
  (t) => [primaryKey({ columns: [t.topicId, t.locale] })],
).enableRLS();

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    targetLang: text("target_lang")
      .notNull()
      .references(() => languages.code),
    slug: text("slug").notNull(),
    /** Tiêu đề bằng ngôn ngữ đang học */
    title: text("title").notNull(),
    levelSystem: text("level_system")
      .notNull()
      .references(() => levelSystems.id),
    /** Nhãn theo thang: A1, N5, HSK3… */
    level: text("level").notNull(),
    /** Thứ hạng 1–6 để lọc và gợi ý chung giữa các ngôn ngữ */
    levelRank: smallint("level_rank").notNull(),
    /** en-US | en-GB | ja-JP… */
    accent: text("accent"),
    mediaType: mediaType("media_type").notNull().default("audio"),
    mediaUrl: text("media_url"),
    youtubeId: text("youtube_id"),
    durationMs: integer("duration_ms"),
    isPremium: boolean("is_premium").notNull().default(false),
    /** Khác NULL: bài người dùng tự tạo (riêng tư) */
    ownerId: uuid("owner_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    status: lessonStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("lessons_target_lang_slug_key").on(t.targetLang, t.slug),
    index("lessons_target_lang_level_rank_idx").on(t.targetLang, t.levelRank),
    index("lessons_topic_id_idx").on(t.topicId),
    check("lessons_level_rank_range", sql`${t.levelRank} between 1 and 6`),
  ],
).enableRLS();

/** Một câu trong bài: chỉ là một khoảng thời gian trên file audio của bài */
export const segments = pgTable(
  "segments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
    startMs: integer("start_ms").notNull(),
    endMs: integer("end_ms").notNull(),
    text: text("text").notNull(),
    /** Cách đọc: furigana, pinyin… */
    reading: text("reading"),
    /** Các cách viết khác được chấp nhận cho riêng câu này */
    altTexts: jsonb("alt_texts").$type<string[]>().notNull().default([]),
  },
  (t) => [
    uniqueIndex("segments_lesson_id_idx_key").on(t.lessonId, t.idx),
    check("segments_time_range", sql`${t.endMs} > ${t.startMs}`),
  ],
).enableRLS();

/** Bản dịch câu theo ngôn ngữ bản dịch của người học */
export const segmentTranslations = pgTable(
  "segment_translations",
  {
    segmentId: uuid("segment_id")
      .notNull()
      .references(() => segments.id, { onDelete: "cascade" }),
    locale: text("locale")
      .notNull()
      .references(() => languages.code),
    text: text("text").notNull(),
    source: translationSource("source").notNull().default("human"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (t) => [primaryKey({ columns: [t.segmentId, t.locale] })],
).enableRLS();

// ─── Lộ trình (tab Lộ trình) ─────────────────────────────────────────────────

export const paths = pgTable(
  "paths",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    targetLang: text("target_lang")
      .notNull()
      .references(() => languages.code),
    levelSystem: text("level_system")
      .notNull()
      .references(() => levelSystems.id),
    level: text("level").notNull(),
    slug: text("slug").notNull(),
    isPublished: boolean("is_published").notNull().default(false),
  },
  (t) => [uniqueIndex("paths_target_lang_slug_key").on(t.targetLang, t.slug)],
).enableRLS();

/** Một "chặng" (tổ ong) trong lộ trình */
export const pathUnits = pgTable(
  "path_units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pathId: uuid("path_id")
      .notNull()
      .references(() => paths.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
    /** Tỉ lệ bài phải xong để mở chặng sau */
    unlockRatio: real("unlock_ratio").notNull().default(0.8),
  },
  (t) => [uniqueIndex("path_units_path_id_idx_key").on(t.pathId, t.idx)],
).enableRLS();

export const pathUnitLessons = pgTable(
  "path_unit_lessons",
  {
    unitId: uuid("unit_id")
      .notNull()
      .references(() => pathUnits.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
  },
  (t) => [primaryKey({ columns: [t.unitId, t.lessonId] })],
).enableRLS();

// ─── Tiến độ học ─────────────────────────────────────────────────────────────

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    currentIdx: integer("current_idx").notNull().default(0),
    completedCount: integer("completed_count").notNull().default(0),
    /** 0–1 */
    accuracy: real("accuracy"),
    timeSpentS: integer("time_spent_s").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
).enableRLS();

/** Kết quả chấm từng từ của một lần nộp */
export type WordResult = {
  word: string;
  status: "correct" | "near" | "wrong" | "hidden";
};

export const attempts = pgTable(
  "attempts",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    segmentId: uuid("segment_id")
      .notNull()
      .references(() => segments.id, { onDelete: "cascade" }),
    typedText: text("typed_text").notNull(),
    result: jsonb("result").$type<WordResult[]>().notNull(),
    isCorrect: boolean("is_correct").notNull(),
    hintsUsed: smallint("hints_used").notNull().default(0),
    replays: smallint("replays").notNull().default(0),
    revealed: boolean("revealed").notNull().default(false),
    durationMs: integer("duration_ms"),
    createdAt: createdAt(),
  },
  (t) => [index("attempts_user_id_created_at_idx").on(t.userId, t.createdAt)],
).enableRLS();

/** Sổ lỗi cá nhân: cặp (từ đúng, từ gõ sai) */
export const mistakes = pgTable(
  "mistakes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expectedWord: text("expected_word").notNull(),
    typedWord: text("typed_word").notNull(),
    category: mistakeCategory("category").notNull().default("other"),
    segmentId: uuid("segment_id").references(() => segments.id, {
      onDelete: "set null",
    }),
    count: integer("count").notNull().default(1),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("mistakes_user_pair_key").on(
      t.userId,
      t.expectedWord,
      t.typedWord,
    ),
  ],
).enableRLS();

/** Hàng đợi ôn tập (FSRS) */
export const reviewCards = pgTable(
  "review_cards",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    segmentId: uuid("segment_id")
      .notNull()
      .references(() => segments.id, { onDelete: "cascade" }),
    fsrsState: jsonb("fsrs_state").$type<Record<string, unknown>>().notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.segmentId] }),
    index("review_cards_user_id_due_at_idx").on(t.userId, t.dueAt),
  ],
).enableRLS();

/** Streak, heatmap, bảng xếp hạng. Streak tính chung mọi ngôn ngữ. */
export const dailyActivity = pgTable(
  "daily_activity",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    minutes: integer("minutes").notNull().default(0),
    xp: integer("xp").notNull().default(0),
    segmentsDone: integer("segments_done").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.date] }),
    index("daily_activity_date_xp_idx").on(t.date, t.xp.desc()),
  ],
).enableRLS();
