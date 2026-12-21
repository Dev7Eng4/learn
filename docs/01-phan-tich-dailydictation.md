# Phân tích chức năng dailydictation.com

> Khảo sát ngày 21/12/2026: đọc các trang công khai và thử trực tiếp màn luyện nghe (chưa đăng nhập).
> Mục đích: hiểu sản phẩm để làm một web app **cùng thể loại** (luyện nghe chép chính tả). Đây là bản phân tích, không phải bản sao: nội dung, thương hiệu và giao diện của mình phải tự làm.

---

## 1. Tổng quan sản phẩm

| Hạng mục | Mô tả |
|---|---|
| Định vị | Luyện nghe tiếng Anh bằng phương pháp **dictation** (nghe → gõ lại → sửa lỗi → đọc to) |
| Đối tượng | Người học mọi trình độ A1–C2; nhiều người luyện thi TOEIC, IELTS, TOEFL, OET |
| Mô hình thu tiền | Freemium: phần lớn bài miễn phí, một số bài gắn 💎 cần nâng cấp tài khoản, có quảng cáo (Google Ads) |
| Nền tảng | Web (responsive) + app iOS + app Android |
| Quy mô nội dung | Hơn 2.000 bài, chia thành 13 chủ đề |

### Phương pháp 4 bước (trang chủ nhấn mạnh)
1. **Listen**: nghe audio.
2. **Type**: gõ lại những gì nghe được.
3. **Check & correct**: hệ thống so khớp, người học sửa lỗi.
4. **Read out loud**: đọc to câu vừa hoàn thành (shadowing).

---

## 2. Sơ đồ trang (sitemap)

```
/                              Trang chủ: giới thiệu phương pháp, danh sách chủ đề, FAQ
/exercises                     Tất cả chủ đề (card: ảnh, level, số bài, mô tả)
/exercises/{topic}             Danh sách bài trong chủ đề, chia Section (20 bài/section)
/exercises/{topic}/{slug}.{id}/listen-and-type    Màn luyện nghe (màn lõi)
/learn-vocabulary              Quiz từ vựng song ngữ (40 ngôn ngữ dịch)
/top-users                     Bảng xếp hạng 30 người học tích cực nhất trong 7 ngày
/profile/{id}                  Hồ sơ công khai của người dùng
/expressions, /expressions/{n} 100 cụm từ thông dụng (nhúng video YouTube của bên thứ ba)
/english-pronunciation         44 âm tiếng Anh Mỹ (nhúng video bên thứ ba)
/login, /register              Đăng nhập / đăng ký (có Google login)
Footer: Blog, Latest comments, Contact, Terms, Privacy, link app store, Facebook, TikTok
```

---

## 3. Danh mục nội dung (13 chủ đề)

| Chủ đề | Level | Số bài | Dạng |
|---|---|---|---|
| Short Stories | A1–C1 | 289 | Audio |
| Conversations | A1–B1 | 100 | Audio |
| Stories for Kids | A2–B2 | 13 | Video |
| TOEIC Listening | A2–C1 | 600 | Audio |
| IELTS Listening | B1–C1 | 360 | Audio (giọng Anh, Úc) |
| Random Videos (YouTube) | B1–C2 | 181 | Video |
| News | B1–C1 | 219 | Video |
| TED | C1–C2 | 95 | Video |
| TOEFL Listening | B1–C2 | 54 | Audio |
| Medical English (OET) | B1–C2 | 80 | Audio |
| IPA | A1 | 42 | Audio |
| Numbers | A1 | 9 | Audio |
| Spelling Names | A1 | 6 | Audio |

**Cấu trúc 1 bài:** tiêu đề, nhãn "Vocab level" (A1…C2), số "parts" (câu/đoạn, thường 15–30), cờ premium 💎.

---

## 4. Màn lõi: Listen & Type (phân tích chi tiết)

### 4.1 Bố cục
- Breadcrumb: `All topics / Short Stories / 1. First snowfall`
- Tiêu đề bài + nhãn level.
- Banner nhắc đăng nhập: "Chưa đăng nhập, tiến độ sẽ không được lưu".
- 2 tab: **Dictation** | **Full transcript**.
- Thanh điều hướng câu: `← 1 / 21 →`.
- Trình phát audio (play/pause, thanh thời gian, âm lượng) + menu tốc độ.
- Ô nhập "Type what you hear…" có **nút mic** (nhập bằng giọng nói).
- Nút **Check** và **Skip**.
- Mẹo: "Câu khó quá thì cứ xem đáp án rồi đi tiếp."
- Accordion: **Full Audio & Plain Transcript**, **Quick links** (bài kế tiếp).
- Bài dạng video: video YouTube nhúng bên trái, khung chép chính tả bên phải.

### 4.2 Cơ chế chấm (đã thử thực tế)
Nhập `it is snowing` cho câu đáp án bắt đầu bằng "Today…":
- Hiện trạng thái **⚠ Incorrect**.
- **Lộ dần đáp án theo từng từ:** các từ đúng tính từ đầu câu được hiện (màu xanh), phần còn lại che bằng `*` đúng số ký tự (`Today ** ******** *****`), nên người học biết độ dài từng từ.
- **Gạch chân từ sai đầu tiên** ngay trong ô nhập.
- Tuỳ chọn: ☑ *Show answer immediately*, ☐ *Show full answer*.
- Đúng hết thì sang câu tiếp theo.

