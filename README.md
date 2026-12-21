# Beelingual

Web app luyện nghe chép chính tả: nghe từng câu, gõ lại, chấm theo từng từ.
Tên dự án là tên tạm. Tài liệu sản phẩm nằm trong [docs/](docs/).

## Công nghệ

| Phần          | Dùng                                                            |
| ------------- | --------------------------------------------------------------- |
| Web + API     | Next.js 16 (App Router, Cache Components), TypeScript, React 19 |
| Giao diện     | Tailwind CSS 4, shadcn/ui (Radix), next-themes, lucide-react    |
| Đa ngôn ngữ   | next-intl (ICU), route `/{ui_locale}/…`                         |
| Cơ sở dữ liệu | PostgreSQL (Supabase), Drizzle ORM                              |
| Kiểm thử      | Vitest, PGlite (Postgres chạy trong tiến trình test)            |
| CI            | GitHub Actions                                                  |

## Chạy ở máy local

Cần Node.js **24.24.0 trở lên trong nhánh 24** và pnpm (`corepack enable` sẽ tự lấy đúng phiên bản pnpm ghi trong `package.json`). Xem mục [Phiên bản runtime](#phiên-bản-runtime).

```bash
pnpm install
pnpm dev
```

Mở http://localhost:3000, trang sẽ tự chuyển sang `/vi` hoặc `/en` theo ngôn ngữ trình duyệt.
Giao diện chạy được ngay mà **không cần** cơ sở dữ liệu.

### Kết nối cơ sở dữ liệu

1. Tạo project trên [Supabase](https://supabase.com) (hoặc dùng bất kỳ Postgres nào).
2. Chép `.env.example` thành `.env` và `.env.local`, điền `DATABASE_URL`. Với Supabase, lấy chuỗi **Session pooler** (`aws-0-<region>.pooler.supabase.com`, user `postgres.<ref>`), không dùng host trực tiếp `db.<ref>.supabase.co` vì host đó chỉ có IPv6.
3. Tạo bảng và nạp dữ liệu mẫu:

```bash
pnpm db:migrate   # áp các migration trong src/db/migrations
pnpm db:seed      # ngôn ngữ en, vi; 2 chủ đề, 3 bài mẫu; 1 lộ trình A1
```

Cả hai lệnh chạy lại nhiều lần vẫn an toàn.

Khi sửa `src/db/schema.ts`: chạy `pnpm db:generate` để tạo file migration mới, đọc lại file SQL rồi commit cùng thay đổi.

## Phiên bản runtime

Chốt ngày 21/12/2026, dựa trên lịch hỗ trợ và các đợt vá bảo mật đã công bố.

**Node.js: nhánh 24 LTS, tối thiểu 24.24.0** (`engines` trong `package.json`, pnpm bật `engineStrict` nên Node sai bản sẽ không cài và không chạy được lệnh).

- Node 24 được vá bảo mật tới 30/04/2028.
- 24.24.0 là bản vá bảo mật tháng 12/2026 (4 lỗi mức HIGH về HTTP/2 và TLS). Các bản 24 cũ hơn bị chặn.
- Node 26 tạm chưa dùng. Các bản 26 tới 26.15.0 dính lỗi critical trong `JSON.parse` (CVE-2026-143945, chạy được mã từ xa). Khi chuyển sang 26 phải dùng từ 26.15.1 trở lên.
- `.nvmrc` chỉ ghi `24` để CI luôn lấy bản vá mới nhất của nhánh 24. Mức tối thiểu do `engines` giữ.
- Khi Node công bố bản vá bảo mật mới cho nhánh 24 (theo dõi tại https://nodejs.org/en/blog/vulnerability), nâng mức tối thiểu trong `engines`.

Trên Windows dùng nvm-windows:

```powershell
nvm install 24.24.0
nvm use 24.24.0
```

**Python (worker xử lý audio, chưa có trong repo): 3.13**, chạy trong Docker image `python:3.13-slim`.

- WhisperX 3.8.6 yêu cầu Python < 3.14, nên chưa lên 3.14 hoặc 3.15 được. Nếu đổi sang faster-whisper thì có thể lên 3.14 hoặc 3.15.
- Nhánh 3.13 đã hết giai đoạn sửa lỗi thường, chỉ còn vá bảo mật tới 10/2029. Các bản vá ở giai đoạn này chỉ phát hành dạng mã nguồn, không có trình cài Windows. Image Docker chính thức được build từ mã nguồn nên vẫn nhận đủ bản vá.
- Không dùng Python 3.12 cài sẵn trên Windows (bản 3.12.10 thiếu các bản vá tarfile, Expat và chứng chỉ CA của 3.12.11 tới 3.12.16).

## Lệnh hay dùng

| Lệnh             | Việc                                                    |
| ---------------- | ------------------------------------------------------- |
| `pnpm dev`       | Chạy dev server                                         |
| `pnpm build`     | Build production                                        |
| `pnpm lint`      | ESLint (có luật chặn chữ giao diện viết cứng trong JSX) |
| `pnpm format`    | Prettier                                                |
| `pnpm typecheck` | Sinh type route rồi chạy `tsc`                          |
| `pnpm test`      | Vitest                                                  |
| `pnpm guard`     | Kiểm quy ước và bảo mật (xem mục Quy ước)               |
| `pnpm check`     | Guard + lint + format + typecheck + test, giống CI      |
| `pnpm db:studio` | Xem dữ liệu bằng Drizzle Studio                         |

## Cấu trúc thư mục

```
messages/            Chuỗi giao diện theo locale (vi.json là bản gốc)
scripts/guard.mjs    Kiểm quy ước và bảo mật, chạy trong pnpm check và CI
.claude/skills/      Skill cho AI: quy trình sửa code an toàn trong repo này
src/
  app/[locale]/      Route theo ngôn ngữ giao diện; layout gốc nằm ở đây
  components/        Component dùng chung; components/ui là shadcn/ui
  features/          Code theo tính năng (chép chính tả, chấm điểm, ôn tập…)
  i18n/              Cấu hình next-intl: routing, request, navigation
  lib/               Tiện ích không gắn với tính năng (env, languages…)
  db/                Schema Drizzle, migration, seed
  proxy.ts           Next.js Proxy (trước đây là middleware): chọn locale
```

## Quy ước

Bản đầy đủ, kèm lý do, nằm trong skill [`beelingual-guardrails`](.claude/skills/beelingual-guardrails/SKILL.md): [quy ước](.claude/skills/beelingual-guardrails/references/conventions.md) và [bảo mật](.claude/skills/beelingual-guardrails/references/security.md). `AGENTS.md` và `CLAUDE.md` trỏ AI tới skill này. Phần máy kiểm được nằm trong `pnpm guard` (bí mật, ranh giới client/server, CSS logic, màu token, href có locale, RLS, schema lệch migration, sửa migration cũ); chỗ cố ý ngoại lệ ghi `// guard-ignore <rule-id>: <lý do>`.

Tóm tắt:

- **Không viết cứng chữ giao diện.** Thêm key vào `messages/vi.json` và `messages/en.json`, dùng `useTranslations` / `getTranslations`. Test sẽ báo lỗi nếu hai file lệch key hoặc lệch biến ICU.
- **Ba chiều ngôn ngữ tách riêng**: `ui_locale` (giao diện), `target_lang` (đang học), `native_lang` (bản dịch). Xem docs mục 3.9.
- **Chỉ dùng thuộc tính CSS logic** (`ms-*`, `ps-*`, `start-*`, `text-start`…) thay cho `ml-*`, `left-*` để sẵn sàng giao diện phải sang trái.
- **Màu đi qua biến CSS** trong `src/app/globals.css`, có đủ bộ sáng và tối. Trạng thái chấm câu dùng `success`, `near`, `wrong`, luôn kèm icon và chữ.
- **Mọi bảng đều bật Row Level Security.** Bảng mới phải gắn `.enableRLS()` trong `src/db/schema.ts`; test sẽ fail nếu thiếu. App kết nối bằng role `postgres` (chủ bảng) nên không bị RLS chặn; `anon` và `authenticated` qua Data API của Supabase chỉ thấy những gì policy cho phép. Hiện chưa có policy nào, tức là bị chặn hết.
- Link và điều hướng nội bộ dùng `Link`, `useRouter` từ `@/i18n/navigation` để giữ locale.
- Thêm component shadcn: `pnpm dlx shadcn@latest add <tên>`.

## Việc còn lại của epic "Nền tảng dự án"

Những phần cần tài khoản bên ngoài nên chưa làm:

- Tạo project Supabase prod (dev đã có, đã migrate, seed và bật RLS). Viết policy RLS khi có tính năng cần gọi Data API từ trình duyệt.
- Nối repo với Vercel để có bản preview cho mỗi PR; khoá nhánh `main`, bắt buộc CI xanh.
- Sentry (kèm source map) và PostHog.
- Tolgee cho người dịch.
