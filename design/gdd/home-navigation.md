# Màn hình chính & điều hướng

> **Status**: Approved (review 2026-12-08)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-10
> **Last Verified**: 2026-12-08
> **Implements Pillar**: Pillar 3 (Lộ trình là xương sống); nối vòng một buổi học (bài học → ván có thầy kèm → phân tích sau ván)

## Summary

Màn hình chính & điều hướng là cửa vào và nơi duy nhất chuyển màn của ứng dụng: một nút lớn gợi
ý bước kế tiếp theo vòng một buổi học (học tiếp, thử một ván có thầy kèm, xem lại ván vừa rồi),
danh sách bài theo bậc và lối "Đấu với AI". Hệ hỏi Kiểm tra thành thạo để biết bài nào mở, nối
bài học, ván đấu và phân tích thành một vòng, và không dùng chuỗi ngày, điểm số hay phần thưởng.

> **Quick reference** — Layer: `Presentation` · Priority: `MVP` · Key deps: `Kiểm tra thành thạo, Giáo trình, Trình chạy bài học, Đấu với AI, i18n (mềm: Lưu dữ liệu trên máy, Phân tích sau ván, Nhật ký lỗi)`

## Overview

Màn hình chính & điều hướng là cửa vào của ứng dụng và lớp nối các màn hình với nhau. Mỗi lần mở
ứng dụng, Màn hình chính trả lời "hôm nay học gì": một **nút chính lớn gợi ý bước kế tiếp** theo
vòng một buổi học của concept: thường là "Học tiếp" (bài kế tiếp theo lộ trình); sau khi học xong
một bài, gợi ý "Thử một ván có thầy kèm"; sau một ván có phân tích, gợi ý "Xem lại ván vừa rồi".
Các lối khác luôn có nhưng nhỏ hơn: danh sách bài theo bậc với trạng thái khóa / mở / đạt, "Đấu
với AI", và "Xuất dữ liệu" cho người phụ trách đo kiểm chứng. Về dữ liệu, hệ hỏi Kiểm tra thành
thạo (bài nào mở, bài nào kế tiếp), Phân tích sau ván (có phân tích không), Đấu với AI và Lưu
trên máy (trạng thái); hệ mở phiên Trình chạy bài học hay màn Đấu với AI và nhận sự kiện kết thúc
để đưa người học về đúng chỗ. Hệ **không** tự quyết bài nào được mở; nó chỉ hỏi Kiểm tra thành
thạo. Về cảm nhận: người học mở ứng dụng là biết ngay việc tiếp theo và thấy con đường mình đã
đi, không có chuỗi ngày, điểm thưởng hay lời "phạt" (anti-pillar). Thiếu hệ này, các mảnh của
MVP không nối thành một buổi học: người học phải tự tìm bài, và vòng "bài → ván → phân tích →
bài" (Pillar 2, 3) bị đứt.

*→ becomes an ADR: cách định tuyến màn hình (URL hay không) và nút Back của trình duyệt.*

## Detailed Design

### Core Rules

**Khởi động**

1. Khi ứng dụng mở, hệ hiện **màn chờ trung tính** (logo, không danh sách bài) đến khi Lưu trên
   máy mở kho xong và Kiểm tra thành thạo đọc xong bản ghi, rồi mới hiện Màn hình chính; không
   bao giờ hiện danh sách bài trước khi có tiến độ thật. Kho `other-tab` → hiện màn chặn của Lưu
   trên máy thay mọi màn. Kho `unavailable` → vẫn vào Màn hình chính, kèm dòng báo nhẹ.
2. Stockfish đang tải **không** chặn Màn hình chính.

**Nút chính: gợi ý bước kế**

