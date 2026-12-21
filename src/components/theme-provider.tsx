"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Sáng / Tối / Theo hệ thống, mặc định theo hệ thống.
 * next-themes chèn script chạy trước khi trang hiện ra nên không bị nháy nền trắng.
 * Khách lưu lựa chọn trong localStorage; khi có tài khoản sẽ đồng bộ với user_settings.theme.
 */
export function ThemeProvider(
  props: ComponentProps<typeof NextThemesProvider>,
) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      // Script chống nháy chỉ cần chạy trong HTML từ server. Khi client tự render
      // (vd. đổi locale), React 19 báo lỗi nếu gặp <script> kiểu JS, nên phía client
      // đổi sang kiểu dữ liệu: script vẫn không chạy, nhưng không còn lỗi console.
      scriptProps={{
        type: typeof window === "undefined" ? "text/javascript" : "text/plain",
        suppressHydrationWarning: true,
      }}
      {...props}
    />
  );
}
