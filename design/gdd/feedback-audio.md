# Âm thanh phản hồi

> **Status**: Approved (review 2026-12-08)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-17 (ADR-0010 sync: quy tắc 8, bảng trạng thái `ready → locked`)
> **Last Verified**: 2026-12-08
> **Implements Pillar**: Sensation (ưu tiên 6 trong concept); giữ giọng không phạt (rủi ro "trẻ nhỏ thấy bị phạt")

## Summary

Âm thanh phản hồi phát tiếng ngắn cho nước đi (đặt quân, bắt quân, chiếu, lúc quân chạm ô) và một
tiếng "làm đúng" nhẹ khi giải đúng bài tập, xong luyện tập hoặc đạt kiểm tra. Hệ không bao giờ
phát tiếng cho sai, thua hay trượt; có một nút loa để tắt tiếng, nhớ qua phiên. Âm thanh là lớp
phụ: không hệ nào phụ thuộc vào nó.

> **Quick reference** — Layer: `Presentation` · Priority: `MVP` · Key deps: `Bàn cờ tương tác (mềm: Trình chạy bài học, Kiểm tra thành thạo, Lưu trên máy, Màn hình chính, i18n)`

## Overview

Âm thanh phản hồi là lớp phát tiếng ngắn cho những gì diễn ra trên bàn cờ và trong bài học. Hệ
nghe `move-landed` của Bàn cờ và chọn tiếng theo cờ của nước (**đặt quân**, **bắt quân**,
**chiếu**), và nghe sự kiện làm đúng của Trình chạy bài học để phát một **tiếng "làm đúng"** nhẹ
khi người học giải đúng một bài tập hoặc hoàn thành bài. Hệ **không bao giờ** phát tiếng cho sai,
thua hay trượt kiểm tra: ở đó chỉ có im lặng (rủi ro "trẻ nhỏ thấy bị phạt" của concept; các GDD
khác đã thống nhất "không âm báo sai hay thua"). Các hệ khác không tự phát tiếng; chúng phát sự
kiện, hệ này quyết tiếng nào, to nhỏ, và khi nào im. Cảm nhận nhắm tới: tiếng quân gỗ đặt xuống
bàn thật, khô và dễ chịu; người học biết nước đã đi mà không cần nhìn kỹ, và bắt quân hay chiếu
nghe khác nước thường. Âm thanh là lớp phụ (Sensation, ưu tiên 6 trong concept): tắt tiếng thì
mọi thông tin vẫn có trên màn hình, và không hệ nào phụ thuộc vào việc tiếng có phát hay không.

*→ becomes an ADR: cách phát âm thanh trên web (Web Audio), định dạng và nguồn file tiếng (nguồn
tiếng có giấy phép: **NOT SOURCEABLE**).*

## Detailed Design

### Core Rules

**Danh mục tiếng (MVP)**

1. Hệ có năm tiếng:

   | Khóa | Khi nào |
   |---|---|
   | `move.place` | Đặt quân: nước thường, nhập thành, phong cấp |
   | `move.capture` | Bắt quân |
   | `move.check` | Chiếu |
   | `feedback.correct` | Một bài tập được giải; ngắn |
   | `feedback.complete` | Xong luyện tập, hoặc đạt kiểm tra; dài hơn một chút |

   Không có nhạc nền, giọng đọc, tiếng môi trường hay rung.

**Tiếng nước đi**

2. Hệ phát tiếng nước đi khi nhận **`move-landed`** từ Bàn cờ, sự kiện **mới** phát lúc quân
   chạm ô đích (trả lời Bàn cờ OQ 9). `move-landed` mang cùng cờ với `move-played` cộng trường
   `motion`:
   - `drop`: người học kéo-thả hoặc chạm-chạm; quân đã ở ô đích khi thả nên phát ngay;
   - `slide`: phát khi quân trượt tới ô;
   - `instant`: áp tức thì (lùi, tua về 0, nhảy khung), **không phát**.