3. Hệ giữ trong bộ nhớ `lastActivity` ∈ {`none`, `lesson`, `game`, `analysis`}, chỉ trong phiên
   (tải lại → `none`): `lesson` khi Trình chạy phát `practice-complete`, hoặc `check-complete` mà `check-graded` của
   lần đó là `pass`; `check-graded` `fail` hay `ungraded` → `none`, để nút chính rơi về dòng 3
   ("Học tiếp", mở luyện tập), khớp lời khuyên "Luyện lại rồi thử lại" (cross-review 2026-12-10, P4-01);
   `game` khi Đấu với AI phát `game-ended`; `analysis` khi màn phân tích được mở (từ bất cứ lối
   nào).
4. **Nút chính** chọn theo thứ tự, dòng đầu tiên thỏa:
   1. `lastActivity = game` **và** `hasAnalysis()` → "Xem lại ván vừa rồi";
   2. `lastActivity = lesson` **và** Stockfish không `failed` → "Thử một ván có thầy kèm";
   3. `nextLesson()` = X: nếu `canTakeCheck(X)` và X chưa đạt → "Làm bài kiểm tra: ‹tên X›";
      ngược lại → "Học tiếp: ‹tên X›";
   4. `nextLesson()` rỗng (đã đạt hết) → "Đấu với AI", kèm dòng "Bạn đã học hết các bài hiện có."

   Tính lại mỗi lần về Màn hình chính.
5. Hành động: "Xem lại ván vừa rồi" mở màn Phân tích sau ván; "Thử một ván có thầy kèm" mở màn
   thiết lập ván của Đấu với AI với chế độ **có thầy kèm chọn sẵn** (người học vẫn tự chọn màu và
   mức); "Học tiếp" mở phiên `practice` của X; "Làm bài kiểm tra" mở phiên `check` của X; "Đấu với
   AI" mở màn thiết lập không chọn sẵn chế độ.

**Các lối phụ**

6. **Danh sách bài theo bậc.** Mỗi bài hiện tên và trạng thái `locked` / `open` / `check-ready` /
   `passed` bằng chữ **và** biểu tượng (Kiểm tra thành thạo, UI Requirements). Bấm:
   - `open` (chưa luyện, hoặc vừa trượt kiểm tra): mở phiên `practice` ngay;
   - `check-ready` hoặc `passed`: hiện hai nút "Luyện tập" và "Làm bài kiểm tra" (nút kiểm tra chỉ
     bấm được khi `canTakeCheck`);
   - `locked`: hiện dòng "Đạt bài trước để mở bài này", không mở gì.

   Trước khi mở phiên, hệ luôn hỏi `canPractice` / `canTakeCheck` (Kiểm tra thành thạo quy tắc 7).
7. **"Đấu với AI"** là lối phụ luôn có. Stockfish `failed` → nút khóa kèm lời giải thích (chữ do
   Đấu với AI cung cấp); `loading` → vẫn bấm được (Đấu với AI cho bắt đầu khi đang tải).
8. **"Dành cho người phụ trách"**: liên kết chữ nhỏ ở cuối Màn hình chính, mở một màn riêng có nút
   "Xuất dữ liệu" (Nhật ký lỗi) và một dòng giải thích. MVP không có mật khẩu.
9. **Dòng báo nhẹ** của Lưu trên máy nằm ngay dưới đầu Màn hình chính, chỉ ở màn này.

**Điều hướng giữa các màn**

10. Hệ là **nơi duy nhất chuyển màn**; các hệ khác phát sự kiện hoặc yêu cầu, hệ quyết màn kế
    (bảng States):
    - Trình chạy kết thúc `complete`: người học bấm "Làm bài kiểm tra" trên màn tổng kết
      `practice` → hệ mở phiên `check` mới cho cùng bài; rời đi → Màn hình chính. `abandoned` →
      Màn hình chính.
    - Đấu với AI: màn kết quả ván có "Xem phân tích" (mở màn phân tích) và nút rời đi (Màn hình
      chính).
    - Phân tích sau ván yêu cầu mở bài `lessonId` → hệ hỏi `canPractice(lessonId)`: đúng → mở phiên
      `practice` và trả `opened`; sai → không mở, ghi log và trả `refused` (Phân tích sau ván vốn
      chỉ hiện tên cho bài khóa; khi nhận `refused` nó hiện "Chưa mở được bài này"; cross-review 2026-12-10, P4-13). Rời
      màn phân tích → Màn hình chính.
