# Quy ước code Beelingual

Nguồn gốc: `docs/02-phuong-an-xay-dung.md` (mục 2.1, 2.7, 2.8, 3.1, 3.3, 3.9) và cấu hình trong repo. Khi tài liệu và file này lệch nhau, tài liệu trong `docs/` thắng; báo lại để sửa file này.

## Mục lục

1. Cấu trúc thư mục
2. Next.js 16 trong repo này
3. Đa ngôn ngữ
4. Giao diện
5. Accessibility
6. Cơ sở dữ liệu
7. Kiểm thử
8. Định dạng, công cụ, phiên bản

## 1. Cấu trúc thư mục

```
messages/{vi,en}.json   Chuỗi giao diện ICU; vi.json là bản gốc
scripts/guard.mjs       Kiểm tra quy ước và bảo mật (chạy trong pnpm check và CI)
src/app/[locale]/       Route theo ui_locale; layout gốc ở đây
src/components/         Component dùng chung; components/ui là shadcn (không tự sửa nếu không cần)
src/features/<tên>/     Code theo tính năng: component, hook, logic, test của tính năng đó
src/i18n/               routing, request, navigation của next-intl
src/lib/                Tiện ích không gắn tính năng (env, languages, utils)
src/db/                 schema, migrations (sinh tự động), seed, getDb
tests/                  Test không thuộc riêng file nào trong src
```

- Code của một tính năng ở chung một thư mục `src/features/<tên>/`; chỉ đưa ra `components/` hay `lib/` khi có từ hai tính năng trở lên dùng.
- Import tuyệt đối qua `@/…` (trỏ vào `src/`).

## 2. Next.js 16 trong repo này

- Đọc `node_modules/next/dist/docs/` trước khi dùng API chưa chắc chắn. Không đoán theo Next 13–15.
- `proxy.ts` (trước đây là middleware) chỉ chạy `createMiddleware(routing)` của next-intl.
- `cacheComponents` và `partialPrefetching` bật. Trang nằm dưới `[locale]` phải có `generateStaticParams` cho root param; dữ liệu động đặt trong `<Suspense>`.
- Kiểu props: dùng helper toàn cục `PageProps<"/[locale]/…">`, `LayoutProps<…>`; chạy `next typegen` (đã nằm trong `pnpm typecheck`).
- Locale lấy bằng `locale()` từ `next/root-params`, kiểm bằng `hasLocale(routing.locales, …)`; không dùng `setRequestLocale` (đã lỗi thời).
- Server Component là mặc định; chỉ thêm `"use client"` cho phần cần state, effect hay sự kiện, và để phần đó càng nhỏ càng tốt.

## 3. Đa ngôn ngữ

- **Ba chiều** (`docs/02` mục 3.9): `ui_locale`, `target_lang`, `native_lang`. Đặt tên biến, prop, cột theo đúng chiều; không dùng chung một biến `lang` cho hai chiều.
- **Chuỗi giao diện**:
  - Thêm key vào `vi.json` trước, rồi vào `en.json` cùng lúc. Test `src/i18n/messages.test.ts` bắt lệch key, chuỗi rỗng và lệch biến ICU.
  - Gom key theo namespace của màn hình hay tính năng (`Home.*`, `Learn.*`, `Dictation.*`…).
  - Số nhiều, giới tính, biến dùng cú pháp ICU (`{count, plural, one {# câu} other {# câu}}`), không ghép chuỗi bằng `+`.
  - Chữ có định dạng (in đậm, link) dùng `t.rich()`; không dùng `dangerouslySetInnerHTML`.
  - Ngày, số, tên ngôn ngữ định dạng bằng `useFormatter` hoặc `Intl.*` theo `ui_locale` (xem `languageName` trong `src/lib/languages.ts`).
- **Ngoại lệ được viết thẳng**: ký hiệu `· / → ← %` (đã khai trong ESLint) và nội dung bài học, vì đó là dữ liệu từ DB, không phải chữ giao diện.
- **URL**: `/{ui_locale}/learn/{target_lang}/{topic}/{lesson}`. Ngôn ngữ học được kiểm bằng `isLearnable()`; không hợp lệ thì `notFound()`.
- **Nhập liệu với IME**: ô gõ chép chính tả không chấm và không nhận Enter khi đang soạn chữ (`compositionstart` → `compositionend`).

## 4. Giao diện

- **Token màu** trong `src/app/globals.css` (`:root` và `.dark`):
  - Chung: `background`, `foreground`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `ring`.
  - Trạng thái chấm câu: `success`, `near`, `wrong`, và bản nền nhạt `*-soft`.
  - Màu mới phải thêm cho cả hai chế độ, đăng ký trong `@theme inline`, và kiểm tương phản ≥ 4.5:1 với nền nó nằm trên.
- **Chữ trên nền vàng mật ong** luôn là màu mực đậm (`text-primary-foreground`).
- **CSS logic**: `ms-* me-* ps-* pe-* start-* end-* text-start text-end border-s border-e rounded-s rounded-e`. Icon có hướng (mũi tên) thêm `rtl:rotate-180`.
- **Font**:
  - Be Vietnam Pro cho chữ Latinh và tiếng Việt.
  - JetBrains Mono cho ô gõ (tuỳ chọn).
  - Noto theo hệ chữ (JP, SC, KR, Arabic) chỉ tải khi trang có chữ đó.
