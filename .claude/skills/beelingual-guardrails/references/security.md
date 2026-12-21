# Bảo mật Beelingual

Người dùng là người học: dữ liệu gồm email, tiến độ, câu đã gõ, lỗi hay mắc. Không có thanh toán ở MVP, nhưng bài Pro và bảng xếp hạng (v1.1+) cần chống gian lận. Mỗi mục dưới đây nói **làm gì** và **vì sao**.

## Mục lục

1. Bí mật và biến môi trường
2. Supabase, RLS và phân quyền
3. Đăng nhập và phiên
4. Kiểm tra dữ liệu vào
5. Đầu ra và XSS
6. Chống lộ đáp án và gian lận
7. Giới hạn tần suất và chi phí
8. Gọi AI (Claude API)
9. Upload, audio, nội dung ngoài
10. Log, lỗi, dữ liệu cá nhân
11. Phụ thuộc và chuỗi cung ứng
12. Header, cookie, chuyển hướng

## 1. Bí mật và biến môi trường

- **Giá trị thật** chỉ nằm trong `.env` (script) và `.env.local` (Next), cả hai đã gitignore. File `.env.example` được commit, nên chỉ chứa giá trị mẫu (`your-…`, localhost).
- **Đọc biến server qua `getServerEnv()`** trong `src/lib/env.ts`. Biến mới phải thêm vào schema zod ở đó để thiếu thì báo lỗi rõ ràng, thay vì `undefined` âm thầm.
- **`NEXT_PUBLIC_*` được nhúng vào JS gửi cho mọi trình duyệt.** Chỉ đặt ở đây những thứ vốn công khai: URL Supabase, anon/publishable key, khoá PostHog. Không bao giờ đặt service role key, mật khẩu, chuỗi DB hay khoá Claude.
- **Lỡ đưa bí mật vào file commit hoặc chat:**
  1. Xoá khỏi file.
  2. Báo người dùng **đổi** bí mật đó (rotate) ở nhà cung cấp. Xoá khỏi lịch sử git là không đủ, vì bản sao có thể đã ở nơi khác.
- **Không in bí mật ra log hay output** khi debug. Muốn xác nhận thì in host, user, độ dài, hoặc che mật khẩu bằng `***`.

## 2. Supabase, RLS và phân quyền

- **RLS bật trên mọi bảng** (`.enableRLS()`, có test). Supabase mở schema `public` qua Data API; bảng thiếu RLS thì ai có anon key cũng đọc và ghi được.
- **RLS không bảo vệ query của app.** App kết nối bằng role `postgres`, là chủ bảng nên bỏ qua RLS. Vì vậy:
  - Mọi query dữ liệu người dùng (`lesson_progress`, `attempts`, `mistakes`, `review_cards`, `daily_activity`, `user_settings`, `user_languages`) phải có điều kiện `where user_id = <id lấy từ session phía server>`.
  - Không nhận `userId` từ body, query hay form để quyết định đọc hoặc ghi của ai.
  - Viết hàm truy cập dữ liệu nhận `userId` làm tham số bắt buộc, đừng để mỗi chỗ gọi tự nhớ lọc.
- **Policy RLS** chỉ cần khi trình duyệt gọi Data API trực tiếp bằng supabase-js. Khi đó:
  - Viết policy cho từng thao tác (select, insert, update, delete) với `auth.uid() = user_id`.
  - Test bằng role `anon` và `authenticated` như `src/db/db.test.ts`.
  - Không dùng `using (true)` cho bảng có dữ liệu người dùng.
- **Service role key** bỏ qua RLS. Chỉ dùng ở server, chỉ cho tác vụ quản trị, và không bao giờ import vào file client.
- **Nội dung công khai** (bài, câu, chủ đề, lộ trình) chỉ trả về bản đã xuất bản: `lessons.status = 'published'`, `topics.is_published`, `paths.is_published`, và ngôn ngữ có `languages.status` cho phép. Không để lộ bản nháp hay bài đang xử lý.