11. **Nút Back của trình duyệt** làm đúng như nút rời đi của màn hiện tại, kể cả hộp xác nhận nếu
    màn đó có (ví dụ rời ván đấu). Ở Màn hình chính, Back rời ứng dụng như hành vi bình thường của
    trình duyệt. Cơ chế thuộc ADR.
12. **Mỗi lúc một màn chính.** Hệ không mở bài học khi đang có ván đấu và ngược lại; muốn chuyển,
    người học rời màn hiện tại theo cách của màn đó.

**Phạm vi**

13. **Hệ này không làm:** không quyết mở khóa; không lưu gì (`lastActivity` chỉ trong bộ nhớ);
    không hồ sơ học viên, cài đặt (ngoại lệ: nút loa của Âm thanh phản hồi), đổi ngôn ngữ hay nút xóa dữ liệu ở MVP; không chuỗi ngày, điểm
    số hay phần thưởng; không hiện số liệu đo kiểm chứng; không bản đồ thành thạo hay mục ôn tập
    (Vertical Slice).

### States and Transitions

| Màn | Vào khi | Ra |
|---|---|---|
| `loading` | Ứng dụng mở | `home` khi kho mở xong và tiến độ đã đọc; `blocked` khi kho `other-tab` |
| `blocked` | Kho `other-tab` | Không đổi trong phiên (tải lại trang) |
| `home` | Mặc định; khi rời mọi màn khác | `lesson`, `game`, `analysis`, `coach` |
| `lesson` | Mở phiên Trình chạy (`practice` / `check`) | `lesson` (phiên `check` mới sau tổng kết `practice`); `home` |
| `game` | Màn thiết lập, ván, kết quả của Đấu với AI | `analysis` ("Xem phân tích"); `home` |
| `analysis` | Từ nút chính hoặc màn kết quả ván | `lesson` (mở bài, nếu `canPractice`); `home` |
| `coach` | Liên kết "Dành cho người phụ trách" | `home` |

### Interactions with Other Systems

| Hệ | Chiều | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Kiểm tra thành thạo | vào | `getLessonState`, `canPractice`, `canTakeCheck`, `nextLesson` | Kiểm tra thành thạo |
| Giáo trình | vào | Lộ trình (bậc, bài `published`, thứ tự, khóa tên bài) để dựng danh sách | Giáo trình |
| Trình chạy bài học | ra / vào | Ra: mở phiên (`lessonId`, `mode`). Vào: `practice-complete`, `check-complete`, `abandoned`, "Làm bài kiểm tra", rời màn tổng kết | Trình chạy bài học |
| Đấu với AI | ra / vào | Ra: mở màn thiết lập kèm chế độ chọn sẵn (`coached` hoặc không). Vào: trạng thái engine, `game-ended`, `scan-finished` (cross-review 2026-12-08, C-06), "Xem phân tích", rời đi | Đấu với AI (chế độ chọn sẵn: `ai-opponent.md` Core Rule 1) |
| Phân tích sau ván | ra / vào | Vào: `hasAnalysis()`, yêu cầu mở bài `lessonId`, rời đi. Ra: mở màn phân tích; kết quả yêu cầu mở bài `opened` / `refused` | Phân tích sau ván (`post-game-analysis.md` quy tắc 2, 6; OQ 6 đã trả lời) |
| Nhật ký lỗi & đo kiểm chứng | ra | Thao tác "Xuất dữ liệu" ở màn `coach` | Nhật ký lỗi |
| Lưu dữ liệu trên máy | vào | `status()`, cờ `read-only`; màn chặn `other-tab` | Lưu trên máy |
| i18n | vào | Khóa `home.*` | i18n |
| Âm thanh phản hồi (`feedback-audio.md`) | vào | Nút loa ở góc Màn hình chính (tắt / bật tiếng); Màn hình chính không phát âm thanh | Âm thanh phản hồi (nút), Màn hình chính (vị trí) |