→ Đây là điểm "ăn tiền" nhất: phản hồi chi tiết từng từ, không chỉ đúng hay sai cả câu.

### 4.3 Tốc độ phát
0.25x · 0.5x · 0.6x · 0.7x · 0.8x · 0.9x · **1x** · 1.1x · 1.2x · 1.3x · 1.4x · 1.5x · 1.75x · 2x

### 4.4 Cài đặt (Settings)
| Cài đặt | Mặc định | Ý nghĩa |
|---|---|---|
| Replay Key | `Ctrl` | Phím nghe lại câu hiện tại |
| Play/Pause Key | `` ` `` (backtick) | Phím phát/dừng |
| Auto Replay | No | Tự phát lại liên tục |
| Seconds between replays | 0.5 | Khoảng nghỉ giữa các lần phát lại |
| Word suggestions (smartphone) | Disabled | Bật/tắt gợi ý bàn phím di động |
| Shortcut Key Tips | Show | Hiện gợi ý phím tắt |

→ Thiết kế **ưu tiên bàn phím**: tay không phải rời bàn phím để bấm chuột.

---

## 5. Các tính năng phụ

### 5.1 Quiz từ vựng (`/learn-vocabulary`)
- Bước 1: chọn **ngôn ngữ mẹ đẻ** (40 ngôn ngữ, có Tiếng Việt, có ô tìm kiếm).
- Bước 2: chọn **level** A1 (4.500+ câu), A2 (6.000+), B1 (6.500+), B2 (22.000+), C1 (24.000+), C2 (7.000+). Ghi chú: "level tự điều chỉnh theo kết quả" (adaptive).
- Câu hỏi: điền vào chỗ trống, 4 lựa chọn, có nút **"I'm not sure"**.
- Sau khi chọn: tô xanh đáp án đúng, hiện **bản dịch cả câu** sang tiếng Việt (từ khoá được tô đậm), mỗi lựa chọn có **nút phát âm 🔊** và có thể mở xem nghĩa.

### 5.2 Gamification và cộng đồng
- **Top users:** xếp hạng theo *thời gian hoạt động* 7 ngày gần nhất (vd "21+ hours"), avatar, link profile.
- **Profile** công khai cho từng người dùng.
- **Bình luận** dưới bài học, có trang "Latest comments".

### 5.3 Nội dung bổ trợ
- English expressions (100 bài), English pronunciation (44 âm): trang tổng hợp, nhúng video YouTube của người khác.
- Blog, các trang "Practice German Listening", "FluentPal" (sản phẩm anh em).

### 5.4 Tài khoản và thu tiền
- Đăng ký / đăng nhập (email và Google).
- Không đăng nhập vẫn luyện được, nhưng **không lưu tiến độ**.
- Bài 💎 hiện thông báo "You must upgrade…" kèm gợi ý bài miễn phí kế tiếp / trước đó.
- Quảng cáo hiển thị ngay trên khung bài học.

---

## 6. Đánh giá

### Điểm mạnh
1. Vòng lặp học rất ngắn và rõ: nghe → gõ → kiểm tra → câu tiếp.
2. Phản hồi theo từng từ, che bằng dấu `*`: vừa gợi ý vừa không lộ hết đáp án.
3. Thao tác bằng phím tắt, chỉnh tốc độ chi tiết: hợp với người luyện nhiều.
4. Kho nội dung lớn, chia theo kỳ thi và level.
5. Dùng ngay không cần đăng ký (ít ma sát ban đầu).

### Điểm yếu / cơ hội làm tốt hơn
| Vấn đề quan sát được | Cơ hội cho sản phẩm mới |
|---|---|
| Giao diện kiểu Bootstrap cũ, quảng cáo chiếm chỗ ngay trên bài học | UI hiện đại, tập trung, không quảng cáo trong lúc làm bài |
| Thanh điều hướng và nội dung bằng tiếng Anh hết | Giao diện tiếng Việt, giải thích lỗi bằng tiếng Việt |
| Không có thống kê lỗi cá nhân (hay sai từ nào, âm nào) | Dashboard lỗi + ôn lại câu sai (spaced repetition) |
| Chưa thấy chấm phát âm cho bước "Read out loud" | Chấm shadowing bằng nhận dạng giọng nói |
| Xếp hạng chỉ theo thời gian online | Streak, mục tiêu ngày, XP theo độ chính xác |
| Không thấy người dùng tự thêm bài được | Cho người dùng tự tạo bài từ file audio của mình (AI tự tách câu) |
| Phụ thuộc video YouTube bên thứ ba | Nội dung có bản quyền rõ ràng (tự thu, TTS, nguồn CC) |

### Lưu ý pháp lý khi làm sản phẩm tương tự
- **Không sao chép** audio, transcript, đề thi (Cambridge IELTS, ETS TOEIC/TOEFL đều có bản quyền), tên hay logo của dailydictation.
- Nguồn nội dung hợp lệ: tự thu âm, TTS chất lượng cao, tài liệu public domain / Creative Commons (ghi nguồn), video YouTube nhúng bằng iframe chính thức (không tải về).