3. **Thứ tự ưu tiên** khi một nước có nhiều cờ: chiếu, rồi bắt quân, rồi đặt quân. Mỗi nước chỉ
   phát một tiếng. Cờ kết thúc ván không có tiếng riêng; nước chiếu hết phát `move.check`.
4. Nước của người học, nước của bot và khung bước tới khi xem hậu quả dùng **cùng một bộ tiếng**.
   Nước trừng phạt khi xem hậu quả nghe như nước thường; không có tiếng "hậu quả" nào.

**Tiếng làm đúng**

5. Tiếng làm đúng phát khi:
   - Trình chạy phát **`exercise-result`** (kết quả thô của quy tắc 10, phát lúc vào trạng thái
     `exercise-done`; `lesson-runner.md` quy tắc 11) với kết quả được giải (`solved-first-try` /
     `solved-after-retry` ở `practice`; `correct` ở `check`) → `feedback.correct`, kể cả bài
     tập cuối;
   - Trình chạy phát `practice-complete` → `feedback.complete`;
   - Kiểm tra thành thạo phát `check-graded` với `pass` → `feedback.complete`.

   `practice-complete` / `check-complete` chỉ phát khi người học bấm **Tiếp** ở bài tập cuối
   (`lesson-runner.md` quy tắc 11), nên `feedback.correct` và `feedback.complete` rơi vào hai lúc
   khác nhau, không chồng. `feedback.correct` phát sau tiếng nước đi của nước giải, không chen
   vào giữa.
6. **Luôn im lặng** khi:
   - thả sai, nước sai, bài tập không giải được hoặc bị bỏ qua;
   - trượt hoặc không chấm được kiểm tra;
   - ván kết thúc dù thắng, thua hay hòa; xin thua, bỏ dở, gián đoạn;
   - nước bị gắn cờ lỗi khi chơi có thầy kèm;
   - lỗi engine, lỗi lưu, Màn hình chính, chuyển màn.

**Tắt tiếng, mở khóa, giới hạn**

7. **Nút tắt tiếng:** biểu tượng loa nhỏ ở góc Màn hình chính và mọi màn có bàn cờ, có nhãn cho
   trình đọc màn hình. Trạng thái `muted` lưu qua Lưu trên máy, không gian tên **mới** `settings`,
   khóa `audio`. Mặc định bật tiếng. Khi `muted`, không tiếng nào phát. Kho không dùng được thì
   trạng thái chỉ nhớ trong phiên.
8. **Mở khóa âm thanh:** trình duyệt bắt đầu ở trạng thái treo đến lần thao tác đầu tiên. Hệ mở
   khóa ở lần `pointerup`, `click` hoặc `keydown` đầu tiên, không dùng `pointerdown` từ cảm ứng
   (**[S]** `docs/engine-reference/web/current-best-practices.md`). Tiếng yêu cầu trước khi mở
   khóa bị **bỏ**, không xếp hàng. Màn hình chính luôn cần một lần bấm trước khi tới bàn cờ, nên
   thực tế mọi tiếng trên bàn đều sau khi đã mở khóa. Nếu trình duyệt treo lại âm thanh giữa
   phiên (ví dụ máy tính bảng khóa màn hình hoặc có cuộc gọi), hệ về `locked` và thao tác kế tiếp
   (cùng ba loại trên) mở khóa lại; tiếng trong lúc đó vẫn bị bỏ, không phát bù (ADR-0010 §4).
9. **Tab ẩn:** không phát; tiếng yêu cầu lúc tab ẩn bị bỏ.
10. **Tải file tiếng:** tải nền lúc khởi động, không chặn màn nào. Tiếng chưa tải xong hoặc tải
    lỗi thì bị bỏ, ghi log một lần. Ứng dụng chạy bình thường khi không có tiếng nào.