**→ becomes an ADR:** định tuyến màn hình, nút Back và URL.

*`game-designer`, `ux-designer`, `ui-programmer`, `art-director` và `technical-artist` không được
tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## Edge Cases

*Formulas không có: chọn nút chính là thứ tự ưu tiên logic, không có giá trị số để tinh chỉnh.*

**Nút chính**

- **If lộ trình rỗng** (Giáo trình không có bài `published`): không dùng dòng "đã học hết"; hiện
  "Chưa có bài học nào", nút chính "Đấu với AI". Phân biệt với đạt hết bằng số bài của lộ trình
  bằng 0.
- **If đã đạt hết và Stockfish `failed`**: nút chính "Đấu với AI" khóa kèm lời giải thích; dòng
  "Bạn đã học hết các bài hiện có" vẫn hiện.
- **If ván vừa xong nhưng quét chưa xong** (`hasAnalysis()` false): bỏ dòng 1, rơi xuống dòng 3
  ("Học tiếp"). Khi `scan-finished` đến lúc Màn hình chính đang hiện, hệ tính lại nút chính ngay.
- **If phân tích đã xem nhưng còn** (`lastActivity = analysis`, `hasAnalysis()` đúng): nút chính
  theo dòng 3; thêm **liên kết phụ** "Xem lại ván vừa rồi" hiện mỗi khi `hasAnalysis()` đúng, để
  quay lại được (Phân tích sau ván cần lối vào lại).
- **If Stockfish chuyển `failed` lúc Màn hình chính đang hiện**: tính lại nút chính, khóa nút
  "Đấu với AI".

**Mở phiên**

- **If `canPractice` / `canTakeCheck` trả false lúc bấm** (trạng thái vừa đổi): không mở, ghi
  log, tính lại Màn hình chính.
- **If người học bấm nút chính hai lần liên tiếp**: chỉ mở một lần; bỏ qua thao tác trong lúc
  đang chuyển màn.
- **If Phân tích sau ván yêu cầu mở một bài `check-ready`**: mở `practice` (luyện lại luôn được
  khi bài đang mở).
- **If tải lại trang giữa bài học hoặc ván đấu**: `lastActivity` về `none`; Trình chạy và Đấu với
  AI không khôi phục phần dở (MVP); người học về Màn hình chính với tiến độ đã lưu.

**Hiển thị**

- **If tên bài thiếu khóa i18n** (production trả rỗng): dòng đó vẫn hiện với chữ dự phòng "Bài
  ‹n›" (khóa `home.lesson.fallback`, tham số `n` = thứ tự bài); ẩn dòng thì mất lối vào bài.
- **If kho chuyển `degraded` giữa phiên**: dòng báo nhẹ hiện ở lần hiện Màn hình chính kế tiếp.
- **If màn hình hẹp hoặc máy tính bảng xoay dọc**: bố cục thuộc UX spec (**NOT SOURCEABLE**). Yêu
  cầu cứng: nút chính và danh sách bài dùng được mà không cuộn ngang.

## Dependencies

**Hệ này phụ thuộc:**

