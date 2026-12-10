# Kiểm tra thành thạo & mở khóa (Mastery Check)

> **Status**: Approved (review 2026-12-08, lần 2)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-08
> **Last Verified**: 2026-12-08
> **Implements Pillar**: 3 — Lộ trình là xương sống

## Summary

Kiểm tra thành thạo & mở khóa quyết định người học đã nắm một bài hay chưa, dựa trên bài
kiểm tra riêng của bài đó (đạt khi đúng ≥ 80% số câu chấm được), và từ đó mở bài kế
theo thứ tự giáo trình. Chưa đạt thì luyện lại rồi thi lại, không giới hạn; đạt rồi thì
không bao giờ mất. Đây là Pillar 3 *Lộ trình là xương sống* ở dạng luật: học theo thứ
tự, qua kiểm tra mới đi tiếp, mà thất bại không mất gì.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Giáo trình, Trình chạy bài học, Lưu dữ liệu trên máy`

## Overview

Kiểm tra thành thạo & mở khóa là hệ **quyết định người học đã nắm một bài hay chưa,
và từ đó bài nào được mở**. Hệ nhận kết quả thô từ Trình chạy bài học (đúng/sai từng
câu của phiên kiểm tra, kết quả các bài tập luyện tập), so với ngưỡng đạt, rồi ghi
tiến độ của từng bài và suy ra trạng thái: khóa, đã mở, đã luyện, đã đạt. Khi một bài đạt, bài kế theo
thứ tự của Giáo trình được mở. Hệ trả lời cho các hệ khác ba câu hỏi: bài này đã mở
chưa (Màn hình chính, Phân tích sau ván), người học đã đạt bài này chưa (Nhật ký lỗi,
Bản đồ thành thạo sau này), và người học đang ở bậc nào (phép tra cứu lỗi → bài của
Giáo trình). Hệ **không** chạy bài tập hay chấm từng nước (Trình chạy bài học), không
chứa nội dung bài (Giáo trình) và không tự cài đặt kho lưu (Lưu dữ liệu trên máy).

Với người học, đây là Pillar 3 *Lộ trình là xương sống*: học theo thứ tự, qua kiểm
tra mới đi tiếp. Nhưng chưa đạt thì không mất gì: luyện lại và kiểm tra lại bao nhiêu
lần cũng được, không có điểm số hay chuỗi ngày để giữ (anti-pillar). Khoảnh khắc người
học cảm nhận là lúc vượt bài kiểm tra và thấy bài sau mở ra: "mình đã hiểu bài này",
không phải "mình đã gom đủ điểm".

## Detailed Design

### Core Rules

**Dữ liệu**

1. **Lộ trình.** Lộ trình là danh sách bài `published` của Giáo trình, xếp theo `order`
   của bậc rồi `order` của bài trong bậc. Bài `draft` và `retired` không nằm trong lộ
   trình. **Bài liền trước** của một bài là bài đứng ngay trước nó trong lộ trình, có
   thể thuộc bậc trước.
2. **Bản ghi tiến độ.** Hệ lưu một bản ghi cho mỗi `lessonId` đã có sự kiện, gồm:
   - `firstPracticedAt`: thời điểm `practice-complete` đầu tiên, hoặc rỗng.
   - `passedAt`: thời điểm đạt lần đầu, hoặc rỗng.
   - `checkReady`: true khi người học đã luyện xong và chưa trượt kể từ đó.

   Chỉ ba trường này được lưu. Trạng thái mở khóa **không lưu**: luôn suy ra theo quy
   tắc 3. Thời điểm lấy từ đồng hồ được tiêm vào, để test được.
3. **Đạt hiệu lực và mở khóa.**
   - Bài `X` **đạt** khi bản ghi của `X` có `passedAt`, hoặc khi một bài `retired` có
     `passedAt` mà `replacedBy` dẫn tới `X` (lần theo chuỗi `replacedBy` tới bài
     `published`).
   - Bài `X` **mở** khi: `X` là bài đầu tiên của lộ trình; hoặc bài liền trước của `X`
     đã đạt; hoặc chính `X` đã đạt.
   - Vì suy ra mỗi lần đọc, tác giả chèn, bỏ hay đổi thứ tự bài không cần quy tắc di
     trú.

**Sự kiện từ Trình chạy bài học**

4. **`practice-complete`.** Bài đang mở thì hệ đặt `checkReady = true`, và đặt
   `firstPracticedAt` nếu đang rỗng. Kết quả từng bài tập (`not-solved`, `unavailable`,
   `wrongTries`) **không** ảnh hưởng: luyện tập để học, kiểm tra mới đo. Bài đang khóa
   thì sự kiện bị bỏ qua và ghi log.
5. **`check-complete`.** Nếu người học được phép kiểm tra (quy tắc 7), hệ chấm theo
   `check_verdict` (Formulas) ra một trong ba kết quả:
   - **`pass`**: đặt `passedAt` nếu đang rỗng. Bài kế trong lộ trình mở theo quy tắc 3.
   - **`fail`**: nếu bài chưa đạt thì đặt `checkReady = false`; người học phải luyện lại
     trước lần kiểm tra sau. Nếu bài đã đạt thì không đổi gì: đạt là vĩnh viễn.
   - **`ungraded`**: không đủ câu chấm được (ví dụ `unavailable`). Không đổi gì;
     `checkReady` giữ nguyên.

   Hệ phát `check-graded` mang `lessonId`, `verdict`, số câu đúng, số câu chấm được,
   `requiredCorrect` (Formulas 2) và `unlockedLessonId`: bài đứng ngay sau `X` trong lộ
   trình nếu nó `locked` trước lần chấm này và `open` sau đó; rỗng nếu không có (đã mở
   sẵn, ví dụ nó đã đạt, hoặc `X` là bài cuối, hoặc kết quả không phải `pass`). Người học không được phép kiểm tra thì sự kiện bị bỏ qua và ghi log.
6. **`abandoned`.** Bỏ qua hoàn toàn. Phiên bỏ dở không phải một lần luyện tập hay một
   lần kiểm tra (`lesson-runner.md` Edge Cases). `version` trong các sự kiện không ảnh
   hưởng việc chấm hay giữ đạt (Giáo trình OQ 1: bài bị sửa vẫn giữ đạt).

**Câu hỏi các hệ khác gửi tới**

7. **Được làm gì.** `canPractice(X)`: X đang mở. `canTakeCheck(X)`: X đang mở **và** (X
   đã đạt **hoặc** `checkReady`). Bài đã đạt kiểm tra lại được mà không cần luyện lại.
   Hệ không tự chặn Trình chạy bài học (Trình chạy không kiểm tra mở khóa); hệ gọi (Màn
   hình chính) hỏi trước khi mở phiên.
8. **Trạng thái bài** `getLessonState(X)`, suy ra theo thứ tự ưu tiên: `passed` ›
   `check-ready` (mở và `checkReady`) › `open` › `locked`.
9. **Bậc hiện tại `L`**: bậc của bài đang mở đứng xa nhất trong lộ trình. Người học mới:
   `L` = bậc của bài đầu tiên. Giáo trình dùng `L` để tra cứu lỗi → bài (Core Rule 5).
10. **Bài kế tiếp** `nextLesson()`: bài đầu tiên trong lộ trình đang mở mà chưa đạt;
    rỗng nếu đã đạt hết. Màn hình chính dùng cho "Học tiếp".
11. **Mốc đã học** `learnedTimestamps(X)`: `firstPracticedAt` và `passedAt` của bài hiệu
    lực (tính cả bài `retired` thay thế). Mỗi mốc lấy thời điểm **sớm hơn** giữa bản ghi
    của `X` và của các bài `retired` lần theo `replacedBy` tới `X`, bỏ qua mốc rỗng. Đây là
    phép **suy ra lúc đọc**, không ghi vào kho (quy tắc 2, 3). Nhật ký lỗi quyết mốc nào
    nghĩa là "đã học".

**Lưu trữ**

12. **Lưu trữ** (hợp đồng theo `local-storage.md` quy tắc 3, 6).
    - Mỗi khi bản ghi đổi, hệ gọi `put('mastery', lessonId, bản ghi)`; khi khởi động gọi
      `loadAll('mastery')` một lần.
    - Hệ khai báo phiên bản lược đồ của không gian tên `mastery` là **1** (phiên bản đầu
      tiên, chưa có bước nâng cấp). Thêm hay đổi trường sau này thì tăng phiên bản và viết
      bước `upgrade(từ v, data) → data`.
    - Hệ không biết định dạng hay vị trí lưu.
    - Không gian tên `read-only` (bản ghi từ bản ứng dụng mới hơn, `local-storage.md` quy
      tắc 6) hoặc `put` trả `failed`: xem Edge Cases, Lưu trữ.

### States and Transitions

Trạng thái theo từng bài, luôn suy ra từ bản ghi và lộ trình (quy tắc 3, 8).

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `locked` | Bài liền trước chưa đạt | `open` khi bài liền trước đạt |
| `open` | Mở; chưa luyện, hoặc đã trượt và cần luyện lại | `check-ready` khi có `practice-complete` |
| `check-ready` | Đã luyện, được kiểm tra | `passed` khi `pass`; `open` khi `fail`; ở lại khi `ungraded` |
| `passed` | Đã đạt; vĩnh viễn | Không chuyển. Luyện và kiểm tra lại tùy ý, không đổi trạng thái |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Giáo trình | vào | Lộ trình (bậc, bài `published`, `order`, `level`), `status`, `replacedBy`, số `checkExercises` | Giáo trình |
| Trình chạy bài học | vào | `practice-complete` / `check-complete` / `abandoned` kèm kết quả thô, `lessonId`, `version` | Trình chạy bài học |
| Trình chạy bài học | ra | `check-graded` (`verdict`, đúng / chấm được, `requiredCorrect`, `unlockedLessonId`) cho màn tổng kết `check` | Hệ này |
| Lưu dữ liệu trên máy (`local-storage.md`) | ra và vào | `loadAll('mastery')`, `put` theo `lessonId`, khai báo phiên bản lược đồ và bước nâng cấp | Lưu trên máy |
| Màn hình chính (`home-navigation.md`) | ra | `canPractice`, `canTakeCheck`, `getLessonState`, `nextLesson` | Hệ này |
| Phân tích sau ván (`post-game-analysis.md`) | ra | `getLessonState` (bài khóa: chỉ hiện tên), `L` | Hệ này |
| Giáo trình (tra cứu lỗi → bài) | ra | `L` (hệ gọi tra cứu truyền vào) | Hệ này |
| Nhật ký lỗi (`mistake-log.md`) | ra | `learnedTimestamps` | Hệ này |
| Âm thanh phản hồi (`feedback-audio.md`) | ra | `check-graded` (`verdict`) | Hệ này |
| Bản đồ thành thạo *(VS)*, Ôn tập *(VS)*, Bài xếp lớp *(FV)* | ra | Trạng thái bài; Bài xếp lớp có thể cần ghi đạt (GDD đó quyết) | Hệ này |

**→ becomes an ADR:** định dạng bản ghi và cách lưu, thuộc ADR của Lưu trên máy.

*Tạm (provisional): chuỗi `replacedBy` phụ thuộc Giáo trình OQ 12 (còn mở); so sánh bậc
cho `L` phụ thuộc Giáo trình OQ 13 (còn mở). Giáo trình OQ 1 đã đóng (giữ đạt khi `version` tăng). `game-designer`, `systems-designer`, `economy-designer`
không được tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## Formulas

### 1. Kết quả kiểm tra

The `check_verdict` formula is defined as:

`check_verdict = ungraded nếu gradable < CHECK_MIN; pass nếu correct × 100 ≥ pass_pct × gradable; fail nếu ngược lại` — với `gradable = correct + wrong`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| correct | int | 0–5 | calculated | Số kết quả `correct` trong `check-complete` |
| wrong | int | 0–5 | calculated | Số kết quả `wrong` |
| gradable | int | 0–5 | calculated | `correct + wrong`; câu `unavailable` không tính (lỗi kỹ thuật không phải lỗi người học) |
| CHECK_MIN | int | 3 | registry `check_exercises_min` (Giáo trình Formulas 3) | Số câu chấm được tối thiểu để ra kết quả. Dùng lại hằng số của Giáo trình, không thêm knob |
| pass_pct | int | 51–100, mặc định 80 | registry `pass_pct` (một giá trị **toàn cục** cho cả giáo trình, không theo từng bài) | Ngưỡng đạt theo phần trăm; so sánh bằng số nguyên để tránh lỗi làm tròn số thực |

**Output Range:** `pass` / `fail` / `ungraded`. `gradable = 0` rơi vào nhánh
`ungraded` trước, nên không có phép chia. `pass_pct` ngoài 51–100 → build thất bại
(ở 0 kiểm tra luôn đạt; trên 100 không ai đạt được).

Với `pass_pct = 80`: 3 câu cần 3/3, 4 câu cần 4/4, 5 câu cần 4/5.

**Example:** 5 câu, 4 `correct` + 1 `wrong` → `gradable` 5, 400 ≥ 400 → **`pass`**.
4 câu, 3 `correct` + 1 `wrong` → 300 < 320 → **`fail`**. 3 câu, 2 `correct` + 1
`unavailable` → `gradable` 2 < 3 → **`ungraded`**.

*Từ cross-review 2026-12-10 (P3-02), `checkExercises` không có `play-to-goal` (`curriculum.md` quy tắc 2), nên
bài kiểm tra không cần engine và nhánh `ungraded` do `unavailable` chỉ còn để phòng vệ.*

**Lý do chọn 80:** đạt nhầm tệ hơn trượt nhầm. Đạt nhầm cho người học đi tiếp khi chưa
hiểu (Pillar 3) và làm nhiễu chỉ số MVP; trượt nhầm chỉ tốn một lần luyện lại, không
mất gì. Với 80, tác giả chỉnh độ chặt bằng số câu: 3–4 câu phải đúng hết, 5 câu được
sai một lần lỡ tay. Con số là **ước lượng của tác giả, không có nguồn**; chỉnh sau
lần chơi thử MVP.

**Vòng phản hồi:** không có. Đạt là vĩnh viễn và hệ không có điểm hay tài nguyên để
tích lũy.

### 2. Số câu cần đúng

The `required_correct` formula is defined as:

`required_correct = ⌈pass_pct × gradable / 100⌉` — tính bằng số nguyên `(pass_pct × gradable + 99) div 100`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| pass_pct | int | 51–100 | registry `pass_pct` | Như Formulas 1 |
| gradable | int | 3–5 | calculated | Như Formulas 1; chỉ tính khi kết quả không phải `ungraded` |

**Output Range:** 2–5. Là số câu đúng nhỏ nhất thỏa `correct × 100 ≥ pass_pct ×
gradable`, nên luôn khớp với Formulas 1. Mang trong `check-graded` để màn tổng kết hiện
"cần X/Y" (UI Requirements).

**Example:** `pass_pct = 80`: `gradable` 3 → (240 + 99) div 100 = 3; 4 → (320 + 99)
div 100 = 4; 5 → (400 + 99) div 100 = 4.

> `systems-designer` lens applied (Section D: biên `gradable = 0`, `pass_pct` bằng 0
> và trên 100, so sánh số nguyên). Không spawn agent — theo quy định của skill.

## Edge Cases

**Sự kiện**

- **If `check-complete` tới khi `canTakeCheck` là false** (ví dụ bài đang `open` vì vừa
  trượt): bỏ qua, không phát `check-graded`, ghi log. Màn hình chính đáng lẽ đã hỏi
  trước khi mở phiên, nên đây là lỗi tích hợp.
- **If sự kiện mang `lessonId` không có trong lộ trình** (không tồn tại, `draft` hoặc
  `retired`): bỏ qua, ghi log.
- **If `practice-complete` tới cho bài đã đạt**: đặt `firstPracticedAt` nếu đang rỗng
  (ví dụ đạt được chuyển từ bài `retired`), đặt `checkReady = true`; trạng thái vẫn
  `passed`.
- **If bài đã đạt được kiểm tra lại và ra `fail`**: không đổi gì; `check-graded` vẫn
  phát `fail` để màn tổng kết hiện đúng kết quả lần này.
- **If mọi câu kiểm tra đều `unavailable`**: `gradable = 0` → `ungraded` (Formulas);
  `checkReady` giữ nguyên, người học thi lại ngay không cần luyện lại.

**Giáo trình thay đổi**

- **If tác giả chèn bài mới `X` giữa hai bài đã đạt `A` và `B`**: `X` mở (`A` đạt), `B`
  vẫn mở và đạt, các bài sau `B` vẫn mở; `nextLesson()` trả `X`. Không bài nào bị khóa
  lại; người học có thể bỏ qua `X`.
- **If thứ tự đổi khiến bài chưa đạt đứng trước bài đã đạt**: bài đã đạt vẫn mở (quy tắc
  3, "chính nó đã đạt"). Không khóa lại.
- **If bài đã đạt bị `retired`**: `passedAt` và `firstPracticedAt` của nó được tính cho bài
  `replacedBy` (lấy thời điểm sớm hơn nếu cả hai có) bằng phép **suy ra lúc đọc**: không ghi
  gì vào kho, bản ghi của bài `retired` giữ nguyên. `checkReady` **không** được tính sang:
  bài mới có nội dung khác, người học chưa đạt phải luyện bài mới trước khi thi.
- **If chuỗi `replacedBy` có vòng hoặc dừng ở bài không `published`**: không chuyển gì;
  bản ghi cũ giữ nguyên trong kho; ghi log lỗi. Hệ dừng lần theo sau tối đa (số bài
  trong giáo trình) bước.
- **If kho có bản ghi của `lessonId` không còn trong dữ liệu** (bài của bản build thử):
  giữ bản ghi, không xóa, không dùng.
- **If lộ trình rỗng**: mọi câu hỏi trả `locked`, `nextLesson()` rỗng, `L` rỗng, ghi log
  lỗi. Build của Giáo trình bắt mỗi chủ đề có bài `published` ở bậc 1, nên không xảy ra
  ở bản phát hành.

**Cuối lộ trình**

- **If người học đạt bài cuối cùng**: `nextLesson()` rỗng, `L` = bậc của bài cuối,
  `unlockedLessonId` rỗng. Màn hình chính quyết cách hiện "đã học hết".

**Lưu trữ**

- **If kho lưu không dùng được** (trình duyệt chặn, hết dung lượng): hệ giữ bản ghi trong
  bộ nhớ đến hết phiên; tiến độ mất khi tải lại trang. Phát hiện và cảnh báo người học
  thuộc Lưu trên máy (`local-storage.md` quy tắc 10: dòng báo nhẹ ở Màn hình chính).
- **If ghi thất bại giữa phiên**: giữ trong bộ nhớ và thêm bản ghi vào danh sách chưa lưu; mỗi
  lần ghi sau đó thử ghi lại **toàn bộ** danh sách, bản ghi ra khỏi danh sách khi ghi được
  (cross-review 2026-12-10, P4-10).
- **If không gian tên `mastery` là `read-only`** (`loadAll` trả `newer-version`, không có
  bản ghi nào; người dùng quay về bản ứng dụng cũ): hệ chạy trong bộ nhớ như lúc kho không
  dùng được, tiến độ cũ không hiện (mọi bài trừ bài đầu là `locked`). Hệ **không** gọi `put`
  (sẽ luôn `failed(read-only)`) và không thử lại; dòng báo thuộc Màn hình chính
  (`local-storage.md` quy tắc 10).
- **If bản ghi đọc lên thiếu trường hoặc sai kiểu**: trường thời điểm coi là rỗng,
  `checkReady` coi là false; không ném lỗi, ghi log.
- **If đồng hồ máy sai hoặc lùi giờ**: ghi nguyên thời điểm đồng hồ trả về.
  `firstPracticedAt` và `passedAt` chỉ đặt một lần, nên logic mở khóa không phụ thuộc
  thứ tự thời gian. So mốc với ván đấu là việc của Nhật ký lỗi.
- **If nhiều học viên dùng chung một máy/trình duyệt** (máy tính bảng của CLB): MVP chỉ
  có một hồ sơ tiến độ mỗi trình duyệt; các học viên dùng chung tiến độ. Open Question
  cho Lưu trên máy / Tài khoản.

**Chiến thuật lách (chấp nhận ở MVP)**

- **If người học lặp vòng sai → bỏ qua hết bài tập → thi lại để đoán mò bộ câu cố
  định**: hệ cho phép. Mỗi lần trượt chỉ đòi một `practice-complete`, kể cả khi mọi bài
  tập bị bỏ qua (quyết định "luyện xong là đủ"). MVP chạy ở CLB có HLV, bộ câu nhỏ;
  theo dõi khi chơi thử. Giải pháp gốc (kho câu kiểm tra lớn hơn, bốc ngẫu nhiên) ghi
  ở Open Questions.

> `systems-designer` not consulted — Lean mode. Review manually before production.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | GDD |
|---|---|---|---|
| Giáo trình & dữ liệu bài học | **Cứng** | Lộ trình (bậc, bài `published` theo `order`, `level`, `status`, `replacedBy`); `CHECK_MIN` (Formulas 3) | `curriculum.md` |
| Trình chạy bài học | **Cứng** | `practice-complete` / `check-complete` / `abandoned` kèm kết quả thô theo thứ tự bài tập, `lessonId`, `version` (Core Rules 10–11) | `lesson-runner.md` |
| Lưu dữ liệu trên máy | **Cứng** | Đọc / ghi bản ghi theo `lessonId`, không gian tên `mastery`. Thiếu kho thì hệ chạy trong bộ nhớ nhưng tiến độ mất khi tải lại, nên MVP không đạt yêu cầu "lưu trên máy" | `local-storage.md` |

Hệ không cần i18n: không có chuỗi nào; chữ kết quả thuộc màn tổng kết (UI Requirements).

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Màn hình chính & điều hướng | **Cứng** | `canPractice`, `canTakeCheck`, `getLessonState`, `nextLesson` | MVP |
| Trình chạy bài học | **Mềm** | `check-graded` để màn tổng kết `check` hiện đạt / chưa đạt. Thiếu thì chỉ hiện số câu đúng | MVP |
| Phân tích sau ván | **Cứng** | `getLessonState` (bài khóa chỉ hiện tên, Giáo trình Core Rule 5), `L` cho tra cứu lỗi → bài | MVP |
| Âm thanh phản hồi | **Mềm** | `check-graded` (`verdict`) cho tiếng `feedback.complete` khi `pass` (`feedback-audio.md` quy tắc 5–6) | MVP |
| Nhật ký lỗi & đo kiểm chứng | **Cứng** | `learnedTimestamps` để chia ván trước / sau khi học bài | MVP |
| Bản đồ thành thạo | **Cứng** | `getLessonState` theo chủ đề và bậc | VS |
| Ôn tập ngắt quãng | **Cứng** | Bài đã đạt và `passedAt` (lịch ôn do GDD đó quyết) | VS |
| Bài xếp lớp | **Cứng** | Ghi đạt cho nhiều bài (cách làm do GDD đó quyết; hiện chưa có API ghi ngoài sự kiện của Trình chạy) | FV |

**Không phụ thuộc trực tiếp:**

- Phát hiện lỗi, Đấu với AI: lỗi trong ván không ảnh hưởng trạng thái đạt (đạt là vĩnh
  viễn).
- Giáo trình (tra cứu lỗi → bài) không gọi hệ này; hệ gọi tra cứu (Phân tích sau ván)
  lấy `L` ở đây rồi truyền vào.

**Đồng bộ hai chiều:** đã ghi hệ này ở `systems-index.md` (#10, #14), `lesson-runner.md`
(`check-graded`, OQ 4 đã đóng), `curriculum.md` (OQ 1, 12), `local-storage.md`,
`home-navigation.md`, `post-game-analysis.md`, `mistake-log.md` và `feedback-audio.md`
(kiểm tra ở review 2026-12-08).

## Visual/Audio Requirements

Chưa có art bible; giọng điệu lấy từ concept và anti-pillar.

- **Đạt:** dấu đạt (có hình dạng, không chỉ màu) kèm chữ, rồi tên bài vừa mở. Không
  pháo giấy, không sao, không điểm (anti-pillar "kéo người học về điểm số thay vì sự
  hiểu").
- **Chưa đạt:** không chữ "TRƯỢT", không màu đỏ, không dấu X. Giọng như Xem hậu quả:
  thất bại là để học.
- **Bài khóa** (ở Màn hình chính, Phân tích sau ván): biểu tượng khóa kèm chữ, không chỉ
  đổi màu (Visual Anchor cho người mù màu).
- **Âm thanh:** hệ không phát tiếng. Âm thanh phản hồi (`feedback-audio.md` quy tắc 5–6)
  phát `feedback.complete` khi `check-graded` là `pass`, im khi `fail`.

> `art-director` not consulted — Lean mode. Review manually before production.

## Game Feel

- Cảm giác đích: "mình đã hiểu bài này", không phải máy đánh bạc.
- Chấm là đồng bộ: `check-graded` phát ngay khi xử lý `check-complete`, không có hoạt
  ảnh chờ hay "đang chấm…". Sau câu cuối, người học thấy kết quả ở màn tổng kết mà không
  có độ trễ do hệ này gây ra. Vì vậy màn tổng kết `check` của Trình chạy hiện kết quả ngay,
  không chờ verdict (đóng `lesson-runner.md` OQ 11).
- Không đếm ngược, không hẹn giờ thi lại, không giới hạn số lần.

## UI Requirements

Hệ không có màn hình riêng; nó cung cấp dữ liệu cho màn hình của hệ khác.

1. **Màn tổng kết `check`** (trạng thái `complete` của Trình chạy bài học), theo
   `check-graded`. `check-graded` phát đồng bộ ngay khi xử lý `check-complete` (Game Feel),
   nên màn không phải chờ verdict. **Màn chỉ có thông điệp kết quả và nút rời đi** (do
   Trình chạy sở hữu, `lesson-runner.md` UI Requirements). Bước kế tiếp do Màn hình chính
   quyết sau khi rời đi: nút chính theo `home-navigation.md` quy tắc 4 (ngay sau phiên bài
   học là "Thử một ván có thầy kèm") và danh sách bài cho học bài mới, luyện lại hoặc thi lại.
   - **`pass`:** "Đạt — đúng {correct}/{gradable}" và tên bài vừa mở (nếu có
     `unlockedLessonId`).
   - **`fail`:** "Đúng {correct}/{gradable} — cần {requiredCorrect}/{gradable}. Luyện lại
     rồi thử lại nhé". Không liệt kê câu sai, vì bộ câu cố định sẽ lộ đáp án.
   - **`fail` trên bài đã đạt:** như trên, kèm "Bài này vẫn được tính là đã đạt".
   - **`ungraded`:** "Chưa chấm được lần này vì một số câu không chạy được". Không hiện chữ
     kỹ thuật. `checkReady` giữ nguyên nên bài vẫn `check-ready` và danh sách bài của Màn hình chính vẫn có
     nút **Làm bài kiểm tra**.
2. **Danh sách bài** (Màn hình chính): mỗi bài hiện một trong `locked` / `open` /
   `check-ready` / `passed` bằng biểu tượng kèm chữ. Nút **Làm bài kiểm tra** chỉ có khi
   `canTakeCheck` là true. Bố cục do Màn hình chính quyết.
3. Mọi chữ đi qua i18n; hệ chỉ cung cấp số và `lessonId`.

> **📌 UX Flag — Kiểm tra thành thạo & mở khóa:** hệ góp nội dung cho màn tổng kết
> `check` và danh sách bài. Ở Pre-Production chạy `/ux-design` cho các màn đó trước khi
> viết epic; story về UI trích `design/ux/[screen].md`, không trích GDD.

## Cross-References

| GDD | Nội dung tham chiếu | Dùng ở đâu trong GDD này |
|---|---|---|
| `curriculum.md` | Cấu trúc bậc / bài (Core Rules 1–2): `order`, `level`, `status`, `replacedBy`, `checkExercises` tách riêng; tra cứu lỗi → bài cần `L` và trạng thái khóa (Core Rule 5); `CHECK_MIN` (Formulas 3); OQ 1, 10, 12, 13 | Core Rules 1, 3, 9; Formulas 1; Edge Cases |
| `lesson-runner.md` | Sự kiện kết thúc phiên và kết quả thô (Core Rules 10–11); không kiểm tra mở khóa (Core Rule 1); màn tổng kết và nút **Làm bài kiểm tra** (Core Rule 12); phiên `check` bỏ dở không tính (Edge Cases); OQ 4 | Core Rules 4–7; UI Requirements; AC 26 |
| `local-storage.md` | Core Rules 3, 6, 10 (không gian tên `mastery`, phiên bản lược đồ, `read-only`, cảnh báo ở Màn hình chính) | Core Rule 12; Edge Cases, Lưu trữ |
| `home-navigation.md` | Quy tắc 4 (nút chính sau bài học); hỏi `canPractice` / `canTakeCheck` / `getLessonState` / `nextLesson` trước khi mở phiên | Core Rules 7–10; UI Requirements |
| `post-game-analysis.md` | Core Rule 6 (`getLessonState`, `L`; bài khóa chỉ hiện tên) | Core Rules 8–9 |
| `mistake-log.md` | Core Rule 5 (`learnedTimestamps`) | Core Rule 11 |
| `feedback-audio.md` | Quy tắc 5–6 (`check-graded` `pass` → `feedback.complete`) | Visual/Audio; Open Questions 5 |
| `consequence-replay.md` | Giọng điệu không phạt (không tiếng thất bại, không "SAI") | Visual/Audio |
| `game-concept.md` | Pillar 3; Flow State ("ngưỡng là tuning knob", "thất bại là để học, không mất gì"); Retention Hooks ("bài tiếp theo bị khóa đến khi thành thạo"); anti-pillar (điểm số, chuỗi ngày); Tiêu chí kiểm chứng MVP; Visual Identity Anchor | Overview; Formulas 1; Visual/Audio; Core Rule 11 |

## Acceptance Criteria

**Fixture chung:** giáo trình mẫu — bậc 1 (`order` 1): `A1`, `A2` (`published`, mỗi
bài 3 `checkExercises`) và `Ad` (`draft`, nằm giữa `A1` và `A2`); bậc 2 (`order` 2):
`B1` (`published`, 5 `checkExercises`). Đồng hồ giả trả lần lượt `t0 < t1 < t2`. Kho
lưu giả ghi lại mọi lần đọc / ghi. `pass_pct = 80` trừ khi ghi khác.

**Lộ trình và người học mới**

1. **[Unit]** **GIVEN** fixture, **WHEN** đọc lộ trình, **THEN** thứ tự là `A1`, `A2`, `B1`; `Ad` không có; bài liền trước của `B1` là `A2`.
2. **[Unit]** **GIVEN** người học mới (kho rỗng), **THEN** `A1` = `open`, `A2` = `locked`, `B1` = `locked`; `nextLesson()` = `A1`; `L` = 1; `canPractice(A2)` = false.

**`practice-complete`**

3. **[Unit]** **GIVEN** `A1` `open`, **WHEN** `practice-complete(A1)` lúc `t0` với mọi kết quả `not-solved`, **THEN** `A1` = `check-ready`, `firstPracticedAt(A1)` = `t0`, `canTakeCheck(A1)` = true.
4. **[Unit]** **GIVEN** `A1` có `firstPracticedAt = t0`, **WHEN** `practice-complete(A1)` lần nữa lúc `t1`, **THEN** `firstPracticedAt` vẫn là `t0`.
5. **[Unit]** **GIVEN** `A2` `locked`, **WHEN** `practice-complete(A2)`, **THEN** `A2` vẫn `locked`, kho không có lần ghi nào, log có đúng 1 dòng nêu `A2`.

**`check-complete` và `check-graded`**

6. **[Unit]** **GIVEN** `A1` `check-ready`, **WHEN** `check-complete(A1)` lúc `t1` với [`correct`, `correct`, `correct`], **THEN** `check-graded` = {`pass`, đúng 3, chấm được 3, `unlockedLessonId` = `A2`}; `A1` = `passed`, `passedAt` = `t1`; `A2` = `open`; `nextLesson()` = `A2`.
7. **[Unit]** **GIVEN** `A1` `check-ready`, **WHEN** kết quả [`correct`, `correct`, `wrong`], **THEN** `check-graded` = {`fail`, 2, 3, rỗng}; `A1` = `open`; `canTakeCheck(A1)` = false; **WHEN** sau đó `practice-complete(A1)`, **THEN** `canTakeCheck(A1)` = true.
8. **[Unit]** **GIVEN** `A1` `check-ready`, **WHEN** kết quả [`correct`, `correct`, `unavailable`], **THEN** `check-graded` = {`ungraded`, 2, 2, rỗng}; `A1` vẫn `check-ready`.
9. **[Unit]** **GIVEN** `A1` `passed`, `passedAt = t1`, **WHEN** kiểm tra lại lúc `t2` ra `fail`, **THEN** `A1` vẫn `passed`, `passedAt` = `t1`, `A2` vẫn `open`; **WHEN** kiểm tra lại ra `pass`, **THEN** `passedAt` vẫn `t1` và `unlockedLessonId` rỗng.
10. **[Unit]** **GIVEN** `A1` `open` (chưa luyện), **WHEN** `check-complete(A1)` tới, **THEN** không có `check-graded`, `A1` không đổi, log có 1 dòng.
11. **[Unit]** **GIVEN** `A1` `check-ready`, **WHEN** `abandoned` tới kèm kết quả `correct`, **THEN** không có `check-graded`, trạng thái không đổi, kho không có lần ghi nào.
12. **[Unit]** **GIVEN** `A1` `passed` khi `version` = 1, **WHEN** nạp lại với giáo trình có `A1.version` = 2, **THEN** `A1` vẫn `passed`, `A2` vẫn `open`.

**Câu hỏi**

13. **[Unit]** `canTakeCheck`: `locked` → false; `open` chưa luyện → false; `check-ready` → true; `passed` với `checkReady = false` → true.
14. **[Unit]** **GIVEN** chỉ `A1` đạt, **THEN** `L` = 1; **GIVEN** `A1` và `A2` đạt, **THEN** `B1` = `open` và `L` = 2; **GIVEN** cả ba đạt, **THEN** `nextLesson()` rỗng, `L` = 2, và lần đạt `B1` có `unlockedLessonId` rỗng.
15. **[Unit]** **GIVEN** `A1` có `firstPracticedAt = t0`, `passedAt = t1`, **THEN** `learnedTimestamps(A1)` = (`t0`, `t1`); `learnedTimestamps(B1)` = (rỗng, rỗng).

**Formulas**

16. **[Unit]** `check_verdict` với `pass_pct = 80`, bộ (đúng, sai, unavailable): (3,0,0) → `pass`; (2,1,0) → `fail`; (4,0,0) → `pass`; (3,1,0) → `fail`; (4,1,0) → `pass` (biên 400 = 400); (3,2,0) → `fail`; (2,0,1) → `ungraded`; (0,0,3) → `ungraded` (biên `gradable = 0`, không ném lỗi). Với `pass_pct = 100`: (4,1,0) → `fail`. Với `pass_pct = 51`: (2,1,0) → `pass`.
17. **[Build]** **GIVEN** `pass_pct` = 50 hoặc 101, **THEN** build thất bại và nêu `pass_pct`; **GIVEN** 51 hoặc 100, **THEN** qua.

**Giáo trình thay đổi**

18. **[Unit]** **GIVEN** `A1`, `A2` đạt, **WHEN** giáo trình thêm bài `X` (`published`) giữa `A1` và `A2`, **THEN** `X` = `open`, `A2` = `passed`, `B1` = `open`, `nextLesson()` = `X`.
19. **[Unit]** **GIVEN** `A1` có `firstPracticedAt = t0`, `passedAt = t1`, **WHEN** `A1` chuyển `retired` với `replacedBy = A1n` (`published`, ở vị trí cũ), **THEN** `A1n` = `passed`, `learnedTimestamps(A1n)` = (`t0`, `t1`), `A2` = `open`. **GIVEN** `A1` chưa đạt và `checkReady = true`, **THEN** `A1n` = `open` (không phải `check-ready`).
20. **[Unit]** **GIVEN** chuỗi `P` → `Q` → `R` (`P`, `Q` `retired`, `R` `published`, `P` có `passedAt`), **THEN** `R` = `passed`. **GIVEN** vòng `P` → `Q` → `P`, **THEN** không chuyển gì, log có 1 dòng, lời gọi kết thúc (không treo).
21. **[Unit]** **GIVEN** lộ trình rỗng, **THEN** mọi bài `locked`, `nextLesson()` rỗng, `L` rỗng, log có 1 dòng.

**Lưu trữ**

22. **[Integration]** **GIVEN** kho giả, **WHEN** `A1` đạt, **THEN** kho có bản ghi `mastery`/`A1` với `passedAt = t1`; **WHEN** tạo thể hiện mới của hệ đọc cùng kho, **THEN** `A1` = `passed`, `A2` = `open`.
23. **[Unit]** **GIVEN** kho trả bản ghi `A1` = {`passedAt`: `"abc"`, `checkReady`: `"yes"`}, **THEN** `A1` = `open` (không đạt, không `check-ready`), không ném lỗi, log có 1 dòng.
24. **[Unit]** **GIVEN** kho ném lỗi khi ghi, **WHEN** `A1` đạt, **THEN** trong phiên `A1` = `passed`, `A2` = `open`; **WHEN** lần đổi kế tiếp và kho đã ghi được, **THEN** kho có bản ghi của cả `A1` lẫn lần đổi mới.
25. **[Unit]** **GIVEN** sự kiện mang `lessonId` = `Ad` (`draft`) hoặc id không tồn tại, **THEN** bỏ qua, log có 1 dòng.

26b. **[Unit]** **GIVEN** `loadAll('mastery')` trả `newer-version` (không gian tên `read-only`), **THEN** `A1` = `open`, `A2` = `locked`, `B1` = `locked`; **WHEN** `A1` đạt trong phiên, **THEN** trong phiên `A1` = `passed` và `A2` = `open`, kho giả nhận 0 lần `put` và không có lần thử lại; log có 1 dòng.

**Liên hệ**

26. **[Integration]** **GIVEN** Trình chạy bài học thật chạy bài fixture `A1`, **WHEN** người học luyện (sai một lần rồi **Bỏ qua bài tập** ở mọi bài tập, bấm **Tiếp** ở bài cuối) rồi làm kiểm tra đúng cả 3 câu, **THEN** hệ này nhận `practice-complete` rồi `check-complete`, phát `check-graded` với `pass`, và `A2` = `open`.

**Màn tổng kết** (ảnh chụp lưu ở `production/qa/evidence/`)

27. **[UI]** **GIVEN** `check-graded` = {`pass`, 3, 3, `unlockedLessonId` = `A2`}, **THEN** màn tổng kết hiện "Đạt — đúng 3/3" và tên bài `A2`; chỉ có nút rời đi; không có pháo giấy hay điểm.
28. **[UI]** **GIVEN** `check-graded` = {`fail`, 3, 4, `requiredCorrect` = 4}, **THEN** màn hiện "Đúng 3/4 — cần 4/4"; không có chữ "TRƯỢT", không màu đỏ, không liệt kê câu sai, chỉ có nút rời đi.
29. **[UI]** **GIVEN** `check-graded` = `ungraded`, **THEN** màn hiện "Chưa chấm được…" không có chữ kỹ thuật, chỉ có nút rời đi. **[Unit]** Sau đó `canTakeCheck(A1)` vẫn true và `getLessonState(A1)` vẫn `check-ready` (người học thi lại ngay không cần luyện lại).
30. **[Unit]** **GIVEN** `pass_pct = 80`, **THEN** `requiredCorrect`: `gradable` 3 → 3, 4 → 4, 5 → 4.

> `qa-lead` lens applied: Core Rules 1–12 và `check_verdict` đều có AC, công thức test
> ở biên. Không có AC cho: chiến thuật lách (chấp nhận ở MVP), máy dùng chung (Open
> Question), ngân sách hiệu năng (không có nguồn; ~200 bài, suy ra rất nhẹ).

## Open Questions

| # | Câu hỏi | Ai trả lời | Khi nào |
|---|---|---|---|
| 1 | `pass_pct = 80` là ước lượng không có nguồn; đúng ngưỡng chưa? | Chơi thử MVP | Sau lần chơi thử đầu tiên |
| 2 | Vòng "sai → bỏ qua hết bài tập → thi lại" cho phép đoán mò bộ câu cố định. Cần kho câu kiểm tra lớn hơn `CHECK_MAX` và bốc ngẫu nhiên, hay bắt giải được ít nhất một bài tập? | Giáo trình + hệ này | Sau chơi thử MVP; trước Vertical Slice |
| 3 | Nhiều học viên dùng chung máy tính bảng ở CLB thì dùng chung tiến độ. Có cần hồ sơ học viên trên máy ở MVP không? | Lưu trên máy / Tài khoản | **Chuyển sang** `local-storage.md` OQ 1 (MVP: một hồ sơ mỗi trình duyệt) |
| 4 | Bài xếp lớp ghi đạt cho nhiều bài bằng cách nào (hiện chỉ có đường ghi qua sự kiện của Trình chạy) | GDD Bài xếp lớp | Full Vision |
| 5 | Tiếng cho đạt / chưa đạt | GDD Âm thanh phản hồi | **Đã trả lời 2026-12-08:** đạt có tiếng nhẹ, chưa đạt im (`feedback-audio.md` quy tắc 5–6) |
| 6 | Ôn tập ngắt quãng có làm bài đã đạt "phai" đi không (hiện đạt là vĩnh viễn) | GDD Ôn tập | Vertical Slice |
| 7 | Chuỗi `replacedBy` (Giáo trình OQ 12) và kiểu của `level` (Giáo trình OQ 13) ảnh hưởng quy tắc 3 và 9 | Giáo trình | Trước khi viết ADR định dạng file |
| 8 | Định dạng bản ghi và cách lưu (không gian tên `mastery`) | ADR của Lưu trên máy | Trước khi code hệ này. *Một phần đã trả lời:* hợp đồng (phong bì, phiên bản, nâng cấp) chốt ở `local-storage.md`; cơ chế cụ thể → `local-storage.md` OQ 4 |
| 9 | Có cần nút **Học bài tiếp** / **Luyện lại** / **Làm lại bài kiểm tra** ngay trên màn tổng kết `check` để vòng ngắn mượt hơn (hiện người học rời đi rồi chọn ở Màn hình chính: nút chính ngay sau bài học là ván có thầy kèm, còn học bài mới / luyện lại / thi lại nằm ở danh sách bài; quyết định review 2026-12-08)? | `/ux-design` + chơi thử MVP | Pre-Production |
