/**
 * Ngôn ngữ học được (target_lang). MVP chỉ có tiếng Anh; danh sách đầy đủ nằm
 * trong bảng `languages` của DB, đây chỉ là bản tĩnh để dựng route.
 */
export const LEARNABLE_LANGUAGES = ["en"] as const;

export type TargetLang = (typeof LEARNABLE_LANGUAGES)[number];

export function isLearnable(code: string): code is TargetLang {
  return (LEARNABLE_LANGUAGES as readonly string[]).includes(code);
}

/** Tên ngôn ngữ hiển thị theo ngôn ngữ giao diện, không viết cứng trong code. */
export function languageName(code: string, uiLocale: string): string {
  return (
    new Intl.DisplayNames([uiLocale], { type: "language" }).of(code) ?? code
  );
}
