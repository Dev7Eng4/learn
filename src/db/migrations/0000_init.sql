CREATE TYPE "public"."font_size" AS ENUM('s', 'm', 'l', 'xl');--> statement-breakpoint
CREATE TYPE "public"."home_tab" AS ENUM('path', 'library');--> statement-breakpoint
CREATE TYPE "public"."language_status" AS ENUM('active', 'beta', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('draft', 'processing', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."media_type" AS ENUM('audio', 'youtube');--> statement-breakpoint
CREATE TYPE "public"."mistake_category" AS ENUM('final_sound', 'number', 'linking', 'function_word', 'homophone', 'spelling', 'other');--> statement-breakpoint
CREATE TYPE "public"."text_direction" AS ENUM('ltr', 'rtl');--> statement-breakpoint
CREATE TYPE "public"."theme_preference" AS ENUM('light', 'dark', 'system');--> statement-breakpoint
CREATE TYPE "public"."translation_source" AS ENUM('ai', 'human');--> statement-breakpoint
CREATE TYPE "public"."user_plan" AS ENUM('free', 'pro');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"segment_id" uuid NOT NULL,
	"typed_text" text NOT NULL,
	"result" jsonb NOT NULL,
	"is_correct" boolean NOT NULL,
	"hints_used" smallint DEFAULT 0 NOT NULL,
	"replays" smallint DEFAULT 0 NOT NULL,
	"revealed" boolean DEFAULT false NOT NULL,
	"duration_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_activity" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"minutes" integer DEFAULT 0 NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"segments_done" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_activity_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
CREATE TABLE "languages" (
	"code" text PRIMARY KEY NOT NULL,
	"name_native" text NOT NULL,
	"script" text NOT NULL,
	"direction" text_direction DEFAULT 'ltr' NOT NULL,
	"grading_pack" text,
	"is_learnable" boolean DEFAULT false NOT NULL,
	"is_ui" boolean DEFAULT false NOT NULL,
	"status" "language_status" DEFAULT 'hidden' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson_progress" (
	"user_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"current_idx" integer DEFAULT 0 NOT NULL,
	"completed_count" integer DEFAULT 0 NOT NULL,
	"accuracy" real,
	"time_spent_s" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_progress_user_id_lesson_id_pk" PRIMARY KEY("user_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid,
	"target_lang" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"level_system" text NOT NULL,
	"level" text NOT NULL,
	"level_rank" smallint NOT NULL,
	"accent" text,
	"media_type" "media_type" DEFAULT 'audio' NOT NULL,
	"media_url" text,
	"youtube_id" text,
	"duration_ms" integer,
	"is_premium" boolean DEFAULT false NOT NULL,
	"owner_id" uuid,
	"status" "lesson_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lessons_level_rank_range" CHECK ("lessons"."level_rank" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "level_systems" (
	"id" text PRIMARY KEY NOT NULL,
	"labels" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"expected_word" text NOT NULL,
	"typed_word" text NOT NULL,
	"category" "mistake_category" DEFAULT 'other' NOT NULL,
	"segment_id" uuid,
	"count" integer DEFAULT 1 NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "path_unit_lessons" (
	"unit_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"idx" integer NOT NULL,
	CONSTRAINT "path_unit_lessons_unit_id_lesson_id_pk" PRIMARY KEY("unit_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "path_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"path_id" uuid NOT NULL,
	"idx" integer NOT NULL,
	"unlock_ratio" real DEFAULT 0.8 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paths" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_lang" text NOT NULL,
	"level_system" text NOT NULL,
	"level" text NOT NULL,
	"slug" text NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_cards" (
	"user_id" uuid NOT NULL,
	"segment_id" uuid NOT NULL,
	"fsrs_state" jsonb NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	CONSTRAINT "review_cards_user_id_segment_id_pk" PRIMARY KEY("user_id","segment_id")
);
--> statement-breakpoint
CREATE TABLE "segment_translations" (
	"segment_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"text" text NOT NULL,
	"source" "translation_source" DEFAULT 'human' NOT NULL,
	"reviewed_by" uuid,
	CONSTRAINT "segment_translations_segment_id_locale_pk" PRIMARY KEY("segment_id","locale")
);
--> statement-breakpoint
CREATE TABLE "segments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"idx" integer NOT NULL,
	"start_ms" integer NOT NULL,
	"end_ms" integer NOT NULL,
	"text" text NOT NULL,
	"reading" text,
	"alt_texts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "segments_time_range" CHECK ("segments"."end_ms" > "segments"."start_ms")
);
--> statement-breakpoint
CREATE TABLE "topic_translations" (
	"topic_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	CONSTRAINT "topic_translations_topic_id_locale_pk" PRIMARY KEY("topic_id","locale")
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_lang" text NOT NULL,
	"slug" text NOT NULL,
	"cover_url" text,
	"level_system" text NOT NULL,
	"level_min" smallint NOT NULL,
	"level_max" smallint NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topics_level_range" CHECK ("topics"."level_min" <= "topics"."level_max")
);
--> statement-breakpoint
CREATE TABLE "user_languages" (
	"user_id" uuid NOT NULL,
	"target_lang" text NOT NULL,
	"level" text,
	"placement_done" boolean DEFAULT false NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_languages_user_id_target_lang_pk" PRIMARY KEY("user_id","target_lang")
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"replay_key" text DEFAULT 'Control' NOT NULL,
	"play_key" text DEFAULT '`' NOT NULL,
	"auto_replay" boolean DEFAULT false NOT NULL,
	"replay_gap_ms" integer DEFAULT 1000 NOT NULL,
	"default_speed" real DEFAULT 1 NOT NULL,
	"font_size" "font_size" DEFAULT 'm' NOT NULL,
	"show_translation" boolean DEFAULT true NOT NULL,
	"theme" "theme_preference" DEFAULT 'system' NOT NULL,
	"focus_mode" boolean DEFAULT false NOT NULL,
	"home_tab" "home_tab" DEFAULT 'path' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"display_name" text,
	"avatar_url" text,
	"ui_locale" text DEFAULT 'vi' NOT NULL,
	"native_lang" text DEFAULT 'vi' NOT NULL,
	"daily_goal_min" smallint DEFAULT 10 NOT NULL,
	"plan" "user_plan" DEFAULT 'free' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_segment_id_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_activity" ADD CONSTRAINT "daily_activity_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_target_lang_languages_code_fk" FOREIGN KEY ("target_lang") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_level_system_level_systems_id_fk" FOREIGN KEY ("level_system") REFERENCES "public"."level_systems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_segment_id_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."segments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_unit_lessons" ADD CONSTRAINT "path_unit_lessons_unit_id_path_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."path_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_unit_lessons" ADD CONSTRAINT "path_unit_lessons_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_units" ADD CONSTRAINT "path_units_path_id_paths_id_fk" FOREIGN KEY ("path_id") REFERENCES "public"."paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paths" ADD CONSTRAINT "paths_target_lang_languages_code_fk" FOREIGN KEY ("target_lang") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paths" ADD CONSTRAINT "paths_level_system_level_systems_id_fk" FOREIGN KEY ("level_system") REFERENCES "public"."level_systems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_segment_id_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segment_translations" ADD CONSTRAINT "segment_translations_segment_id_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segment_translations" ADD CONSTRAINT "segment_translations_locale_languages_code_fk" FOREIGN KEY ("locale") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segment_translations" ADD CONSTRAINT "segment_translations_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segments" ADD CONSTRAINT "segments_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_translations" ADD CONSTRAINT "topic_translations_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_translations" ADD CONSTRAINT "topic_translations_locale_languages_code_fk" FOREIGN KEY ("locale") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_target_lang_languages_code_fk" FOREIGN KEY ("target_lang") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_level_system_level_systems_id_fk" FOREIGN KEY ("level_system") REFERENCES "public"."level_systems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_languages" ADD CONSTRAINT "user_languages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_languages" ADD CONSTRAINT "user_languages_target_lang_languages_code_fk" FOREIGN KEY ("target_lang") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_ui_locale_languages_code_fk" FOREIGN KEY ("ui_locale") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_native_lang_languages_code_fk" FOREIGN KEY ("native_lang") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_user_id_created_at_idx" ON "attempts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "daily_activity_date_xp_idx" ON "daily_activity" USING btree ("date","xp" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "lessons_target_lang_slug_key" ON "lessons" USING btree ("target_lang","slug");--> statement-breakpoint
CREATE INDEX "lessons_target_lang_level_rank_idx" ON "lessons" USING btree ("target_lang","level_rank");--> statement-breakpoint
CREATE INDEX "lessons_topic_id_idx" ON "lessons" USING btree ("topic_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mistakes_user_pair_key" ON "mistakes" USING btree ("user_id","expected_word","typed_word");--> statement-breakpoint
CREATE UNIQUE INDEX "path_units_path_id_idx_key" ON "path_units" USING btree ("path_id","idx");--> statement-breakpoint
CREATE UNIQUE INDEX "paths_target_lang_slug_key" ON "paths" USING btree ("target_lang","slug");--> statement-breakpoint
CREATE INDEX "review_cards_user_id_due_at_idx" ON "review_cards" USING btree ("user_id","due_at");--> statement-breakpoint
CREATE UNIQUE INDEX "segments_lesson_id_idx_key" ON "segments" USING btree ("lesson_id","idx");--> statement-breakpoint
CREATE UNIQUE INDEX "topics_target_lang_slug_key" ON "topics" USING btree ("target_lang","slug");