---
name: beelingual-guardrails
description: Quy ước và bảo mật bắt buộc cho mọi thay đổi code trong repo Beelingual (Next.js 16 + next-intl + Drizzle/Supabase). Dùng skill này MỖI KHI thêm, sửa, refactor hay review code ở đây, kể cả sửa nhỏ một dòng: component, trang/route, API route, server action, schema DB, migration, seed, chuỗi giao diện (messages/*.json), CSS/theme, cấu hình, biến môi trường, CI, thêm hoặc nâng dependency. Cũng dùng khi được nhờ "kiểm tra code", "review PR", "thêm tính năng", "fix bug" trong dự án này, dù người dùng không nhắc đến quy ước hay bảo mật.
---

# Beelingual guardrails

Repo này có quy ước đã chốt trong `docs/02-phuong-an-xay-dung.md` và trong code. Skill này gom chúng lại thành một quy trình để thay đổi nào cũng giữ được bốn thứ: **không lộ bí mật và dữ liệu người học**, **không vỡ đa ngôn ngữ (3 chiều ngôn ngữ, RTL)**, **giao diện đúng token và đạt WCAG 2.2 AA**, **DB và migration không lệch**.

Phần máy kiểm được đã nằm trong `pnpm check` (guard → lint → prettier → typecheck → test) và CI. Skill này lo phần máy không kiểm được: quyết định thiết kế, phân quyền, phạm vi thay đổi.

## 1. Trước khi sửa

1. **Next.js 16 khác dữ liệu huấn luyện.** Trước khi dùng API Next nào chưa chắc, đọc hướng dẫn trong `node_modules/next/dist/docs/` (theo `AGENTS.md`). Ví dụ đã gặp: middleware đổi tên thành `proxy.ts`; `cacheComponents` bật nên trang dùng root param phải có `generateStaticParams`; locale lấy từ `next/root-params`.
2. **Xác định vùng chạm** rồi đọc đúng phần tham chiếu:

| Bạn sắp đụng vào                                       | Đọc                                                                                     |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Component, trang, CSS, chuỗi giao diện                 | `references/conventions.md` → Giao diện, Đa ngôn ngữ, Accessibility                     |
| Route handler, server action, auth, dữ liệu người dùng | `references/security.md` → toàn bộ                                                      |
| `src/db/**`, migration, seed                           | `references/conventions.md` → Cơ sở dữ liệu; `references/security.md` → Supabase và RLS |
| `.env*`, cấu hình, CI, dependency                      | `references/security.md` → Bí mật, Phụ thuộc                                            |
| Logic chấm, gợi ý, đáp án                              | `references/security.md` → Chống lộ đáp án                                              |

3. **Giữ phạm vi.** Chỉ sửa những gì yêu cầu cần. Thấy chỗ khác nên sửa thì ghi lại để báo, đừng tiện tay sửa luôn: thay đổi lẫn lộn khó review và khó hoàn tác.

## 2. Khi sửa: các quy tắc cốt lõi

Mỗi quy tắc kèm lý do để bạn xử lý được cả trường hợp không có trong danh sách.

- **Không viết cứng chữ giao diện.** Thêm key vào `messages/vi.json` (bản gốc) và `messages/en.json` cùng lúc, dùng `getTranslations` (server) hoặc `useTranslations` (client). Lý do: người học đọc giao diện theo `ui_locale`; ESLint `react/jsx-no-literals` và test so key sẽ chặn nếu quên.
- **Ba chiều ngôn ngữ không trộn lẫn:** `ui_locale` (giao diện), `target_lang` (đang học), `native_lang` (bản dịch). Biến, cột, prop phải mang đúng tên chiều. Lý do: cùng một bài phục vụ người Việt học Anh lẫn người Nhật học Anh; trộn chiều là sai dữ liệu khó phát hiện.
- **Điều hướng qua `@/i18n/navigation`** (Link, useRouter, redirect…), href không chứa locale. Lý do: giữ locale người dùng đã chọn.
- **CSS logic, không CSS vật lý:** `ms/me/ps/pe/start/end/text-start/border-s/rounded-s`. Lý do: sẵn sàng tiếng Ả Rập, Do Thái mà không phải viết lại.
- **Màu qua token** (`bg-primary`, `text-muted-foreground`, `text-success`, `bg-wrong-soft`…). Màu mới thì thêm biến cho cả `:root` và `.dark` trong `globals.css`, kiểm tương phản ≥ 4.5:1 ở cả hai chế độ. Lý do: chế độ tối là bắt buộc, màu viết cứng sẽ lọt ra chữ tối trên nền tối.
- **Đúng/sai/gần đúng không chỉ bằng màu**: luôn kèm icon và chữ; kết quả chấm đọc qua `aria-live="polite"`.
- **Ranh giới client/server:** file `"use client"` không import `@/db`, `@/lib/env`, Drizzle, module Node; module chạm DB hay bí mật mở đầu bằng `import "server-only"`. Lý do: code client được gửi nguyên xuống trình duyệt.
- **Mọi dữ liệu từ ngoài vào đều kiểm bằng zod** (params, searchParams, body, form, server action args) trước khi dùng. Server action là endpoint công khai, ai cũng gọi được.
- **Phân quyền trong code, không trông vào RLS.** App kết nối DB bằng role `postgres` (chủ bảng) nên RLS không chặn app. Query dữ liệu người dùng luôn lọc theo `userId` lấy từ session phía server, không bao giờ lấy từ client gửi lên.
- **Bảng mới:** khai báo trong `src/db/schema.ts` kèm `.enableRLS()`, tên cột snake_case viết rõ, chữ hiển thị tách sang bảng `*_translations` theo locale. Sau đó `pnpm db:generate --name <tên>`, đọc lại file SQL sinh ra.
- **Không sửa migration đã commit**; muốn đổi thì tạo migration mới.
- **Bí mật chỉ ở `.env` / `.env.local`** (đã gitignore). File commit (`.env.example`, README, code, test) chỉ chứa giá trị mẫu. Biến `NEXT_PUBLIC_*` bị nhúng vào JS gửi cho trình duyệt.
- **Dependency mới phải có lý do**: ưu tiên thứ đã có trong stack (`docs/02` mục 3.1). Thêm bằng `pnpm add`, không dùng `latest`/`*`; gói cần chạy script cài đặt phải được duyệt trong `allowBuilds` (`pnpm-workspace.yaml`).
- **Test đi kèm logic.** Logic thuần (chấm điểm, LanguagePack, lịch ôn) có test Vitest cạnh file (`*.test.ts`); thay đổi DB có test trên PGlite như `src/db/db.test.ts`.

## 3. Trước khi báo xong

Chạy theo thứ tự, sửa đến khi sạch. Đừng báo "xong" khi chưa chạy.

```bash
pnpm guard --changed   # nhanh, chỉ file đã đổi; trước khi báo xong thì chạy pnpm check (gồm guard toàn repo)
pnpm check             # guard + lint + prettier + typecheck + test
pnpm build             # khi đổi route, layout, config, proxy, generateStaticParams, cache
```

Nếu máy không có lệnh `pnpm`, dùng `corepack pnpm <lệnh>` (corepack có sẵn trong Node 24).

Thêm theo vùng chạm:

- **Giao diện:** mở trang trong trình duyệt (dev server `web` trong `.claude/launch.json`), xem cả `/vi` và `/en`, cả sáng và tối; không có lỗi console; Tab đi được tới mọi nút.
- **Schema:** đã có file migration mới và đọc lại SQL; `pnpm test` chạy migration trên PGlite.
- **Không tự chạy lên DB thật** (`db:migrate`, `db:seed` với `DATABASE_URL` trỏ Supabase), không commit, không push khi người dùng chưa đồng ý: đó là thao tác khó hoàn tác.

Guard báo sai và bạn chắc chắn chỗ đó đúng: thêm `// guard-ignore <rule-id>: <lý do>` ở dòng đó hoặc dòng trên, rồi nêu lý do trong báo cáo. Không có lý do thì guard không chấp nhận. Đừng sửa `scripts/guard.mjs` để làm im lỗi; nếu luật sai, nói với người dùng.

## 4. Báo cáo

Kết thúc bằng một đoạn ngắn:

- **Đã đổi:** file và việc chính.
- **Đã kiểm:** lệnh đã chạy và kết quả thật (số test pass, lỗi còn lại nếu có).
- **Chưa kiểm được:** nêu rõ, kèm lý do.
- **Bảo mật / quy ước:** điểm nào đáng chú ý (ví dụ: endpoint mới cần rate limit, đã dùng `guard-ignore` ở đâu và vì sao). Không có gì thì bỏ mục này.