## 3. Đăng nhập và phiên (Supabase Auth: Google + magic link)

- **Kiểm phiên ở server** trong mọi route handler, server action và Server Component có dữ liệu riêng. Kiểm ở client chỉ là UX.
- **Lấy user bằng hàm xác thực token với Supabase** (`auth.getUser()` hoặc hàm tương đương ở bản đang dùng; đọc docs trước). Không dùng hàm chỉ đọc session từ cookie mà không kiểm chữ ký.
- **Trang admin** (tạo bài, transcribe) kiểm vai trò ở server trên từng request, không chỉ ẩn nút.
- **Magic link và OAuth callback** chỉ chuyển hướng về đường dẫn nội bộ (xem mục 12).

## 4. Kiểm tra dữ liệu vào

- **Mọi thứ từ ngoài vào đều kiểm bằng zod `safeParse`**: params, searchParams, JSON body, FormData, args của server action, header. Server action là endpoint công khai, gọi được mà không qua giao diện.
- **Giới hạn kích thước**:
  - Câu gõ chép chính tả: tối đa vài trăm ký tự.
  - Danh sách (id, bản dịch): có giới hạn số phần tử.
  - Body request: có giới hạn tổng.
  - Lý do: chuỗi khổng lồ làm thuật toán căn chỉnh chạy rất lâu (DoS rẻ).
- **Chuẩn hoá Unicode** (NFC hoặc NFKC theo LanguagePack) trước khi so sánh hoặc lưu.
- **Slug, mã ngôn ngữ, locale** kiểm theo danh sách cho phép (`isLearnable`, `hasLocale`), không chỉ theo regex.
- **Truy cập DB** chỉ qua query builder hoặc template `sql\`…${x}\``. Không dùng `sql.raw`hay`.unsafe()` với dữ liệu người dùng; guard sẽ chặn.

## 5. Đầu ra và XSS

- **React tự escape.** Đừng phá cơ chế này:
  - Không dùng `dangerouslySetInnerHTML`; chữ có định dạng dùng `t.rich()`.
  - Không đưa dữ liệu người dùng vào `href` khi chưa kiểm scheme (chặn `javascript:`).
- **Nội dung người dùng** (ghi chú, câu gõ) hiển thị như text thuần.
- **JSON-LD hay script inline** chứa dữ liệu phải escape `<` để không đóng thẻ `</script>`.

## 6. Chống lộ đáp án và gian lận (`docs/02` mục 3.6)

- **Bài miễn phí** chấm ở client. Chấp nhận rằng ai mở DevTools vẫn xem được đáp án, vì đây là app tự học.
- **Bài Pro và mọi thứ tính XP hay bảng xếp hạng** chấm ở server. API `GET /api/lessons/:id` **không gửi `segments.text`** ở chế độ này; client gửi câu gõ lên `POST /api/segments/:id/check`.
- **XP, streak, tiến độ** do server tính từ kết quả chấm của server; không nhận điểm số từ client.
- **Gợi ý** (`/hint`) tính vào kết quả, server ghi lại số lần dùng.

## 7. Giới hạn tần suất và chi phí

- **Endpoint cần rate limit** theo user (và theo IP khi chưa đăng nhập): `check`, `hint`, gửi magic link, mọi endpoint gọi AI hoặc TTS. Lý do: chống dò đáp án, spam email, và đốt tiền API.
- **Job tốn tài nguyên** (transcribe bằng WhisperX, TTS) chỉ admin được kích hoạt, chạy qua hàng đợi, có giới hạn thời lượng audio.

## 8. Gọi AI (Claude API, v2)