- **shadcn/ui**: thêm bằng `pnpm dlx shadcn@latest add <tên>`. Tuỳ biến bằng cách bọc component hoặc truyền `className`, tránh sửa trong `components/ui`. Nếu buộc phải sửa, ghi chú lý do ở đầu file.
- **Chuyển động**: tôn trọng `prefers-reduced-motion` (đã có quy tắc chung trong `globals.css`). Hiệu ứng ăn mừng phải tắt được.
- **Theme**: `next-themes` với `attribute="class"`. Biểu tượng hay màu phụ thuộc theme đổi bằng class `dark:`; đừng đọc `theme` lúc render server vì sẽ lệch khi hydrate.

## 5. Accessibility (WCAG 2.2 AA, `docs/02` mục 2.7)

- **Trạng thái chấm câu**: đúng, gần đúng, sai luôn kèm icon (✓ ~ ✗) và chữ, không chỉ màu. Kết quả chấm đặt trong vùng `aria-live="polite"`.
- **Nút và focus**:
  - Nút chỉ có icon phải có `aria-label` (lấy từ messages) hoặc chữ `sr-only`.
  - Focus luôn thấy rõ: dùng `focus-visible:ring-*`, không xoá outline.
  - Thứ tự Tab hợp lý; bấm Kiểm tra xong thì focus quay về ô nhập.
- **Ô gõ chép chính tả**: `autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}`. Cỡ chữ đọc từ cài đặt người dùng (S/M/L/XL).
- **Vùng chạm** trên mobile ≥ 44×44px.
- **Phím tắt**: hiện gợi ý phím cạnh nút, tránh các phím mà IME dùng.

## 6. Cơ sở dữ liệu

- **Schema** ở `src/db/schema.ts`; mọi bảng có `.enableRLS()`, tên cột snake_case viết rõ (`text("target_lang")`).
- **Ràng buộc** viết thành `check()` và `uniqueIndex()` trong schema để DB tự giữ đúng dữ liệu (ví dụ `segments_time_range`, `lessons_level_rank_range`).
- **Chữ hiển thị** (tên chủ đề, bản dịch câu) nằm trong bảng `*_translations` có cột `locale`. Bảng chính chỉ giữ dữ liệu không phụ thuộc ngôn ngữ giao diện.
- **Quy trình đổi schema**:
  1. Sửa `schema.ts`.
  2. Chạy `pnpm db:generate --name <mô_tả>`.
  3. Đọc file SQL sinh ra, đặc biệt các lệnh DROP, RENAME, đổi kiểu cột.
  4. Thêm hoặc sửa test trên PGlite.
  5. Chạy `pnpm test`.
  6. Chỉ chạy `pnpm db:migrate` lên DB thật khi người dùng đồng ý.
- **Migration** đã commit thì không sửa, không xoá. Đổi tên cột hay bảng cần migration nhiều bước nếu đã có dữ liệu thật.
- **Seed** (`src/db/seed-data.ts`) phải idempotent: upsert theo khoá tự nhiên (slug, code) trong một transaction. Chạy lại không được nhân đôi dữ liệu; test đã kiểm điều này.
- **Truy cập DB** chỉ qua `getDb()` trong `src/db/index.ts` (đã có `server-only`). Query dùng query builder hoặc template `sql\`…${giá trị}\``, không ghép chuỗi.
- **Chuỗi kết nối**:
  - Dev, migrate, seed dùng Supabase Session pooler cổng 5432.
  - App chạy trên Vercel dùng Transaction pooler cổng 6543 (`prepare: false` đã bật).
  - Không dùng host `db.<ref>.supabase.co` vì host đó chỉ có IPv6.

## 7. Kiểm thử

- **Vitest**: file `*.test.ts` đặt cạnh code trong `src/`, hoặc trong `tests/` nếu không thuộc riêng file nào.
  - Logic chấm điểm và LanguagePack cần test nhiều ca biên: viết tắt, số ↔ chữ, dấu câu, khoảng trắng thừa, Unicode NFC/NFKC.
  - Test DB dùng PGlite, không cần Docker. Mỗi test tự dọn hoặc dùng DB riêng.
- **Playwright** (khi có) cho các luồng E2E trong kế hoạch: đổi theme, đổi ngôn ngữ, chép chính tả trọn một bài.
- **Sửa lỗi**: viết test tái hiện lỗi trước, rồi mới sửa.

## 8. Định dạng, công cụ, phiên bản

- **Prettier** có plugin Tailwind tự sắp xếp class; chạy `pnpm format`.
- **ESLint** gồm Next core-web-vitals, TypeScript, `react/jsx-no-literals` và chặn import điều hướng của Next.
- **TypeScript strict**: không dùng `any` và `@ts-ignore`. Cần thì dùng `unknown` rồi thu hẹp, hoặc `@ts-expect-error` kèm lý do.
- **Runtime**: Node `>=24.24.0 <25` (pnpm `engineStrict` chặn bản khác); pnpm 11.8.0 qua `packageManager`. Worker Python dùng 3.13 (WhisperX chưa hỗ trợ 3.14).
- **Lệnh hay dùng**:

  | Việc                    | Lệnh                        |
  | ----------------------- | --------------------------- |
  | Chạy dev                | `pnpm dev`                  |
  | Kiểm tra trước khi xong | `pnpm check`                |
  | Build                   | `pnpm build`                |
  | Sinh migration          | `pnpm db:generate --name x` |
  | Chạy migration          | `pnpm db:migrate`           |
  | Nạp dữ liệu mẫu         | `pnpm db:seed`              |