11. **Hệ này không làm:** không quyết sự kiện nào xảy ra; không hiện gì trên màn ngoài nút loa;
    không có tiếng xác nhận khi bấm nút loa hay bất kỳ nút nào; không có thanh âm lượng (dùng âm
    lượng của máy).

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `locked` | Chưa có thao tác đầu tiên; mọi tiếng bị bỏ | `ready` ở `pointerup` / `click` / `keydown` đầu tiên; `unavailable` nếu trình duyệt không hỗ trợ |
| `ready` | Phát được (trừ khi `muted` hoặc tab ẩn) | `locked` nếu trình duyệt treo lại âm thanh (thao tác kế tiếp mở lại, quy tắc 8); `unavailable` nếu bộ phát âm thanh hỏng giữa chừng |
| `unavailable` | Không phát được gì; ứng dụng chạy bình thường | Không đổi trong phiên |

`muted` là cờ độc lập, lưu qua phiên.

### Interactions with Other Systems

| Hệ | Chiều | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Bàn cờ tương tác | vào | `move-landed` (cờ của nước, `source`, `motion`; `interactive-board.md` Core Rule 10, OQ 9) | Bàn cờ |
| Trình chạy bài học | vào | `exercise-result` (kết quả một bài tập; `lesson-runner.md` quy tắc 11), `practice-complete` | Trình chạy |
| Kiểm tra thành thạo | vào | `check-graded` (`verdict`) | Kiểm tra thành thạo |
| Lưu dữ liệu trên máy | ra / vào | Không gian tên **mới** `settings`, khóa `audio` (`muted`; `local-storage.md` quy tắc 1) | Lưu trên máy |
| Màn hình chính & điều hướng | ra | Nút loa ở góc Màn hình chính (`home-navigation.md` quy tắc 13, UI Requirements) | Màn hình chính (vị trí) |
| i18n | vào | Nhãn trình đọc màn hình của nút loa (`audio.mute`, `audio.unmute`); tiền tố mới `audio.` | i18n |
| Xem hậu quả, Đấu với AI | — | Không gọi trực tiếp; tiếng đến qua `move-landed` của Bàn | — |

*→ becomes an ADR: cách phát âm thanh trên web, định dạng file, nguồn tiếng có giấy phép.*

## Edge Cases

*Formulas không có: hệ không định nghĩa phép tính để cân chỉnh; con số âm lượng tương đối là
ước lượng **NOT SOURCEABLE**, chốt ở UX spec / ADR / playtest.*

- **Nước nhanh liên tiếp** (bot đáp ngay sau nước người học): mỗi nước vẫn một tiếng; tiếng sau
  **không cắt** tiếng trước, cho phép chồng.
- **Tua liên tục khi xem hậu quả:** bấm bước tới rất nhanh thì Bàn chuyển `instant` (Bàn cờ quy
  tắc 10), các bước đó im; mỗi khung `slide` vẫn một tiếng.
- **Bài tập cuối:** `feedback.correct` phát ngay khi giải (như mọi bài); `feedback.complete`
  phát sau, lúc người học bấm **Tiếp** (`practice-complete`, hoặc `check-graded pass`). Ở
  `check` trượt: bài cuối đúng vẫn có `correct`, sau đó **không** có tiếng nào.
- **Tắt tiếng giữa chừng:** tiếng đang phát dừng ngay; tiếng sau không phát.
- **Lưu `muted` thất bại** (kho `degraded` / `failed`): chỉ nhớ trong phiên, không báo thêm (đã
  có dòng báo của Lưu trên máy). Tab `other-tab`: màn chặn, không tiếng nào.
- **Bản ghi `settings` hỏng hoặc mới hơn:** coi như bật tiếng (luật bản ghi hỏng của Lưu trên máy).
- **Thiếu file một tiếng:** chỉ tiếng đó bị bỏ, tiếng khác vẫn phát; thiếu `move.check` thì nước
  chiếu **không** phát tiếng thay thế.
- **Phong cấp kèm bắt quân** → `move.capture`; phong cấp kèm chiếu → `move.check`.
- **Tiếng trước khi mở khóa** (ví dụ bàn `view` tự phát ngay khi tải lại trang): bị bỏ, không
  phát bù.