- **Khoá API** chỉ ở server (`ANTHROPIC_API_KEY` qua `getServerEnv`). Gọi từ route handler hoặc server action, không gọi từ client.
- **Câu người học gõ là dữ liệu, không phải lệnh.** Đặt nó trong khối được đánh dấu rõ trong prompt, nói rõ cho model rằng đó là nội dung cần giải thích. Kết quả trả về hiển thị như text thuần.
- **Giới hạn chi phí**: đặt `max_tokens`, giới hạn độ dài đầu vào, rate limit theo user, cache kết quả theo cặp (đáp án, câu gõ).
- **Model**: dùng ID trong `docs/02` mục 3.1 (`claude-haiku-5-5`); đổi model thì cập nhật tài liệu.

## 9. Upload, audio, nội dung ngoài

- **Upload audio (admin)**:
  - Kiểm loại file theo nội dung (magic bytes) và kích thước, không tin đuôi file hay tên file.
  - Đặt tên mới bằng id.
  - Lưu R2 qua URL ký có hạn (presigned).
- **Không fetch URL do người dùng nhập ở server** (chống SSRF). Nếu bắt buộc, cho phép theo danh sách host và chặn IP nội bộ.
- **YouTube** chỉ nhúng bằng IFrame API, không tải video về. Nội dung phải theo `docs/02` mục 3.8: không dùng audio đề thi có bản quyền, ghi nguồn đúng giấy phép CC.

## 10. Log, lỗi, dữ liệu cá nhân

- **Không log** email, câu người dùng gõ kèm định danh, token, cookie, chuỗi DB.
- **Lỗi trả cho client** là thông điệp chung đã dịch. Chi tiết (stack trace, SQL) chỉ đi vào log server hoặc Sentry.
- **Sentry**: bật scrub dữ liệu cá nhân; không gửi body request.
- **PostHog**: định danh bằng id nội bộ, không bằng email. Sự kiện gắn `ui_locale` và `target_lang`, không gắn nội dung câu gõ.
- **Xoá tài khoản** phải xoá dây chuyền dữ liệu học (FK `on delete cascade` đã có trên các bảng người dùng). Khi thêm bảng mới có `user_id`, giữ đúng quy tắc này.

## 11. Phụ thuộc và chuỗi cung ứng

- **Thêm dependency**:
  - Bằng `pnpm add`; lockfile được commit, CI cài bằng `--frozen-lockfile`.
  - Ưu tiên gói có người duy trì, phổ biến, giấy phép phù hợp (MIT, Apache, BSD).
  - Kiểm tên gói thật kỹ (typosquat).
- **Gói muốn chạy script cài đặt** bị pnpm chặn mặc định; chỉ thêm vào `allowBuilds` khi thật cần (ví dụ esbuild). Lý do: script cài đặt là đường tấn công phổ biến.
- **Không dùng phiên bản `*` hay `latest`.** Nâng phiên bản lớn thì đọc changelog và chạy đủ `pnpm check` cùng `pnpm build`.
- **Kiểm lỗ hổng định kỳ** bằng `pnpm audit --prod`. Lỗ hổng mức HIGH trở lên trong dependency chạy ở production thì xử lý trước khi phát hành.
- **Runtime**: Node trong khoảng `>=24.24.0 <25`, vì đây là bản đã vá các lỗi HIGH của tháng 12/2026. Nâng mức tối thiểu khi Node ra bản vá bảo mật mới.

## 12. Header, cookie, chuyển hướng

- **Chuyển hướng** theo tham số (`?next=`, `redirectTo`) chỉ chấp nhận đường dẫn nội bộ: bắt đầu bằng `/`, không bắt đầu bằng `//` hay `/\`. Lý do: chống open redirect, hay dùng để lừa đảo đăng nhập.
- **Cookie phiên** do Supabase quản lý (`HttpOnly`, `Secure`, `SameSite=Lax`). Cookie tự đặt thêm thì không chứa dữ liệu nhạy cảm. `NEXT_LOCALE` không nhạy cảm.
- **Header bảo mật** (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` cho micro) cấu hình trong `next.config.ts` khi có Auth và nhúng YouTube. CSP phải cho phép `youtube.com` (iframe) và domain R2 (media).