| Hệ | Mức | Dùng gì |
|---|---|---|
| Kiểm tra thành thạo & mở khóa | **Cứng** | `getLessonState`, `canPractice`, `canTakeCheck`, `nextLesson` |
| Giáo trình & dữ liệu bài học | **Cứng** | Lộ trình, tên bài |
| Trình chạy bài học | **Cứng** | Mở phiên (`lessonId`, `mode`), sự kiện kết thúc |
| Đấu với AI | **Cứng** | Màn thiết lập (kèm chế độ chọn sẵn), ván, kết quả; trạng thái engine; `game-ended`, `scan-finished` |
| Lưu dữ liệu trên máy | Mềm | Chờ kho mở xong; `status()`, cờ `read-only`, màn chặn `other-tab` (khớp `local-storage.md` Dependencies; cross-review 2026-12-08, C-09) |
| i18n | **Cứng** | Khóa `home.*` |
| Phân tích sau ván | Mềm | `hasAnalysis()`, yêu cầu mở bài. Thiếu thì chỉ vào phân tích từ màn kết quả ván |
| Nhật ký lỗi & đo kiểm chứng | Mềm | "Xuất dữ liệu" ở màn `coach`. Thiếu thì ẩn màn `coach` |

**Hệ phụ thuộc vào hệ này** (cross-review 2026-12-08, C-09):

| Hệ | Mức | Dùng gì |
|---|---|---|
| Âm thanh phản hồi (`feedback-audio.md`) | Mềm | Chỗ đặt nút loa (tắt / bật tiếng). Thiếu thì chỉ tắt tiếng được ở màn có bàn cờ |
| Phân tích sau ván (`post-game-analysis.md`) | Mềm | Điều hướng tới bài học (yêu cầu mở bài `lessonId`); lối vào lại từ `hasAnalysis()`. Thiếu thì chỉ vào được từ màn kết quả ván |
| Lưu dữ liệu trên máy (`local-storage.md`) | Mềm | Chỗ đặt dòng báo nhẹ; màn chặn `other-tab`. Thiếu thì kho vẫn chạy, người học không thấy cảnh báo |
| Nhật ký lỗi & đo kiểm chứng (`mistake-log.md`) | Mềm | Lối vào thao tác "Xuất dữ liệu" (màn `coach`) |

Tầng sau: Bản đồ thành thạo (VS), Ôn tập ngắt quãng (VS), Bài xếp lớp (FV) thêm lối vào từ Màn
hình chính.

**Không phụ thuộc:** Luật cờ, Bàn cờ tương tác, Tích hợp Stockfish (chỉ đọc trạng thái engine qua
Đấu với AI), Phát hiện chủ đề lỗi, Xem hậu quả & tua lại, Âm thanh phản hồi (chỉ đặt nút loa;
Màn hình chính không phát âm thanh, `feedback-audio.md` quy tắc 6).

## Visual/Audio Requirements

- Theo hướng "Sơ đồ sách giáo khoa" của concept (đề xuất; chưa có art bible): nền trung tính,
  ấm, tương phản cao. **Màu chỉ mang nghĩa**: `passed` có thể xanh lá kèm dấu tích; `locked` xám
  kèm biểu tượng khóa; `open` và `check-ready` trung tính, phân biệt bằng chữ và biểu tượng. Không
  trạng thái nào chỉ dựa vào màu (người mù màu).
- Nút chính lớn nhất màn, một màu nhấn duy nhất; lối phụ kiểu nút thường; "Dành cho người phụ
  trách" là chữ nhỏ.
- **Không âm thanh** ở Màn hình chính và khi chuyển màn, kể cả khi bấm nút loa. **Không** pháo hoa, sao, huy hiệu hay
  hiệu ứng thưởng (anti-pillar). Khi đạt bài, Màn hình chính chỉ đổi trạng thái; lời khen nhẹ
  thuộc màn tổng kết của Trình chạy.
- Chuyển màn đơn giản, không hoạt cảnh dài ("animation không giúp hiểu → nhanh hoặc bỏ"); thời
  lượng cụ thể thuộc UX spec.

*`art-director` không được tham vấn — Lean mode (Màn hình chính không phải nơi người học đọc phản
hồi hình ảnh để chơi). Xem lại thủ công trước khi vào production.*