- **Trình đọc màn hình đang đọc:** hệ không giảm âm hay ngắt tiếng (trình duyệt không có API cho
  việc này: **NOT SOURCEABLE**).

## Dependencies

| Hệ | Loại | Cần gì | Thiếu thì |
|---|---|---|---|
| Bàn cờ tương tác (`interactive-board.md`) | **Cứng** | `move-landed` (cờ, `motion`) | Không có tiếng nước đi |
| Trình chạy bài học (`lesson-runner.md`) | Mềm | `exercise-result`, `practice-complete` | Không có tiếng làm đúng trong bài |
| Kiểm tra thành thạo (`mastery-check.md`) | Mềm | `check-graded` (`verdict`) | Không có tiếng khi đạt kiểm tra |
| Lưu dữ liệu trên máy (`local-storage.md`) | Mềm | Không gian tên `settings` | `muted` chỉ nhớ trong phiên |
| Màn hình chính & điều hướng (`home-navigation.md`) | Mềm | Chỗ đặt nút loa | Chỉ tắt tiếng được ở màn có bàn cờ |
| i18n (`i18n.md`) | Mềm | `audio.*` | Nhãn trống ở production (i18n quy tắc 6) |

**Hệ phụ thuộc vào hệ này:** không hệ nào cần tiếng để chạy đúng (Overview); Bàn cờ, Trình chạy
và Xem hậu quả chỉ nhắc hệ này ở Visual/Audio. Ghi rõ một quan hệ mềm (cross-review 2026-12-08,
C-09):

| Hệ | Loại | Cần gì | Thiếu thì |
|---|---|---|---|
| Đấu với AI (`ai-opponent.md`) | Mềm | Không gọi trực tiếp; tiếng nước đi lấy từ `move-landed` của Bàn; không có âm báo kết thúc ván (quy tắc 6) | Ván vẫn chạy, chỉ không có tiếng |

**Sau MVP:** chưa hệ VS/FV nào cần tiếng riêng; hệ nào cần (ví dụ Ôn tập) thì GDD đó thêm khóa.

## Visual/Audio Requirements

| Khóa | Hướng | Độ dài (ước lượng) |
|---|---|---|
| `move.place` | Quân gỗ đặt xuống bàn gỗ: khô, ngắn, ấm, không vang | ~100–150 ms |
| `move.capture` | Như `place` nhưng chắc hơn, có tiếng hai quân chạm nhau | ~150–200 ms |
| `move.check` | `place` cộng một nốt nhẹ, cao, rõ; không chói, không giống còi báo động | ~200–300 ms |
| `feedback.correct` | Một nốt chuông/gỗ ngắn, sáng, nhỏ hơn tiếng nước đi | ~200–300 ms |
| `feedback.complete` | Hai đến ba nốt đi lên, nhẹ; không fanfare, không tiếng đồng xu hay sòng bạc | ≤ 1 s |

- **Âm lượng tương đối:** tiếng nước đi là mốc; `feedback.correct` ≤ mốc; `feedback.complete` ≤
  mốc. Con số dB **NOT SOURCEABLE**, chốt khi trộn âm.
- Nghe rõ qua loa nhỏ của máy tính bảng (tránh dải trầm sâu).
- `check` không được nghe như báo lỗi: chiếu là bình thường trong ván.
- **Nguồn tiếng:** thư viện giấy phép mở hoặc tự thu (**NOT SOURCEABLE**; ADR / asset-spec quyết);
  định dạng file thuộc ADR.

*`audio-director` và `sound-designer` không được tham vấn — Lean mode. Xem lại thủ công trước khi
sản xuất tiếng.*

> 📌 **Asset Spec**: sau khi có art bible / hướng âm thanh, chạy `/asset-spec system:feedback-audio`.

## Game Feel

- Tiếng nước đi **khớp lúc quân chạm ô**; kéo-thả thì có tiếng ngay khi thả. Ngưỡng độ trễ chấp
  nhận được **NOT SOURCEABLE**; đo khi playtest trên máy CLB.
