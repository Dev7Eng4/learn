# Phương án xây dựng web app luyện nghe chép chính tả

> Tên tạm: **Beelingual** (bee + bilingual/multilingual). Khẩu hiệu: *"Busy as a bee, a little better every day."*
> Ý nghĩa: chăm chỉ như con ong, mỗi ngày góp một chút như ong góp mật, và nói được nhiều ngôn ngữ. Đọc gần như "bilingual" (song ngữ) nên dễ nhớ. Linh vật gợi ý: con ong; mỗi bài học hoàn thành là một ô tổ ong, chuỗi ngày học là hũ mật đầy dần.
> Tên dự phòng: **Beelingo**.
> Đã tra web ngày 21/12/2026: chưa thấy ai dùng đúng hai tên này, NHƯNG có app học ngôn ngữ **Beelinguapp** rất gần tên, nên Beelingual chỉ là tên tạm, sẽ đổi trước khi ra mắt. BeeLearn cũng bị loại (đã có app "BeeLearn English").
> Các tên đã có người dùng nên loại: BeeBetter, BeeDay, Daily Bee, Beebit, Hivewise, BuzzWise, Honeybit, Honey Step; BitBetter, BetterBit, Better Daily, Inchly, Inchwise, TinyUp, Plusday, Kaizly, DailyRise, Daily Delta, Notchly, Upwordly; EchoLingo, Listype, HearLoop, Dictawave. Các tên tạm trước (Dictaloop, Smidgely) không dùng nữa.
> Trước khi chốt tên phải kiểm tra tên miền (.com, .app) và tra nhãn hiệu (WIPO Global Brand Database, Cục Sở hữu trí tuệ Việt Nam).
> Tham khảo phân tích: [01-phan-tich-dailydictation.md](01-phan-tich-dailydictation.md)

---

## 0. Tóm tắt 1 phút

- **Định hướng:** sản phẩm toàn cầu, học được nhiều ngôn ngữ. Giai đoạn đầu: tiếng Anh cho người Việt (giao diện vi + en). Nhưng **kiến trúc đa ngôn ngữ làm ngay từ MVP** (xem mục 3.9), vì sửa lại về sau tốn hơn nhiều.
- **Lõi sản phẩm:** nghe từng câu → gõ lại → chấm theo từng từ → nói lại (shadowing). Làm thật tốt phần này trước, còn lại để sau.
- **Khác biệt so với bản gốc:** giao diện và bản dịch bằng tiếng mẹ đẻ của người học (bắt đầu với tiếng Việt), học được nhiều ngôn ngữ, không quảng cáo trong lúc học, **sổ lỗi cá nhân + ôn câu sai theo lịch**, chấm phát âm, **tự tạo bài từ audio của mình** (AI tự tách câu).
- **Công nghệ đề xuất:** Next.js + TypeScript + Tailwind/shadcn, PostgreSQL (Supabase), lưu audio trên Cloudflare R2, dùng Whisper để tách câu tự động.
- **Lộ trình:** MVP → v1.1 → v2 → v3 (thêm ngôn ngữ học thứ hai và thứ ba, mở rộng giao diện). Ước lượng chi tiết theo ngày nằm trong artifact kế hoạch dự án; mốc 6 tuần cho MVP ở bản đầu tài liệu này là ước lượng sơ bộ, đã được thay.

---

## 1. Phạm vi tính năng (chia theo giai đoạn)

### 1.1 MVP: bắt buộc có (tuần 1–6)

| # | Tính năng | Chi tiết | Tiêu chí hoàn thành |
|---|---|---|---|
| F1 | Danh sách chủ đề và bài học | Card chủ đề (ảnh, level, số bài, % hoàn thành), lọc theo level A1–C2, tìm kiếm theo tên | Tìm được bài trong ≤ 3 lần chạm |
| F2 | **Màn chép chính tả** | Phát theo câu, điều hướng câu, ô nhập, Check / Gợi ý / Xem đáp án / Bỏ qua | Toàn bộ thao tác làm được chỉ bằng bàn phím |
| F3 | **Chấm theo từng từ** | Lộ từ đúng, che `*` từ chưa đúng, đánh dấu từ sai đầu tiên, chấp nhận các cách viết tương đương | Sai chính tả 1 ký tự thì báo "gần đúng", không báo sai hẳn |
| F4 | Điều khiển audio | Tốc độ 0.5x–2x, nghe lại câu, tự lặp, khoảng nghỉ giữa các lần lặp | Đổi tốc độ không làm méo giọng (giữ nguyên cao độ) |
| F5 | Phím tắt tuỳ chỉnh | Mặc định: `Ctrl` nghe lại, `Enter` kiểm tra, `Tab` gợi ý 1 từ, `Ctrl+→` câu tiếp | Có bảng phím tắt (`?`) |
| F6 | Transcript sau khi học xong | Toàn bài, bấm vào câu nào thì phát câu đó, tô các câu mình đã sai | |
| F7 | Tài khoản | Đăng nhập Google + email magic link; **chế độ khách** lưu tạm ở localStorage, đăng ký thì tự gộp tiến độ | Không bắt đăng ký mới được học |
| F8 | Tiến độ | % hoàn thành mỗi bài, độ chính xác, "Học tiếp" ở trang chủ | |
| F9 | Trang quản trị nội dung | Upload audio → AI tách câu → chỉnh trên sóng âm → xuất bản | Tạo xong 1 bài 3 phút trong < 10 phút |

