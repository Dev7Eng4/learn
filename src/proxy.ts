import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Chuyển "/" sang "/vi" hoặc "/en" theo cookie NEXT_LOCALE rồi tới Accept-Language.
export default createMiddleware(routing);

export const config = {
  // Bỏ qua API, file nội bộ của Next.js và mọi đường dẫn có đuôi file (favicon.ico, ảnh…)
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
