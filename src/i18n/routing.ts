import { defineRouting } from "next-intl/routing";

/**
 * Ngôn ngữ giao diện (ui_locale). Khác với ngôn ngữ đang học (target_lang)
 * và ngôn ngữ bản dịch (native_lang): xem docs/02-phuong-an-xay-dung.md mục 3.9.
 */
export const routing = defineRouting({
  locales: ["vi", "en"],
  defaultLocale: "vi",
  localePrefix: "always",
});

export type UiLocale = (typeof routing.locales)[number];