### 1.2 v1.1: giữ chân người học (tuần 7–10)

| # | Tính năng | Chi tiết |
|---|---|---|
| F10 | **Sổ lỗi cá nhân** | Tự ghi lại từ/cụm hay nghe sai (vd: *can't* ↔ *can*, *fifteen* ↔ *fifty*), thống kê lỗi theo nhóm: âm cuối, số, nối âm, từ nối |
| F11 | **Ôn câu sai theo lịch** | Thuật toán lặp lại ngắt quãng (FSRS hoặc SM-2): câu sai quay lại sau 1 ngày, 3 ngày, 7 ngày… |
| F12 | Streak và mục tiêu ngày | Chọn mục tiêu 5 / 10 / 20 phút; lịch nhiệt (heatmap) kiểu GitHub; được "đóng băng" streak 1 ngày/tuần |
| F13 | XP và bảng xếp hạng | XP = số câu đúng × hệ số độ khó (không tính theo thời gian treo máy); xếp hạng tuần, có thể ẩn danh |
| F14 | Kiểm tra trình độ đầu vào | 10 câu, khoảng 3 phút → gợi ý level và chủ đề phù hợp |
| F15 | PWA | Cài lên màn hình điện thoại, nghe offline các bài đã tải |

### 1.3 v2: khác biệt hẳn (tuần 11–16)

| # | Tính năng | Chi tiết |
|---|---|---|
| F16 | **Shadowing có chấm điểm** | Ghi âm người học đọc lại câu → chấm phát âm từng từ (xanh / vàng / đỏ) |
| F17 | **Tự tạo bài** | Người dùng tải lên file audio/video của mình hoặc dán link YouTube (chỉ nhúng, không tải về) → AI tách câu → bài riêng tư |
| F18 | Giải thích lỗi bằng AI | Bấm "Vì sao mình nghe sai?" → giải thích ngắn bằng tiếng Việt (nối âm, nuốt âm, đồng âm) |
| F19 | Quiz từ vựng song ngữ | Từ vựng rút ra từ chính các bài đã học, có dịch tiếng Việt và phát âm |
| F20 | Lớp học cho giáo viên | Giáo viên giao bài, xem tiến độ và lỗi chung của cả lớp |
| F21 | Gói Pro (tuỳ chọn) | Không giới hạn bài tự tạo, chấm phát âm không giới hạn, tải offline |

### 1.4 Cố ý KHÔNG làm (ít nhất ở MVP)
- Quảng cáo trong màn học.
- Bình luận dưới bài (tốn công kiểm duyệt; để sau).
- App native (PWA là đủ ở giai đoạn đầu).

---

## 2. Thiết kế UI/UX

### 2.1 Nguyên tắc
1. **Một màn, một việc chính:** màn chép chính tả chỉ có audio + ô nhập + nút Kiểm tra. Mọi thứ khác thu gọn lại.
2. **Bàn phím trước, chuột sau:** người luyện nhiều sẽ dùng phím tắt; luôn hiện gợi ý phím nhỏ cạnh nút.
3. **Phản hồi ngay, không phán xét:** sai thì hiện "Gần đúng rồi" và chỉ vào chỗ sai; không dùng màu đỏ chói hay âm thanh "báo lỗi" gắt.
4. **Không bao giờ để người học bị kẹt:** luôn có lối thoát ("Gợi ý 1 từ" → "Xem đáp án" → "Bỏ qua").
5. **Nói bằng ngôn ngữ của người học:** giao diện theo `ui_locale` (giai đoạn đầu: tiếng Việt mặc định, có tiếng Anh), không viết cứng chữ nào trong code. Xem mục 3.9.
6. **Mobile ngang hàng desktop:** nút lớn ở vùng ngón cái, ô nhập không bị bàn phím ảo che.
7. **Hai cách học song song (chốt 21/12/2026):** tab **Lộ trình** (các chặng theo trình độ, học theo thứ tự, hiển thị dạng tổ ong: xong cả tổ thì mở chặng sau) và tab **Thư viện** (tự chọn bài theo chủ đề, trình độ, giọng đọc, độ dài). Hai tab dùng chung màn luyện nghe, chuỗi ngày học, mục tiêu ngày và hàng đợi ôn tập: bài làm ở đâu cũng được tính.
8. **Giao diện sáng / tối / theo hệ thống (bắt buộc từ MVP):** nút chuyển 3 trạng thái ở thanh trên cùng, lưu theo tài khoản (khách thì lưu trên trình duyệt), mặc định "theo hệ thống" (`prefers-color-scheme`). Áp theme trước khi trang hiện ra để không bị nháy màu sáng (next-themes). Màn luyện nghe có thêm **Chế độ tập trung**: ẩn danh sách câu, chỉ còn audio, ô gõ và kết quả.
9. **Bản thiết kế tham khảo:** canvas "Beelingual – phương án UX" (phương án D là hướng đã chọn): https://claude.ai/artifact/WVC1BrNVLab42xN2b2yXx7

### 2.2 Luồng người dùng chính

```
Trang chủ ──► [Học tiếp bài đang dở]  ───────────────────────┐
   │                                                          ▼
   ├─► Chọn chủ đề ─► Chọn bài ─► Màn chép chính tả ─► Màn tổng kết bài
   │                                   ▲  │                 │
   │                                   │  └─ câu sai ─► Sổ lỗi / Hàng đợi ôn
   └─► Ôn tập hôm nay (N câu) ─────────┘
Lần đầu vào: (tuỳ chọn) Kiểm tra trình độ 3 phút ─► gợi ý bài đầu tiên
```

### 2.3 Wireframe: màn chép chính tả (desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│ ← Truyện ngắn / Tuyết đầu mùa      A1      ▓▓▓▓▓▓░░░░ 7/21     ⚙  ?  │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│     ┌──────────────────────────────────────────────────────────┐     │
│     │  ▶  ━━━━━━━━━━●━━━━━━━  0:02 / 0:04     1.0x ▾   🔁       │     │
│     └──────────────────────────────────────────────────────────┘     │
│                                                                      │
│     ┌──────────────────────────────────────────────────────────┐     │
│     │ Today is the first snwo│                            🎤    │     │
│     └──────────────────────────────────────────────────────────┘     │
│                                                                      │
│     ✓ Today is the first  ✗ snwo → ***** ***** ****                  │
│       (đúng 4/8 từ · từ thứ 5 chưa đúng)                             │
│                                                                      │
│     [ Kiểm tra  ⏎ ]  [ Gợi ý 1 từ  Tab ]  [ Xem đáp án ]  [ Bỏ qua ]   │
│                                                                      │
│     Ctrl nghe lại · ` phát/dừng · Ctrl+→ câu tiếp                     │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.4 Wireframe: mobile

```
┌─────────────────────────┐
│ ←  Tuyết đầu mùa   7/21 │
│ ▓▓▓▓▓▓▓░░░░░░░░         │
│                         │
│        ( ▶ )            │  ← nút phát lớn, chạm 2 lần = nghe lại
│   0.75x  1x  1.25x      │  ← chip tốc độ, chạm 1 lần
│                         │
│ ┌─────────────────────┐ │
│ │ Today is the first… │ │
│ └─────────────────────┘ │
│ Today is the first ***** │
├─────────────────────────┤
│ [💡 Gợi ý] [ Kiểm tra ] │  ← thanh dính đáy, nằm trên bàn phím ảo
└─────────────────────────┘
```

### 2.5 Các trạng thái của 1 câu

| Trạng thái | Hiển thị | Hành động tiếp |
|---|---|---|
| Chưa làm | Ô nhập trống, audio tự phát 1 lần | Gõ |
| Gần đúng (typo 1–2 ký tự) | 🟡 "Gần đúng: *snwo* → kiểm tra lại chính tả" | Sửa rồi Check lại |
| Sai | Lộ phần đúng, che `*` phần còn lại, gạch chân từ sai đầu tiên | Nghe lại / Gợi ý |
| Đúng | ✅ hiệu ứng nhẹ, hiện bản dịch tiếng Việt (tuỳ chọn), nút 🎙 "Đọc lại" | Tự sang câu tiếp sau 0.8 giây hoặc bấm `Enter` |
| Đã xem đáp án | Đánh dấu "đã xem", tự đưa vào hàng đợi ôn | Câu tiếp |

### 2.6 Màn tổng kết bài
- Độ chính xác %, thời gian, số lần nghe lại, số câu phải xem đáp án.
- **"Bạn hay sai: âm cuối -s, số đếm"** (lấy từ sổ lỗi).
- Nút: *Ôn lại 5 câu sai ngay* · *Bài tiếp theo* · *Đọc transcript*.

### 2.7 Khả năng tiếp cận (accessibility, chuẩn WCAG 2.2 AA)
- Không chỉ dùng màu để báo đúng/sai: luôn kèm icon (✓ ✗ ~) và chữ.
- Kết quả chấm đọc qua `aria-live="polite"` để trình đọc màn hình đọc được.
- Mọi nút có `aria-label`, focus hiện rõ (viền 2px), thứ tự Tab hợp lý; Check xong thì focus quay về ô nhập.
- Tương phản chữ ≥ 4.5:1; chế độ tối; cỡ chữ ô nhập chỉnh được (S/M/L/XL); có tuỳ chọn font dễ đọc cho người khó đọc.
- Tôn trọng `prefers-reduced-motion` (tắt hiệu ứng ăn mừng).
- Vùng chạm trên mobile ≥ 44×44px.
- Tắt autocorrect / autocapitalize / spellcheck trên ô nhập (`autocomplete="off" autocorrect="off" spellcheck="false"`) để bàn phím điện thoại không tự sửa hộ; cho bật lại trong Cài đặt nếu muốn.

### 2.8 Hệ thống thiết kế
- **Màu:** chủ đạo màu mật ong (sáng `#F2B705`, tối `#F5C518`; chữ trên nền vàng luôn là màu mực đậm) + xanh lá (đúng) / hổ phách (gần đúng) / đỏ cam dịu (sai) + xám ấm trung tính. Mọi màu khai báo thành biến CSS cho cả hai chế độ; nền tối là `#14130F` (không dùng đen tuyền), chữ `#F3EFE6`; màu đúng/sai có bộ riêng cho nền tối và vẫn đạt tương phản 4.5:1.
- **Font:** Be Vietnam Pro hoặc Inter cho giao diện chữ Latinh (hiển thị dấu tiếng Việt tốt), thêm họ Noto theo hệ chữ (JP, SC, KR, Arabic) khi trang có chữ đó; JetBrains Mono tuỳ chọn cho ô nhập (dễ thấy lỗi chính tả).
- **Thư viện component:** shadcn/ui (Radix bên dưới, hỗ trợ accessibility sẵn).

---

## 3. Kiến trúc kỹ thuật

### 3.1 Công nghệ đề xuất

| Tầng | Chọn | Lý do | Phương án thay thế |
|---|---|---|---|
| Frontend + backend | **Next.js (App Router) + TypeScript** | Một codebase cho cả trang (SEO tốt cho trang chủ đề/bài) lẫn API | Nuxt (Vue), SvelteKit |
| UI | **Tailwind CSS + shadcn/ui** | Nhanh, đẹp, accessibility tốt | Mantine, Chakra |
| State phía client | **Zustand** (trạng thái màn học) + **TanStack Query** (dữ liệu từ server) | Nhẹ, dễ hiểu | Redux Toolkit |
| Cơ sở dữ liệu | **PostgreSQL** trên **Supabase** | Có sẵn Auth, Storage, Row Level Security | Neon + Auth.js |
| ORM | **Drizzle ORM** | Type-safe, nhẹ, migration rõ ràng | Prisma |
| Đăng nhập | Supabase Auth (Google + magic link) | Không phải tự lo mật khẩu | Auth.js, Clerk |
| Lưu audio | **Cloudflare R2** + CDN | Không tính phí băng thông tải xuống, hợp với file audio | Supabase Storage, S3 |
| Audio player | HTMLAudioElement + `preservesPitch`; **wavesurfer.js** cho trang admin | Đổi tốc độ không méo giọng; vẽ sóng âm để cắt câu | Howler.js |
| Bài dạng video | YouTube IFrame Player API (`seekTo` + dừng ở mốc kết thúc câu) | Chỉ nhúng hợp lệ, không tải video về | |
| Tách câu tự động | **WhisperX** hoặc faster-whisper (timestamp theo từng từ) chạy như worker riêng | Ra mốc thời gian từng từ → cắt câu chính xác | API speech-to-text dạng dịch vụ (Deepgram, AssemblyAI…) |
| Hàng đợi job | Inngest hoặc BullMQ (Redis) | Xử lý audio chạy nền | Trigger.dev |
| Nhập bằng giọng nói | Web Speech API (khi trình duyệt hỗ trợ) | Miễn phí, chạy ngay trên trình duyệt | |
| Chấm phát âm (v2) | Azure Speech Pronunciation Assessment | Chấm sẵn theo từ và âm vị | Tự dựng mô hình wav2vec2 |
| AI giải thích lỗi (v2) | Claude API: Claude Haiku 5.5 (`claude-haiku-5-5`) cho câu ngắn, rẻ, nhanh | Giải thích tiếng Việt tự nhiên | Claude Sonnet 5.5 nếu cần sâu hơn |
| Lịch ôn tập | Thư viện `ts-fsrs` | Thuật toán lặp lại ngắt quãng hiện đại | SM-2 tự viết |
| Đa ngôn ngữ giao diện | next-intl (ICU), quản lý bản dịch bằng Tolgee | Route theo locale, định dạng ngày/số bằng `Intl` | Crowdin, Lokalise |
| Hosting | **Vercel** (web) + Railway/Fly.io (worker Whisper, cần GPU thì dùng Modal/RunPod) | | VPS tự quản (Docker) |
| Theo dõi | Sentry (lỗi), PostHog (hành vi, funnel) | | Umami / Plausible |
| Kiểm thử | Vitest (logic chấm điểm), Playwright (luồng end-to-end) | | |

### 3.2 Sơ đồ kiến trúc

```
                 ┌──────────────────────────────┐
  Trình duyệt ──►│ Next.js (Vercel)             │──► PostgreSQL (Supabase)
  (PWA)          │  - Trang SSR/ISR: chủ đề/bài │
     │           │  - API: tiến độ, chấm, ôn    │──► Supabase Auth
     │           └──────────┬───────────────────┘
     │ audio (CDN)          │ tạo job
     ▼                      ▼
  Cloudflare R2 ◄──── Worker xử lý audio (Python)
                       - chuẩn hoá audio (ffmpeg → mp3/opus 64kbps mono)
                       - WhisperX → timestamp từng từ
                       - tách câu → ghi segments vào DB
```

**Quyết định quan trọng:** audio **không cắt thành nhiều file nhỏ**. Lưu 1 file/bài, mỗi câu chỉ là cặp `start_ms`/`end_ms`. Player tua đến `start` rồi dừng khi chạm `end` (thêm đệm 150ms để không mất âm cuối). Như vậy sửa mốc thời gian dễ, tiết kiệm lưu trữ, và nghe được cả bài liền mạch.

### 3.3 Mô hình dữ liệu (rút gọn)

```sql
-- Ngôn ngữ và thang cấp độ (xem 3.9)
languages     (code /* BCP 47: en, ja, zh-Hans, ko, fr, es, de, vi… */, name_native, script /* Latn|Jpan|Hans|Kore|Arab… */,
               direction /* ltr|rtl */, grading_pack /* en|latin|cjk-ja|cjk-zh|ko… */, is_learnable, is_ui, status)
level_systems (id /* cefr|jlpt|hsk|topik */, labels jsonb /* ["A1",…] hoặc ["N5",…] */)
-- Nội dung: luôn gắn ngôn ngữ đang học; chữ hiển thị cho người dùng nằm ở bảng bản dịch
topics        (id, target_lang, slug, cover_url, level_system, level_min, level_max, sort, is_published)
topic_translations  (topic_id, locale, title, description)
lessons       (id, topic_id, target_lang, slug, title /* bằng ngôn ngữ đang học */, level_system, level,
               level_rank /* 1–6, quy đổi để lọc chung */, accent /* en-US|en-GB|ja-JP… */,
               media_type['audio'|'youtube'], media_url, youtube_id,
               duration_ms, is_premium, owner_id NULL /* bài người dùng tự tạo */, status, created_at)
segments      (id, lesson_id, idx, start_ms, end_ms, text, reading NULL /* furigana, pinyin */, alt_texts jsonb)
segment_translations (segment_id, locale, text, source /* ai|human */, reviewed_by)
-- Lộ trình (tab Lộ trình); bài trong lộ trình vẫn hiện trong tab Thư viện
paths         (id, target_lang, level_system, level, slug, is_published)
path_units    (id, path_id, idx, unlock_ratio /* mặc định 0.8 */)   -- các "chặng"
path_unit_lessons (unit_id, lesson_id, idx)
-- Người dùng: tách 3 chiều ngôn ngữ
users         (id, display_name, avatar_url, ui_locale, native_lang /* ngôn ngữ bản dịch */, daily_goal_min, plan, created_at)
user_languages (user_id, target_lang, level, placement_done, started_at)   -- một người học nhiều ngôn ngữ
user_settings (user_id, replay_key, play_key, auto_replay, replay_gap_ms, default_speed,
               font_size, show_translation, theme /* light|dark|system */, focus_mode, home_tab /* path|library */)
lesson_progress (user_id, lesson_id, current_idx, completed_count, accuracy, time_spent_s,
                 completed_at, updated_at)
attempts    (id, user_id, segment_id, typed_text, result jsonb /* chấm từng từ */, is_correct,
             hints_used, replays, revealed, duration_ms, created_at)
mistakes    (id, user_id, expected_word, typed_word, category /* số|âm cuối|nối âm|… */,
             segment_id, count, last_seen_at)
review_cards (user_id, segment_id, fsrs_state jsonb, due_at)   -- hàng đợi ôn tập
daily_activity (user_id, date, minutes, xp, segments_done)    -- streak, heatmap, bảng xếp hạng
```

Index cần có: `segments(lesson_id, idx)`, `lessons(target_lang, level_rank)`, `segment_translations(segment_id, locale)`, `review_cards(user_id, due_at)`, `daily_activity(date, xp desc)`. Tiến độ, sổ lỗi, ôn tập và bảng xếp hạng đều lọc được theo `target_lang` (qua lesson). Streak tính chung mọi ngôn ngữ.

### 3.4 API chính

| Method | Endpoint | Việc |
|---|---|---|
| GET | `/api/topics`, `/api/topics/:slug/lessons` | Danh sách (cache ISR) |
| GET | `/api/lessons/:id` | Metadata + segments (**không gửi `text` đáp án** ở chế độ chấm trên server; xem 3.6) |
| POST | `/api/segments/:id/check` | Gửi câu đã gõ → trả kết quả chấm từng từ |
| POST | `/api/segments/:id/hint` | Lấy thêm 1 từ |
| PUT | `/api/progress/:lessonId` | Lưu vị trí, độ chính xác |
| GET | `/api/review/today` | Các câu đến hạn ôn |
| GET | `/api/me/stats` | Streak, heatmap, lỗi hay gặp |
| POST | `/api/admin/lessons` → `/api/admin/lessons/:id/transcribe` | Upload → chạy job tách câu |

### 3.5 Thuật toán chấm (trái tim của app)

**Bước 1: chuẩn hoá** (cả đáp án lẫn câu người học gõ)
- Chữ thường, bỏ dấu câu (giữ dấu `'` trong từ), gộp khoảng trắng.
- Gộp dấu nháy cong/thẳng (`’` → `'`).
- Bảng tương đương: `ok = okay`, `mr = mister`, số ↔ chữ (`5 = five`, `15 = fifteen`), Anh-Anh ↔ Anh-Mỹ (`colour = color`), viết tắt (`I'm = I am`, `don't = do not`). Lưu thêm trong `segments.alt_texts` để admin bổ sung theo từng câu.

**Bước 2: so khớp theo tiền tố, từng từ** (giống cách bản gốc lộ dần đáp án)

```ts
type WordResult = { word: string; status: 'correct' | 'near' | 'wrong' | 'hidden' };

function check(typed: string, answer: string): WordResult[] {
  const t = normalize(typed).split(' ');
  const a = normalize(answer).split(' ');      // dùng để so khớp
  const display = tokenizeKeepCase(answer);     // dùng để hiển thị
  const out: WordResult[] = [];
  let firstErr = false;
  for (let i = 0; i < a.length; i++) {
    if (!firstErr && t[i] !== undefined && equivalent(t[i], a[i])) {
      out.push({ word: display[i], status: 'correct' });
    } else if (!firstErr && t[i] && levenshtein(t[i], a[i]) <= (a[i].length > 5 ? 2 : 1)) {
      out.push({ word: display[i], status: 'near' }); firstErr = true;   // gần đúng: báo kiểm tra chính tả
    } else {
      if (!firstErr && t[i] !== undefined) out.push({ word: display[i], status: 'wrong' });
      else out.push({ word: '*'.repeat(display[i].length), status: 'hidden' });
      firstErr = true;
    }
  }
  return out;
}
```

**Bước 3 (nâng cao, v1.1):** dùng thuật toán căn chỉnh chuỗi (Needleman–Wunsch trên mức từ) để phát hiện người học **gõ thiếu hoặc thừa 1 từ** mà các từ sau vẫn đúng → vẫn lộ các từ đúng phía sau. Ghi các cặp *(từ đúng, từ gõ sai)* vào bảng `mistakes` và phân loại tự động:
- khác nhau chỉ ở `s`/`ed` cuối từ → **âm cuối**
- là số → **số đếm**
- `can`/`can't`, `a`/`the`, `in`/`on` → **từ chức năng**
- đồng âm (`their/there`) → **đồng âm**

Viết **unit test** cho hàm chấm với ít nhất 50 ca (dấu câu, viết tắt, số, typo, thiếu/thừa từ).

### 3.6 Chống "lộ đáp án" và hiệu năng
- **Chấm ở client** (nhanh, chạy offline được) cho bài miễn phí: gửi đáp án đã được mã hoá nhẹ; chấp nhận rằng ai mở DevTools vẫn xem được, vì đây là app tự học.
- **Chấm ở server** cho bài Pro và bảng xếp hạng (để XP không bị gian lận).
- Tải trước audio của bài (1 file, khoảng 1–3MB) ngay khi mở bài; segments là JSON nhỏ.
- Trang chủ đề/bài dùng ISR (tạo sẵn HTML) → tốt cho SEO và tải nhanh.

### 3.7 Quy trình tạo nội dung (admin)
1. Upload audio (hoặc dán YouTube ID + transcript sẵn có).
2. Worker: ffmpeg chuẩn hoá → WhisperX ra transcript và mốc thời gian từng từ.
3. Tự tách câu theo dấu câu + khoảng lặng > 300ms; câu dài hơn 20 từ thì tách thêm ở dấu phẩy.
4. **Màn chỉnh sửa:** sóng âm (wavesurfer.js), mỗi câu là 1 vùng kéo thả được; sửa chữ, thêm cách viết tương đương, thêm bản dịch tiếng Việt (có thể để AI dịch nháp rồi người duyệt).
5. Gắn level (tự ước lượng theo danh sách từ CEFR + tốc độ nói, admin chỉnh lại) → Xuất bản.

### 3.8 Nguồn nội dung hợp pháp
- Tự thu âm với người bản xứ (thuê freelancer), hoặc **TTS chất lượng cao** nhiều giọng (Mỹ/Anh/Úc) cho bài cơ bản: rẻ, nhanh, không vướng bản quyền.
- Tài liệu public domain (LibriVox, Project Gutenberg), Creative Commons (ghi nguồn đúng giấy phép).
- Video YouTube: **chỉ nhúng** bằng IFrame API, transcript tự viết.
- **Không** dùng audio đề thi IELTS/TOEIC/TOEFL (có bản quyền). Thay bằng bài "mô phỏng định dạng" tự soạn.

---

### 3.9 Kiến trúc đa ngôn ngữ

**Ba chiều ngôn ngữ, tách riêng từ đầu.** Mọi bảng, API và màn hình đều phải biết đang nói về chiều nào:

| Chiều | Ví dụ | Lưu ở | Ảnh hưởng |
|---|---|---|---|
| Ngôn ngữ giao diện (`ui_locale`) | vi, en, ja, es | `users.ui_locale`, URL | Chữ trên nút, menu, email, định dạng ngày và số |
| Ngôn ngữ đang học (`target_lang`) | en, ja, zh-Hans, fr | `lessons.target_lang`, `user_languages` | Nội dung, cách chấm, cách tách câu, font, cấp độ |
| Ngôn ngữ bản dịch (`native_lang`) | vi, ko, pt-BR | `users.native_lang` | Bản dịch câu, giải thích lỗi, quiz từ vựng |

Ví dụ: người Việt học tiếng Nhật thấy giao diện tiếng Việt và bản dịch tiếng Việt. Người Nhật học tiếng Anh thấy giao diện tiếng Nhật và bản dịch tiếng Nhật. **Cùng một bài, cùng một kho câu**, chỉ khác bảng bản dịch.

**Cấu trúc URL** (tốt cho SEO từng thị trường):
```
/{ui_locale}/learn/{target_lang}/{topic-slug}/{lesson-slug}
/vi/learn/en/short-stories/first-snowfall      người Việt học tiếng Anh
/ja/learn/en/short-stories/first-snowfall      người Nhật học cùng bài đó
/vi/learn/ja/daily-life/at-the-konbini          người Việt học tiếng Nhật
```
Mỗi trang có thẻ `hreflang` trỏ sang các bản giao diện khác; `sitemap.xml` chia theo locale.

**Bộ ngôn ngữ (LanguagePack) cho phần chấm.** Lõi chấm (so khớp, căn chỉnh, lộ dần đáp án) không biết gì về ngôn ngữ. Mọi khác biệt nằm trong pack:

```ts
interface LanguagePack {
  code: string;                       // 'en', 'ja', 'zh-Hans'…
  unit: 'word' | 'char';              // tiếng Anh chấm theo từ; Nhật, Trung chấm theo ký tự
  normalize(s: string): string;       // chữ thường, bỏ dấu câu, NFKC (full-width → half-width)…
  tokenize(s: string): string[];      // tách theo khoảng trắng hoặc theo ký tự / Intl.Segmenter
  equivalents(a: string, b: string): boolean; // viết tắt, số ↔ chữ, kana ↔ kanji, giản thể ↔ phồn thể…
  near(a: string, b: string): boolean;        // gõ sai nhẹ: thiếu dấu (é → e), sai 1 ký tự, sai jamo (Hàn)
  splitSentences(text: string): string[];     // '.?!' hoặc '。！？'
  numberWords?(n: number): string[];          // 15 → ['fifteen'] | ['十五', 'じゅうご']
}
```

| Nhóm ngôn ngữ | Điểm khác cần xử lý |
|---|---|
| Tiếng Anh | Viết tắt, số ↔ chữ, Anh-Anh ↔ Anh-Mỹ (đã làm ở MVP) |
| Latinh có dấu (Pháp, Tây Ban Nha, Đức, Bồ Đào Nha, Việt) | Chế độ dễ: thiếu dấu thì “gần đúng”; ß ↔ ss, ä ↔ ae; thanh gõ nhanh ký tự có dấu |
| Nhật | Chấm theo ký tự; chấp nhận gõ kana thay cho kanji (dựa vào cột `reading`); hiện furigana bằng `<ruby>` |
| Trung | Chấm theo ký tự; chấp nhận giản thể ↔ phồn thể; tuỳ chọn gõ pinyin; hiện pinyin |
| Hàn | Tách theo khoảng trắng nhưng “gần đúng” tính theo jamo (ㄱ, ㅏ…) |
| Ả Rập, Do Thái (sau này) | Giao diện phải phải-sang-trái: dùng thuộc tính CSS logic (`margin-inline-start`) ngay từ đầu |

**Nhập liệu.** Hỗ trợ bộ gõ IME (Nhật, Trung, Hàn, cả Telex tiếng Việt): không chấm và không nhận Enter khi đang soạn chữ (`compositionstart` → `compositionend`). Phím tắt mặc định tránh các phím mà IME dùng.

**Cấp độ theo từng ngôn ngữ.** CEFR (A1–C2) cho tiếng châu Âu, JLPT (N5–N1) cho tiếng Nhật, HSK (1–9) cho tiếng Trung, TOPIK (1–6) cho tiếng Hàn. Thêm cột `level_rank` 1–6 để lọc và gợi ý chung giữa các ngôn ngữ.

**Tách câu và giọng đọc.** WhisperX nhận tham số ngôn ngữ; mỗi ngôn ngữ có mô hình căn chỉnh và quy tắc tách câu riêng. TTS và chấm phát âm chọn giọng theo `accent` (en-US, en-GB, ja-JP…).

**Font.** Dùng họ Noto theo hệ chữ (Noto Sans JP/SC/KR/Arabic), chỉ tải khi trang có chữ đó.

**Dịch giao diện.** Mọi chuỗi giao diện nằm trong file thông điệp ICU (next-intl), không viết thẳng trong code. Dịch qua Tolgee hoặc Crowdin: AI dịch nháp, người bản xứ duyệt. CI chặn khi thiếu key ở ngôn ngữ mặc định.

**Phạm vi theo giai đoạn:**
- MVP: kiến trúc đủ 3 chiều; giao diện vi + en; chỉ học tiếng Anh; bản dịch tiếng Việt.
- v3: thêm 1 ngôn ngữ Latinh có dấu (Tây Ban Nha hoặc Pháp) và 1 ngôn ngữ CJK (Nhật hoặc Trung); giao diện thêm 3–5 ngôn ngữ; nội dung cho từng ngôn ngữ do người bản xứ duyệt.

---

## 4. Lộ trình triển khai

| Tuần | Việc | Kết quả |
|---|---|---|
| 0 | Thiết kế Figma: 6 màn chính (Trang chủ, Chủ đề, Danh sách bài, **Chép chính tả**, Tổng kết, Cài đặt), test nhanh với 5 người học | Prototype bấm thử được |
| 1 | Khởi tạo dự án Next.js, Supabase, Drizzle, CI, design tokens, layout | Skeleton deploy được lên Vercel |
| 2 | **Hàm chấm + unit test**, player phát theo câu, màn chép chính tả (dùng dữ liệu giả) | Luyện được 1 bài mẫu |
| 3 | Phím tắt, cài đặt, mobile, accessibility, chế độ khách (localStorage) | Màn lõi hoàn chỉnh |
| 4 | Auth, lưu tiến độ, gộp tiến độ khách, trang chủ đề / danh sách bài, "Học tiếp" | Có người dùng thật |
| 5 | Worker WhisperX + trang admin chỉnh sửa câu | Tự tạo nội dung |
| 6 | Nhập 30–50 bài A1–B1, SEO, Sentry/PostHog, kiểm thử Playwright → **ra mắt MVP** | Beta với 50–100 người |
| 7–10 | v1.1: sổ lỗi, ôn tập FSRS, streak, XP, kiểm tra trình độ, PWA | |
| 11–16 | v2: shadowing chấm điểm, tự tạo bài, AI giải thích lỗi, quiz từ vựng, lớp học, gói Pro | |
| sau v2 | v3: ngôn ngữ học thứ hai (Latinh có dấu) và thứ ba (CJK), giao diện thêm 3–5 ngôn ngữ | Học được 3 ngôn ngữ |

> Bảng tuần ở trên là ước lượng sơ bộ ban đầu. Lịch chi tiết theo ngày, có tính cả kiểm thử và dự phòng, nằm trong artifact kế hoạch dự án.

**Nhân sự tối thiểu:** 1 dev full-stack (biết thêm chút Python cho worker) + 1 người làm nội dung bán thời gian + thuê designer khoảng 1–2 tuần cho giai đoạn đầu.

---

## 5. Đo lường thành công

| Chỉ số | Mục tiêu MVP |
|---|---|
| Khách mới hoàn thành ≥ 1 câu | ≥ 70% |
| Hoàn thành trọn 1 bài trong lần đầu | ≥ 35% |
| Quay lại sau 1 ngày (D1) / 7 ngày (D7) | ≥ 30% / ≥ 15% |
| Thời gian học trung bình / ngày (người dùng hoạt động) | ≥ 12 phút |
| Tỉ lệ "Xem đáp án" mỗi câu | 10–25% (cao hơn nghĩa là bài quá khó so với level) |

Theo dõi bằng PostHog: funnel `vào bài → câu 1 đúng → 50% bài → xong bài → bài thứ 2`.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Bản quyền nội dung | Chỉ dùng nguồn ở mục 3.8; có quy trình gỡ nội dung theo yêu cầu (DMCA) |
| Mốc thời gian câu lệch → mất âm đầu/cuối | Đệm ±150ms, cho admin và người dùng báo "câu bị cắt" |
| Chấm quá khắt khe làm người học nản | Bảng tương đương + chế độ "dễ" (bỏ qua dấu, bỏ qua mạo từ) |
| Bàn phím điện thoại tự sửa chính tả | Tắt autocorrect trên ô nhập (mục 2.7) |
| Chi phí GPU cho Whisper | Chỉ chạy khi tạo bài (không chạy mỗi lượt học); dùng GPU serverless tính tiền theo giây |
| Safari iOS không cho tự phát audio | Bấm ▶ lần đầu để "mở khoá" audio, sau đó các câu tự phát |

---

## 7. Bước tiếp theo đề xuất
1. Chốt tên, màu, đối tượng ưu tiên (người mất gốc hay người luyện thi?).
2. Làm **prototype bấm thử được** cho màn chép chính tả (HTML/React, 1 bài mẫu) để thử cảm giác chấm điểm trước khi làm backend.
3. Khởi tạo repo theo stack ở mục 3.1, viết hàm chấm + test trước tiên.