## Game Feel

- **Mục tiêu:** mở ứng dụng là vào việc bằng **một lần bấm** (nút chính), không phải đọc danh
  sách hay chọn menu.
- Bấm có phản hồi ngay: nút đổi trạng thái nhấn; khi đang mở phiên, nút khóa (chống bấm hai lần).
  Con số độ trễ cho phép **NOT SOURCEABLE**; playtest với trẻ trên máy tính bảng CLB.
- Không hộp thoại nào chắn đường vào việc chính; hộp xác nhận chỉ khi rời ván đấu (Đấu với AI).
- **Playtest:** ít nhất 4/5 trẻ chưa dùng ứng dụng tự vào được bài học đầu tiên mà không hỏi (ước
  lượng, chỉnh sau).

## UI Requirements

- Bảy màn ở States. `home`: đầu màn, dòng báo nhẹ (khi có), nút chính, liên kết phụ "Xem lại ván
  vừa rồi" (khi có), danh sách bài theo bậc, nút "Đấu với AI", liên kết "Dành cho người phụ trách", nút loa ở góc
  (`feedback-audio.md` UI Requirements).
- `coach`: một dòng giải thích ("Dùng khi CLB thu dữ liệu đo") và nút "Xuất dữ liệu".
- Mọi chữ dùng khóa `home.*` qua i18n; câu ngắn, hợp với trẻ.
- Dùng được bằng cảm ứng, chuột và bàn phím; kích thước vùng chạm **NOT SOURCEABLE**.
- **UX flag:** chạy `/ux-design` cho Màn hình chính; spec gộp dòng báo nhẹ và màn chặn của Lưu
  trên máy, và thao tác xuất của Nhật ký lỗi.

## Cross-References

| GDD | Tham chiếu | Ở đâu trong GDD này |
|---|---|---|
| `mastery-check.md` | Quy tắc 7–10 (`canPractice`, `canTakeCheck`, `getLessonState`, `nextLesson`); UI Requirements (trạng thái có chữ và biểu tượng, "đã học hết") | Quy tắc 4, 6; Edge Cases |
| `lesson-runner.md` | Mở phiên, `complete` / `abandoned`, nút "Làm bài kiểm tra" | Quy tắc 5, 10 |
| `ai-opponent.md` | Lối vào, trạng thái engine, màn kết quả "Xem phân tích", xác nhận rời ván | Quy tắc 5, 7, 10, 11 |
| `post-game-analysis.md` | `hasAnalysis()`, yêu cầu mở bài, OQ 6 | Quy tắc 4, 10; Edge Cases |
| `mistake-log.md` | Quy tắc 9 (xuất dữ liệu; vị trí do Màn hình chính quyết) | Quy tắc 8 |
| `local-storage.md` | Quy tắc 8, 10 (màn chặn, dòng báo); Game Feel (không thoáng hiện "mọi bài khóa") | Quy tắc 1, 9 |
| `i18n.md` | Tiền tố `home.`; thiếu khóa lúc chạy | Edge Cases (chữ dự phòng) |
| `curriculum.md` | Lộ trình, bài `published` | Quy tắc 6 |
| `game-concept.md` | Vòng một buổi học, anti-pillar, Visual Identity Anchor | Overview; Visual/Audio |

## Acceptance Criteria

Nhãn: **[Unit]** Vitest với Kiểm tra thành thạo, Phân tích sau ván, Đấu với AI, Lưu trên máy giả;
**[Int]** Playwright; **[UI]** ảnh chụp ở `production/qa/evidence/`. Không có công thức (Formulas
không có), nên tiêu chí lấy từ Detailed Design và Edge Cases.

**Khởi động (quy tắc 1–2)**

