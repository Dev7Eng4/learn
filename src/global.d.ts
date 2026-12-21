import type { UiLocale } from "@/i18n/routing";
import type messages from "../messages/vi.json";

// Gõ sai key thông điệp sẽ lỗi ở bước typecheck. vi là ngôn ngữ mặc định.
declare module "next-intl" {
  interface AppConfig {
    Locale: UiLocale;
    Messages: typeof messages;
  }
}