- Tiếng không bao giờ là cách duy nhất biết điều gì xảy ra: tắt tiếng không mất thông tin.
- **Không phạt bằng âm thanh:** im lặng khi sai là chủ ý (rủi ro "trẻ nhỏ thấy bị phạt").
- Không tiếng nào đủ dài để chắn nhịp: người học bấm **Tiếp** ngay được, tiếng phát nốt.

## UI Requirements

- Một điều khiển duy nhất: **nút loa** (loa / loa gạch chéo), ở góc Màn hình chính và mọi màn có
  bàn cờ, cùng vị trí trên mọi màn.
- Nhãn trình đọc màn hình (`audio.mute` / `audio.unmute`) và trạng thái nhấn (`aria-pressed` hoặc
  tương đương); dùng được bằng bàn phím; vùng chạm **NOT SOURCEABLE**.
- Không màn cài đặt, không thanh âm lượng.
- Vị trí cụ thể gộp vào spec `/ux-design` của Màn hình chính (UX flag của #14); không cần UX flag
  riêng.

## Cross-References

| GDD | Tham chiếu | Ở đâu trong GDD này |
|---|---|---|
| `interactive-board.md` | Visual/Audio §4 (`move-played` kèm cờ, không tiếng thả sai); Core Rule 10 (`motion`); OQ 9 | Quy tắc 2–4 |
| `lesson-runner.md` | Quy tắc 10–11 (kết quả thô, `practice-complete`); trạng thái `exercise-done`; OQ 6 | Quy tắc 5 |
| `mastery-check.md` | `check-graded` (`verdict`); OQ 5 | Quy tắc 5 |
| `consequence-replay.md` | Visual/Audio "Không có âm báo sai hay thua" | Quy tắc 4, 6 |
| `ai-opponent.md` | Visual/Audio (âm báo kết thúc ván do hệ này quyết) | Quy tắc 6 |
| `local-storage.md` | Quy tắc 1 (không gian tên), bản ghi hỏng | Quy tắc 7; Edge Cases |
| `home-navigation.md` | Visual/Audio "Không âm thanh"; quy tắc 13 | Quy tắc 7, 11 |
| `i18n.md` | Tiền tố, thiếu khóa | UI Requirements |
| `game-concept.md` | Sensation 6, Audio Needs "Minimal", rủi ro trẻ nhỏ, anti-pillar phần thưởng | Overview; Visual/Audio |
| `docs/engine-reference/web/current-best-practices.md` | "Sound starts after a gesture" **[S]** | Quy tắc 8 |

## Acceptance Criteria

Nhãn: **[Unit]** Vitest, bộ phát tiếng giả ghi lại khóa đã phát; **[Int]** Playwright, bộ phát
giả gắn vào trang; **[Manual]** nghe thử. Không có Formulas, nên tiêu chí lấy từ Detailed Design
và Edge Cases.

**Tiếng nước đi (quy tắc 2–4)**

1. **[Unit]** **GIVEN** `ready`, **WHEN** `move-landed` cờ thường, `motion = drop`, **THEN** phát đúng một `move.place`, ngay trong lượt xử lý sự kiện.
2. **[Unit]** Cờ bắt quân → `move.capture`; chiếu (kể cả chiếu hết, bắt quân kèm chiếu) → `move.check`; nhập thành hoặc phong cấp không bắt → `move.place`.
3. **[Unit]** `motion = instant` → không phát; chỉ có `move-played` mà không có `move-landed` → không phát.
4. **[Int]** **GIVEN** phiên Xem hậu quả 4 khung, **WHEN** bước tới 4 lần rồi tua về 0, **THEN** bộ ghi nhận 4 tiếng theo cờ từng nước, không có tiếng khi tua về.
5. **[Int]** **GIVEN** ván có thầy kèm, **WHEN** người học đi rồi bot đáp, **THEN** hai tiếng nước đi; nước bị gắn cờ lỗi không có tiếng thêm.

**Tiếng làm đúng (quy tắc 5–6)**

6. **[Unit]** `exercise-result` mang `solved-first-try` / `solved-after-retry` / `correct` → `feedback.correct`; `not-solved` / `wrong` / `unavailable` → không phát.
7. **[Unit]** **GIVEN** `exercise-result` (`solved-first-try`) của bài tập cuối, **THEN** phát ngay `feedback.correct`; **WHEN** sau đó `practice-complete` đến (bấm Tiếp), **THEN** phát `feedback.complete`; không lúc nào hai tiếng phát cùng lượt xử lý sự kiện.
8. **[Unit]** **GIVEN** `check`, bài cuối `correct` → `feedback.correct` ngay; `check-graded` `pass` → `feedback.complete`; `fail` → không tiếng nào thêm.
9. **[Int]** **GIVEN** các hệ thật, **WHEN** thả sai, đi nước sai ở `practice`, bỏ qua bài tập, xin thua, thua ván, thắng ván, **THEN** bộ ghi nhận không có tiếng nào ngoài tiếng nước đi của các nước hợp lệ.

**Tắt tiếng, mở khóa, giới hạn (quy tắc 7–10)**

10. **[Unit]** **GIVEN** `muted`, **THEN** mọi sự kiện không phát. **WHEN** bật `muted` rồi tải lại với kho thật, **THEN** vẫn tắt; **WHEN** bỏ `muted` rồi tải lại, **THEN** vẫn bật.
11. **[Unit]** **GIVEN** kho `degraded`, **WHEN** bật `muted`, **THEN** tắt trong phiên; tải lại → bật (mặc định), không lỗi. **GIVEN** bản ghi `settings` hỏng → bật tiếng.
12. **[Unit]** **GIVEN** `locked`, **WHEN** `move-landed` đến, **THEN** không phát; **WHEN** sau đó `pointerup`, **THEN** `ready`, tiếng trước **không** phát bù; chỉ `pointerdown` từ cảm ứng → vẫn `locked`.
13. **[Unit]** Tab ẩn → không phát. File `move.check` lỗi → nước chiếu không phát gì, nước thường vẫn `move.place`, đúng một dòng log.
14. **[Int]** **GIVEN** trình duyệt chặn âm thanh hoàn toàn (giả `unavailable`), **WHEN** chạy hết một bài học, **THEN** bài chạy bình thường, không lỗi trên màn hình.
15. **[Int]** Nút loa có ở Màn hình chính và màn có bàn cờ, có nhãn trình đọc màn hình (`audio.mute` / `audio.unmute`), dùng được bằng bàn phím, bấm không phát tiếng (ảnh).

**Nghe thử**

16. **[Manual]** 3 người nghe phân biệt `place` / `capture` / `check` không nhìn màn hình, đúng ≥ 9/10 lần; không ai mô tả `feedback.complete` là "tiếng thưởng sòng bạc". Trên máy tính bảng CLB (ngưỡng ước lượng).

*Giới hạn:* "dễ chịu" chỉ đo bằng playtest.

## Open Questions

| # | Câu hỏi | Ai quyết | Khi nào |
|---|---|---|---|
| 1 | ~~ADR: cách phát (Web Audio), định dạng file, nguồn tiếng có giấy phép~~ **Đã trả lời** bởi ADR-0010 (Proposed): Web Audio, WAV mono 16-bit trong `public/audio/`, nguồn tiếng chọn qua `/asset-spec` theo luật provenance | ADR | Trước khi code |
| 2 | Âm lượng tương đối (dB) | Playtest, trộn âm | Khi playtest MVP |
| 3 | Tiếng trung tính khi ván kết thúc (một tiếng cho mọi kết quả)? MVP: không | Playtest | Sau MVP |
| 4 | Ở `check`, tiếng `correct` từng câu có gây áp lực không? MVP: có (Trình chạy đã hiện "Đúng") | Playtest với trẻ | Khi playtest MVP |
| 5 | Mặc định bật tiếng khi nhiều máy dùng chung phòng CLB | Người dùng / CLB | Trước đợt đo |