1. **[Unit]** **GIVEN** kho `opening`, **THEN** màn là `loading`, không có danh sách bài; **WHEN** kho `ready` và tiến độ đã đọc, **THEN** màn là `home`.
2. **[Unit]** **GIVEN** kho `other-tab`, **THEN** màn là `blocked`; mọi yêu cầu mở màn khác bị bỏ qua.
3. **[Int]** **GIVEN** kho có bài 1 `passed`, **WHEN** tải lại trang và quay video 2 giây đầu, **THEN** không khung hình nào hiện bài 1 ở `locked`.
4. **[Unit]** **GIVEN** Stockfish `loading`, **THEN** Màn hình chính hiện bình thường và "Đấu với AI" bấm được.

**Nút chính (quy tắc 3–5)**

5. **[Unit]** **GIVEN** `lastActivity = none`, `nextLesson()` = X `open`, **THEN** nút chính "Học tiếp: ‹X›"; bấm mở phiên `practice` của X.
6. **[Unit]** **GIVEN** X `check-ready`, **THEN** nút chính "Làm bài kiểm tra: ‹X›", mở `check`.
7. **[Unit]** **GIVEN** vừa nhận `practice-complete`, **WHEN** về Màn hình chính, **THEN** nút chính "Thử một ván có thầy kèm"; bấm mở màn thiết lập Đấu với AI với chế độ chọn sẵn `coached`. **GIVEN** Stockfish `failed`, **THEN** nút chính là "Học tiếp" / "Làm bài kiểm tra".
8. **[Unit]** **GIVEN** vừa nhận `game-ended` và `hasAnalysis()` đúng, **THEN** nút chính "Xem lại ván vừa rồi"; **WHEN** đã mở màn phân tích rồi quay về, **THEN** nút chính theo dòng 3 và có liên kết phụ "Xem lại ván vừa rồi".
9. **[Unit]** **GIVEN** `game-ended` nhưng `hasAnalysis()` false, **THEN** nút chính theo dòng 3; **WHEN** `scan-finished` đến lúc Màn hình chính đang hiện, **THEN** nút chính đổi thành "Xem lại ván vừa rồi" mà không cần rời màn.
10. **[Unit]** **GIVEN** `nextLesson()` rỗng, lộ trình 6 bài, **THEN** nút chính "Đấu với AI" kèm "Bạn đã học hết các bài hiện có"; **GIVEN** lộ trình 0 bài, **THEN** hiện "Chưa có bài học nào"; **GIVEN** đạt hết và Stockfish `failed`, **THEN** nút chính khóa kèm lời giải thích.
11. **[Unit]** **GIVEN** `lastActivity = lesson`, **WHEN** khởi tạo lại hệ (tải lại trang), **THEN** `lastActivity = none`.

**Danh sách bài (quy tắc 6)**

12. **[Unit]** Bấm bài `open` → mở `practice`; bài `check-ready` → hai nút, "Làm bài kiểm tra" mở `check`; bài `passed` với `checkReady = false` → hai nút, nút kiểm tra bấm được; bài `locked` → dòng "Đạt bài trước để mở bài này", không mở phiên nào.
13. **[Unit]** **GIVEN** `canPractice` giả trả false đúng lúc bấm, **THEN** không mở phiên, một dòng log, Màn hình chính được tính lại.
14. **[UI]** Danh sách có đủ bốn trạng thái, mỗi trạng thái có chữ và biểu tượng (ảnh).

**Lối phụ, điều hướng (quy tắc 7–12)**

