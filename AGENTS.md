<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Beelingual: quy ước và bảo mật

Áp dụng cho mọi thay đổi code trong repo, kể cả sửa nhỏ:

1. Đọc và làm theo `.claude/skills/beelingual-guardrails/SKILL.md` (quy trình), cùng phần liên quan trong `references/conventions.md` và `references/security.md` của skill đó.
2. Trước khi báo xong, chạy `pnpm check` (guard, lint, prettier, typecheck, test); đổi route, layout hoặc config thì chạy thêm `pnpm build`. Không có lệnh `pnpm` thì dùng `corepack pnpm`.
3. Không tự chạy `db:migrate`/`db:seed` lên DB thật, không commit, không push khi người dùng chưa đồng ý.
4. Tài liệu sản phẩm và kỹ thuật nằm trong `docs/`; khi code và tài liệu mâu thuẫn, hỏi lại thay vì tự chọn.