15. **[Unit]** **GIVEN** Stockfish `failed`, **THEN** nút "Đấu với AI" khóa kèm lời giải thích.
16. **[Int]** **WHEN** bấm "Dành cho người phụ trách" rồi "Xuất dữ liệu", **THEN** tệp JSON của Nhật ký lỗi được tải xuống; Màn hình chính không có nút "Xuất dữ liệu" trực tiếp.
17. **[Unit]** Trình chạy `complete` ở `practice` và người học bấm "Làm bài kiểm tra" → mở phiên `check` mới cho cùng bài; `abandoned` → `home`.
18. **[Unit]** Phân tích sau ván yêu cầu mở bài X: X `check-ready` → mở `practice`; X `locked` → không mở, có log, trả `refused`; mở được thì trả `opened`.
19. **[Int]** **GIVEN** đang trong ván đấu, **WHEN** bấm Back của trình duyệt, **THEN** hiện hộp xác nhận rời ván của Đấu với AI; **GIVEN** đang trong bài học, **WHEN** bấm Back, **THEN** phiên kết thúc `abandoned` và về Màn hình chính.
20. **[Unit]** **WHEN** bấm nút chính hai lần trong lúc đang chuyển màn, **THEN** chỉ mở đúng một phiên.
21. **[Unit]** **GIVEN** đang ở màn `game`, **WHEN** có yêu cầu mở bài, **THEN** bị từ chối (trả `refused`), vẫn ở `game`.
22. **[UI]** **GIVEN** kho `degraded`, **THEN** dòng báo nằm dưới đầu Màn hình chính (ảnh); **GIVEN** tên bài thiếu khóa (production), **THEN** dòng bài hiện "Bài ‹n›" (ảnh).

**Phạm vi và liên hệ thống**

23. **[Int]** **GIVEN** bản MVP, **WHEN** duyệt Màn hình chính, **THEN** không có chuỗi ngày, điểm số, phần thưởng, số liệu đo, nút đổi ngôn ngữ hay nút xóa dữ liệu.
24. **[Int]** **GIVEN** các hệ thật, người học mới, **WHEN** theo nút chính: học bài 1 → luyện xong → "Thử một ván có thầy kèm" → chơi đến hết → về Màn hình chính → "Xem lại ván vừa rồi" → về Màn hình chính, **THEN** mỗi bước nút chính đúng quy tắc 4 và bước cuối là "Làm bài kiểm tra: ‹bài 1›" (ảnh mỗi bước).
25. **[Int]** **GIVEN** màn hình 768×1024 và 1366×768 (ví dụ; kích thước thật thuộc UX spec, **NOT SOURCEABLE**), **THEN** nút chính và danh sách bài dùng được không cuộn ngang (ảnh).
26. **[Unit]** (cross-review 2026-12-10, P4-01) **GIVEN** `check-complete` cho X và `check-graded` = `fail`, **WHEN** về Màn hình chính, **THEN** `lastActivity = none` và nút chính "Học tiếp: ‹X›" mở phiên `practice` của X; **GIVEN** `check-graded` = `pass`, **THEN** `lastActivity = lesson` và nút chính "Thử một ván có thầy kèm" (Stockfish không `failed`).

*Giới hạn:* "biết ngay việc tiếp theo" không có AC tự động (playtest, Game Feel); AC 19 phụ thuộc
cơ chế Back do ADR chọn.

## Open Questions

| # | Câu hỏi | Ai quyết | Khi nào |
|---|---|---|---|
| 1 | ADR: định tuyến màn hình, URL, nút Back | ADR | Trước khi code |
| 2 | Lưu `lastActivity` qua phiên để hôm sau vẫn gợi ý đúng bước | Hệ này / Lưu trên máy | Sau playtest MVP |
| 3 | Màn `coach` có cần chặn trẻ (mật khẩu đơn giản) | Người dùng / CLB | Trước đợt đo |
| 4 | Lối vào Bản đồ thành thạo, Ôn tập (VS) thay danh sách bài thế nào | GDD các hệ VS | Vertical Slice |
| 5 | Lời khen khi đạt bài ở màn tổng kết Trình chạy hay ở Màn hình chính (MVP: Trình chạy) | Trình chạy / UX | `/ux-design` |
| 6 | Máy dùng chung: chọn học viên ở Màn hình chính (`local-storage.md` OQ 1) | Người dùng | Trước đợt đo |
