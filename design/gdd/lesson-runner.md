# Trình chạy bài học (Lesson Runner)

> **Status**: Approved (review 2026-12-08, lần 2)
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-08
> **Last Verified**: 2026-12-08
> **Implements Pillar**: 1 — Hậu quả dạy tốt hơn lời nói; 3 — Lộ trình là xương sống; 4 — Thói quen tư duy có tên

## Summary

Trình chạy bài học đưa một bài của Giáo trình tới người học: phần giới thiệu, 5–8 bài
tập được chấm từng bước, rồi bài kiểm tra trong một phiên riêng. Khi đi sai, người học
thấy hậu quả diễn ra trên bàn và thử lại ngay; hệ chỉ báo kết quả thô cho Kiểm tra thành
thạo. Đây là vòng ngắn 5–15 phút của iChess, nơi Pillar 1 (hậu quả) và Pillar 3 (lộ
trình) gặp nhau.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Giáo trình, Bàn cờ tương tác, Xem hậu quả & tua lại, Luật cờ` (+ Tích hợp Stockfish, mềm)

## Overview

Trình chạy bài học là hệ **đưa một bài của Giáo trình tới người học và chấm từng
bước**. Nó chạy phần giới thiệu, rồi lần lượt từng bài tập: đặt vị trí lên Bàn cờ,
nhận nước của người học, quyết nước đó đúng hay sai theo luật chấm của Giáo trình
(4 dạng bài tập), cho đối thủ đáp theo kịch bản hoặc theo Stockfish, và báo kết quả
từng bài. Khi người học đi sai ở bài `find-move`, nó mở một phiên Xem hậu quả để họ
thấy điều gì xảy ra trên bàn, rồi cho "Thử lại" ngay.

Hệ có hai chế độ dùng chung một bộ máy: **luyện tập** (phần giới thiệu, 5–8 bài tập,
có gợi ý thói quen và Xem hậu quả) và **kiểm tra** (các `checkExercises` của bài, tách
khỏi luyện tập; chi tiết khác biệt ở Core Rules). Hệ chỉ **báo kết quả thô** (đúng/sai
từng bài, số lần thử). Nó không quyết khi nào người học đạt hay mở khóa bài sau (Kiểm
tra thành thạo), không lưu tiến độ (Lưu trên máy), không vẽ bàn (Bàn cờ), không tự
sinh hậu quả (Xem hậu quả) và không định nghĩa độ mạnh của bot (Tích hợp Stockfish).

Với người học, đây là lúc "người thầy ngồi cạnh" (Core Fantasy): bạn thử, thấy điều
gì xảy ra, rồi thử lại ngay mà không mất gì. Hệ giữ vòng ngắn 5–15 phút của concept
chạy trơn: giới thiệu ngắn → bài tập khó dần → "thêm một bài nữa". Nó phục vụ Pillar 1
(cho thấy hậu quả trước, giải thích sau), Pillar 3 (học đúng thứ tự giáo trình) và
Pillar 4 (gợi ý nhắc thói quen, không đưa đáp án).

## Detailed Design

### Core Rules

**Phiên**

1. **Mở phiên.** Hệ gọi (Màn hình chính, theo quyết định mở khóa của Kiểm tra thành
   thạo) mở một phiên bằng `lessonId` và `mode`, với `mode` là `practice` hoặc `check`.
   - Mỗi lúc chỉ có một phiên.
   - Hệ **không** kiểm tra bài đã mở khóa hay chưa, vì đó là việc của hệ gọi.
   - Bài không có hoặc không ở trạng thái `published` thì phiên bị từ chối với lỗi
     `lesson-unavailable`. Không có phiên nào được tạo.
   - `practice` chạy `intro` rồi đến `exercises`, theo thứ tự trong Giáo trình. `check`
     chạy `checkExercises` theo thứ tự và không có intro.
2. **Không có đấu thật.** Mọi yêu cầu gửi Xem hậu quả đều mang `gameMode = none`. Hệ
   không bao giờ chạy trong ván xếp hạng (Pillar 5).
3. **Giới thiệu** (chỉ `practice`).
   - Mỗi bước hiện chữ của khóa i18n. Nếu bước có FEN thì bàn hiện vị trí đó ở chế độ
     `view` qua `showFrame`, kèm chú thích của tác giả, `motion = instant`, không có
     `lastMove`. `checkSquare` do hệ hỏi Luật cờ.
   - Bước không có FEN giữ nguyên vị trí của bước trước. Nếu chưa có vị trí nào thì
     bàn hiện vị trí đầu của bài tập đầu tiên, không chú thích.
   - Người học bấm **Tiếp** / **Lùi** để qua từng bước. **Bỏ qua giới thiệu** luôn có,
     vì hệ không biết người học đã xem intro chưa: đó là dữ liệu tiến độ.
   - `orientation` của phần giới thiệu là bên đi trước ở FEN của bài tập đầu tiên. Từ
     bài tập 1 trở đi, `orientation` theo **từng bài tập** (quy tắc 4). Bên đi trước luôn
     là người học (Giáo trình, Edge Cases).

**Một bài tập**

4. **Dựng bài tập.**
   - Hệ tạo ván từ `fen` qua Luật cờ:
     - `free-move` dùng chế độ `free-move` (`chess-rules.md` Core Rules 10–12).
     - `find-move`, `select-square` và `play-to-goal` dùng chế độ hòa `auto`
       (`play-to-goal` bắt buộc dùng `auto`; Giáo trình, Edge Cases).
   - Hệ đặt ván lên bàn bằng `setGame(game, instant)`. Với `select-square`, bàn dùng
     chế độ `select` thay cho `play`.
   - `movableSide` là bên của người học, và `showLegalMoves` bật ở cả hai `mode`: chấm
     ô hợp lệ là luật cờ, không phải gợi ý.
   - `orientation` của bàn là bên đi trước ở FEN của **bài tập đó**, nên bài tập 1 Trắng
     đi trước rồi bài tập 4 Đen đi trước thì người học luôn ở phía dưới bàn. Giáo trình
     không buộc cả bài cùng một bên (chỉ buộc người học đi trước ở từng bài tập). Bàn đổi
     hướng giữa hai bài tập bằng một phiên bàn mới cho mỗi bài tập (`interactive-board.md`
     Core Rule 1; Open Questions 10). Dựng lại bài tập hay vị
     trí của lượt (quy tắc 7) giữ nguyên hướng của bài tập đó.
   - Hệ hiện khóa đề bài. Gợi ý thói quen **ẩn** lúc đầu.
5. **Chấm theo dạng.** Hệ cài đúng luật chấm của Giáo trình (Core Rules 7–8, Formulas
   2 và 4); hệ không thêm luật nào.
   - **`find-move`**: hệ giữ `turn` và `path`, tức các nước được chấp nhận đã đi. Nhận
     `move-played` thì xét theo thứ tự:
     1. Nước nằm trong danh sách chấp nhận của lượt (tại `path`): lượt đúng. Nếu đây là
        lượt cuối thì `goal` luôn thỏa (build đã kiểm mọi đường đi chấp nhận, Giáo trình
        Core Rules 10) và bài tập **đạt**. Nếu chưa phải lượt cuối, hệ gọi
        `applyExternalMove(nước đáp)` ngay; bàn tự xếp hàng sau hoạt ảnh của nước vừa
        đi. Sau đó hệ tăng `turn` và thêm nước vào `path`. Với `material-gain` ở lượt
        cuối, hệ chơi nước đáp xong mới xét `goal`.
     2. Nước không có trong danh sách nhưng hoàn thành ngay một mục tiêu tức thời: bài
        tập **đạt** ngay.
     3. Còn lại: **sai** (quy tắc 7).
   - **`select-square`**: bàn ở chế độ `select` phát `square-tapped`.
     - `one`: chấm ngay ở lần chạm đầu.
     - `all`: chạm để chọn hoặc bỏ chọn; hệ gửi tập ô đang chọn để bàn vẽ dấu trung
       tính. Người học bấm **Xong** để chấm: đúng khi tập đang chọn bằng đúng tập ô
       đúng.
   - **`play-to-goal`**: sau mỗi nước của người học, hệ xét mục tiêu tức thời và việc
     ván kết thúc. Nếu chưa kết thúc:
     - Hệ đặt `movableSide = none` và gửi Stockfish yêu cầu `play` với tên mức của bài
       tập, owner `lesson-runner`, FEN gốc của bài tập kèm `moves` là các nước đã đi từ
       FEN đó.
     - Nhận nước thì hệ gọi `applyExternalMove` rồi trả `movableSide` cho người học.
     - `material-gain` và `maxMoves` đo theo Giáo trình Formulas 2 và 4.
   - **`free-move`**: không có đối thủ; người học đi liên tiếp. Bài tập đạt khi mục
     tiêu thỏa; thất bại khi hết `maxMoves` (nếu có) hoặc khi người học không còn nước
     hợp lệ (Giáo trình, Core Rules 7).
6. **Đạt.** Bàn bị khóa (`movableSide = none`). Hệ hiện "Đúng" và nút **Tiếp** để sang
   bài tập kế; người học quyết nhịp, không có hẹn giờ.
7. **Sai, ở `practice`.**
   - **`find-move`**: hệ khóa bàn rồi mở phiên Xem hậu quả `exercise` với:
     - `fen` = vị trí của lượt (`P_before`), `m` = nước sai, `allowRetry = true`,
       `gameMode = none`;
     - `author_line` = tra `refutations` theo (`turn`, `path`, `m`), không có thì danh
       sách rỗng;
     - `habit_hint_keys` = `habitHints` của bài tập.
   - Khi phiên báo kết thúc, dù là `retry-requested`, `dismissed` hay `cancelled` do
     chính hệ này hủy, hệ dựng lại vị trí của lượt, mở một **phiên bàn `play` mới**
     (`orientation`, `movableSide`, `showLegalMoves` như quy tắc 4) rồi gọi
     `setGame(game, instant)` (cross-review 2026-12-08, C-03). Ván được dựng lại từ `fen` bằng cách áp các nước chấp
     nhận theo `path` cùng các nước đáp, nên dấu nước vừa đi vẫn đúng. Người học đi
     lại lượt đó.
   - Nếu phiên kết thúc với `shown = false` (lý do `nothing-to-show` hoặc
     `unavailable`), hệ hiện thêm "Chưa đúng" vì người học chưa thấy gì.
   - **`select-square`, `play-to-goal`, `free-move`**: hệ hiện "Chưa đúng" rồi dựng
     lại bài tập từ đầu.
   - Ở mọi dạng, lần sai đầu tiên làm **gợi ý thói quen hiện ra** và giữ đến hết bài
     tập: tên thói quen từ danh mục, không bao giờ là đáp án (Pillar 4). Bài tập không
     có `habitHints` thì không hiện gì. Lần sai đầu tiên cũng làm hiện nút **Bỏ qua bài
     tập**. Số lần thử lại không giới hạn.
8. **Sai, ở `check`.** Không có gợi ý, không có thử lại, không có nút bỏ qua.
   - **`find-move`**: hệ mở phiên Xem hậu quả như quy tắc 7 nhưng với
     `allowRetry = false`. Phiên kết thúc với bất kỳ sự kiện nào thì bài tập tính
     **sai**.
   - Các dạng còn lại tính **sai** ngay.
   - Sau đó hệ hiện "Chưa đúng" và nút **Tiếp**.
9. **Không có engine.** Bài `play-to-goal` mà Stockfish trả `engine-unavailable`, lúc
   dựng hay giữa chừng, thì bài tập kết thúc với kết quả `unavailable`. Hệ hiện thông
   báo ngắn rồi hiện **Tiếp**; bài học không bị chặn. Ba dạng còn lại không cần engine.
   Riêng phiên Xem hậu quả của `find-move` có thể tự báo `unavailable`, và trường hợp
   đó xử lý theo quy tắc 7–8.

**Kết quả**

10. **Kết quả thô của từng bài tập.**
    - `practice`: `solved-first-try`, `solved-after-retry` (kèm `wrongTries`) hoặc
      `not-solved` (người học bỏ qua).
    - `check`: `correct` hoặc `wrong`.
    - Cả hai: `unavailable`.
    - `wrongTries` đếm một cho mỗi nước sai (`find-move`, mọi lượt) hoặc mỗi lần thất
      bại của các dạng khác.
11. **Sự kiện kết thúc phiên**, đúng một sự kiện cho mỗi phiên:
    - `practice-complete` / `check-complete`: phát **khi người học bấm Tiếp ở bài tập
      cuối** (vào `complete`), không phải lúc bài tập cuối vừa có kết quả. Người học
      đóng tab hoặc rời bài ở màn "Đúng" / "Chưa đúng" của bài cuối thì phiên là
      `abandoned` và kết quả mất (quy tắc 6: người học quyết nhịp). Mang `lessonId`,
      `version`, `mode` và danh sách kết quả theo thứ tự bài tập. `version` giúp Kiểm tra thành thạo xử lý
      bài bị sửa (Giáo trình OQ 1).
    - `abandoned`: người học rời bài, hệ gọi đóng phiên, hoặc một phiên mới thay phiên
      này. Mang các kết quả đã có. Kèm theo đó hệ hủy yêu cầu Stockfish đang chờ (cùng
      owner) và hủy phiên Xem hậu quả đang mở.
    - **`exercise-result`** (thêm 2026-12-08 cho `feedback-audio.md`): không phải sự kiện kết
      thúc phiên; phát mỗi lần vào trạng thái `exercise-done`, mang `lessonId`, `mode`, chỉ số
      bài tập và kết quả thô (quy tắc 10). Khi kết quả đến từ một nước trên bàn (nước giải của
      người học, hoặc nước đáp kết thúc bài), hệ phát `exercise-result` **sau `move-landed` của
      nước đó** (từ listener `move-landed`), không phát trong lúc xử lý `move-played`: bus chạy
      lồng theo chiều sâu (ADR-0001 §4) nên phát sớm làm tiếng "làm đúng" kêu trước tiếng nước
      đi (ADR-0010 §3). Kết quả không đến từ nước nào (Bỏ qua, `unavailable`, sai ở `check` qua
      Xem hậu quả) phát như cũ.
    - MVP không tiếp tục bài dở. Lần sau bài chạy lại từ đầu (từ intro với `practice`).
12. **Hết luyện tập.** Sau `practice-complete`, hệ hiện màn tổng kết với nút **Làm bài
    kiểm tra** và nút rời đi. Bấm **Làm bài kiểm tra** thì hệ gọi mở một phiên `check`
    mới. Hệ không tự chuyển sang `check`, vì khi nào được kiểm tra là việc của Kiểm tra
    thành thạo.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `idle` | Không có phiên | `intro` (`practice`) hoặc `learner-turn` (`check`) khi mở phiên hợp lệ; bị từ chối (`lesson-unavailable`) thì không đổi |
| `intro` | Đang hiện bước giới thiệu thứ i; bàn ở `view` | `learner-turn` (bài tập 1) khi qua bước cuối hoặc **Bỏ qua giới thiệu**; `ended` (`abandoned`) |
| `learner-turn` | Bàn ở `play` (hoặc `select`), chờ người học | `opponent-turn` sau nước đúng còn lượt hoặc nước của `play-to-goal`; `replay` khi `find-move` sai; `exercise-done` khi đạt, khi sai ở `check` (dạng khác `find-move`) hoặc khi **Bỏ qua bài tập**; ở lại `learner-turn` (dựng lại) khi sai ở `practice` (dạng khác `find-move`); `ended` (`abandoned`) |
| `opponent-turn` | Nước đáp theo kịch bản đang trượt, hoặc đang chờ Stockfish; `movableSide = none` | `learner-turn` khi nước đáp đã áp; `exercise-done` khi nước đáp làm bài kết thúc (đo `material-gain`, hết ván, hết `maxMoves`) hoặc engine báo `unavailable`; `ended` (`abandoned`) |
| `replay` | Phiên Xem hậu quả đang mở; bàn thuộc phiên đó | `learner-turn` (vị trí của lượt) khi phiên kết thúc ở `practice`; `exercise-done` (`wrong`) ở `check`; `ended` (`abandoned`, hủy phiên Xem hậu quả) |
| `exercise-done` | Bài tập đã có kết quả; hiện "Đúng" / "Chưa đúng" / thông báo `unavailable` và nút **Tiếp** | `learner-turn` (bài tập kế); `complete` khi bấm **Tiếp** ở bài tập cuối (phát `practice-complete` / `check-complete`); `ended` (`abandoned`) |
| `complete` | Đã phát `practice-complete` / `check-complete`; màn tổng kết | `ended` khi rời đi hoặc khi bấm **Làm bài kiểm tra**: phiên này kết thúc, hệ gọi mở phiên `check` mới |
| `ended` | Phiên đã đóng; đã phát đúng một sự kiện kết thúc | `idle` |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Giáo trình | vào | Bài (`intro`, `exercises`, `checkExercises`, `version`), luật chấm theo 4 dạng, tra `refutations` theo (`turn`, `path`, `move`), `habitHints` và danh mục thói quen | Giáo trình |
| Luật cờ | ra và vào | Tạo ván từ `fen` (chế độ hòa `auto` hoặc `free-move`); áp và kiểm tra nước; chiếu, chiếu hết, kết quả ván; dựng lại vị trí của lượt | Luật cờ |
| Bàn cờ tương tác | ra và vào | Ra: `play` / `view` / `select` (mới), `setGame`, `applyExternalMove`, `showFrame` (intro), `movableSide`, `orientation` (theo từng bài tập), tập ô đang chọn. Vào: `move-played`, `square-tapped` | Bàn cờ |
| Xem hậu quả & tua lại | ra và vào | Ra: yêu cầu `exercise` (`fen`, `m`, `allowRetry`, `gameMode = none`, `author_line`, `habit_hint_keys`). Vào: `retry-requested`, `dismissed`, `cancelled` kèm `shown` | Xem hậu quả |
| Tích hợp Stockfish | ra và vào | `play` theo tên mức, owner `lesson-runner`, kèm `moves`; hủy khi bỏ phiên. Vào: nước của bot hoặc `engine-unavailable` | Stockfish |
| Âm thanh phản hồi (`feedback-audio.md`) | ra | `exercise-result` (mỗi lần vào `exercise-done`), `practice-complete` | Âm thanh phản hồi |
| Kiểm tra thành thạo | ra | `practice-complete` / `check-complete` / `abandoned` kèm kết quả thô và `version` | Trình chạy bài học |
| Kiểm tra thành thạo | vào | `check-graded` (`verdict`, đúng / chấm được, `requiredCorrect`, `unlockedLessonId`) để màn tổng kết `check` hiện đạt / chưa đạt (`mastery-check.md` Core Rule 5, UI Requirements) | Kiểm tra thành thạo |
| Màn hình chính (`home-navigation.md`) | vào | Mở phiên (`lessonId`, `mode`); nhận sự kiện kết thúc để điều hướng | Trình chạy bài học |
| i18n (`i18n.md`) | vào | Chữ của đề bài, intro, thói quen và chữ phản hồi ("Đúng", "Chưa đúng") | i18n |

**→ becomes an ADR:** cách nạp dữ liệu bài học (gói sẵn hay theo bậc), thuộc ADR định
dạng file của Giáo trình.

*Chế độ `select`, `square-tapped` và `setSelection` đã có trong `interactive-board.md`
(Core Rule 2, AC 47). Cách đổi `orientation` giữa hai bài tập đã chốt: mỗi bài tập một phiên
bàn mới (Open Questions 10 đã trả lời). `game-designer`, `ux-designer`, `ui-programmer` không được tham vấn — Lean mode. Xem
lại thủ công trước khi vào production.*

## Formulas

**Không có công thức riêng.** Hệ không định nghĩa luật số nào: số lần thử lại không
giới hạn, không có độ trễ hay hẹn giờ, và `wrongTries` chỉ là số đếm thô (Core Rules
10). Các phép đo hệ dùng lấy nguyên từ Giáo trình: `material_gain_met` (Formulas 2,
kèm thời điểm đo và "không chốt sớm") và `move_limit_reached` (Formulas 4). Nếu chơi
thử cho thấy cần một khoảng dừng trước nước đáp hay nước của bot (Open Questions), nó
sẽ thành công thức và tuning knob ở đây.

## Edge Cases

**Phiên**

- **If hệ gọi mở phiên mới khi đang có phiên**: phiên cũ kết thúc `abandoned` (hủy yêu
  cầu Stockfish và phiên Xem hậu quả của nó), rồi phiên mới mở.
- **If người học đóng tab hoặc tải lại trang**: không bảo đảm có sự kiện nào; không có
  gì được lưu. Lần sau bài chạy lại từ đầu (Core Rules 11).
- **If phiên bị bỏ (`abandoned`) lúc đang chờ Stockfish**: yêu cầu bị hủy theo owner
  `lesson-runner`; nước trả muộn bị bỏ (`stockfish-integration.md` Core Rules).
- **If bài có `intro` rỗng**: `practice` bắt đầu thẳng ở bài tập 1.
- **If FEN của một bước intro bị Luật cờ từ chối**: hiện chữ của bước, giữ vị trí trước
  đó và ghi log cho tác giả. Lý do: kiểm tra lúc build của Giáo trình chỉ ghi FEN của
  bài tập (xem Open Questions).

**Bài tập**

- **If hai bài tập liên tiếp có bên đi trước khác nhau** (bài 3 Trắng, bài 4 Đen): bàn đổi
  `orientation` sang Đen khi dựng bài tập 4 (Core Rules 4); người học luôn ở phía dưới.

**`find-move`**

- **If người học phong cấp thành quân khác với quân trong danh sách** (ví dụ `e7e8n`
  thay `e7e8q`): UCI khác nên không nằm trong danh sách; tính đúng chỉ khi hoàn thành
  ngay mục tiêu tức thời, ngược lại là sai.
- **If nước sai làm ván kết thúc** (ví dụ hết nước thay vì chiếu hết): vẫn là sai; Xem
  hậu quả mở từ `P_before` như mọi nước sai.
- **If nước sai ở lượt `t > 1`**: `fen` gửi Xem hậu quả là vị trí của lượt đó, không
  phải FEN đầu bài; `author_line` tra theo (`t`, `path`, `m`). Thử lại đưa về đúng vị
  trí đó.
- **If người học đi lại đúng nước sai cũ**: tính thêm một lần sai và mở lại Xem hậu
  quả; không có lối tắt "đã xem rồi".
- **If Xem hậu quả từ chối yêu cầu** (`invalid-request`, không có phiên): xử lý như
  phiên kết thúc với `shown = false`: hiện "Chưa đúng", về vị trí của lượt (ở `check`:
  tính sai); vẫn tính `wrongTries`; ghi log.

**`select-square`**

- **If chế độ `all` và chưa chọn ô nào**: nút **Xong** bị tắt, nên không có lần chấm
  rỗng và không mất một lần thử.
- **If chế độ `one` và chạm sai ở `practice`**: tính sai, xóa lựa chọn, người học chọn
  lại.

**`play-to-goal`**

- **If nước của bot kết thúc ván** (chiếu hết người học, hòa): mục tiêu tức thời thì
  thất bại; `material-gain` thì đó là điểm đo (Giáo trình Formulas 2).
- **If ván đã kết thúc sau nước của người học**: hệ không gửi `play` cho Stockfish.
- **If Stockfish đang nạp**: hệ chờ trong `opponent-turn` và hiện chỉ báo chờ (UI
  Requirements). Engine báo `engine-unavailable` thì bài tập thành `unavailable` (Core
  Rules 9).
- **If Stockfish trả `unknown-level`** (build đáng lẽ đã chặn): xử lý như `unavailable`
  và ghi log lỗi.
- **If người học thử lại sau khi thất bại ở `practice`**: bài tập dựng lại từ FEN gốc.
  Bot có thể đi khác lần trước vì có yếu tố ngẫu nhiên (`stockfish-integration.md` F3);
  đây là hành vi chấp nhận.

**`free-move`**

- **If người học hết nước hợp lệ giữa chừng**: thất bại ngay, không đợi `maxMoves`
  (Giáo trình).

**Kết quả**

- **If người học bấm Bỏ qua bài tập**: chỉ có khi đang ở `learner-turn`, không có khi
  Xem hậu quả đang mở. Kết quả `not-solved`, sang `exercise-done`.
- **If mọi bài tập của phiên đều `unavailable`**: phiên vẫn phát `practice-complete` /
  `check-complete` với toàn `unavailable`. Kiểm tra thành thạo quyết điều đó nghĩa là
  gì (với `check`: kết quả `ungraded`, `mastery-check.md` Formulas 1).
- **If phiên `check` bị bỏ giữa chừng**: phát `abandoned` kèm kết quả một phần, không
  bao giờ phát `check-complete`. Hệ gọi không được coi đó là một lần kiểm tra.

> `systems-designer` not consulted — Lean mode. Review manually before production.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | GDD |
|---|---|---|---|
| Giáo trình & dữ liệu bài học | **Cứng** | Bài (`intro`, `exercises`, `checkExercises`, `version`, `status`), luật chấm 4 dạng và mục tiêu (Core Rules 7–8, Formulas 2, 4), tra `refutations` theo (`turn`, `path`, `move`), `habitHints` | `curriculum.md` |
| Luật cờ | **Cứng** | Tạo ván từ `fen` (chế độ hòa `auto`, chế độ `free-move`), áp và kiểm tra nước, chiếu, chiếu hết, kết quả ván, hết nước hợp lệ | `chess-rules.md` |
| Bàn cờ tương tác | **Cứng** | `play` (`setGame`, `applyExternalMove`, `move-played`, `movableSide`, `orientation`, `showLegalMoves`), `view` (`showFrame` cho intro), `select` + `square-tapped` + `setSelection` (đã có); đổi `orientation` giữa hai bài tập bằng phiên bàn mới mỗi bài tập (Open Questions 10, đã trả lời) | `interactive-board.md` |
| Xem hậu quả & tua lại | **Cứng** (Pillar 1; suy giảm được) | Phiên `exercise` cho `find-move` sai; sự kiện kết thúc kèm `shown`. Gọi là Cứng vì thiếu nó là mất Pillar 1, nhưng bài vẫn chạy: thiếu hoặc bị từ chối thì hệ chỉ hiện "Chưa đúng" (Edge Cases) | `consequence-replay.md` |
| Tích hợp Stockfish | **Mềm** | `play` theo tên mức, owner `lesson-runner`, kèm `moves`; chỉ cho `play-to-goal`. Thiếu engine thì bài tập đó là `unavailable` (Core Rules 9) | `stockfish-integration.md` |
| i18n | **Cứng** | Chữ của đề bài, intro, thói quen, phản hồi | `i18n.md` |
| Kiểm tra thành thạo & mở khóa | **Mềm** | `check-graded` cho màn tổng kết `check`. Thiếu thì chỉ hiện kết quả từng bài tập | `mastery-check.md` |

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Kiểm tra thành thạo & mở khóa | **Cứng** | `practice-complete` / `check-complete` / `abandoned` kèm kết quả thô và `version` (`mastery-check.md`) | MVP |
| Màn hình chính & điều hướng | **Cứng** | Mở phiên (`lessonId`, `mode`), sự kiện kết thúc để điều hướng, nút **Làm bài kiểm tra** | MVP |
| Âm thanh phản hồi | **Mềm** | `exercise-result` (mỗi lần vào `exercise-done`), `practice-complete` (`feedback-audio.md` quy tắc 5–6) | MVP |
| Bài xếp lớp | **Cứng** | Chạy bài tập ở chế độ kiểm tra (cách dùng chính xác do GDD đó quyết) | Full Vision |

**Không phụ thuộc trực tiếp:**

- Phát hiện lỗi: bài tập dùng chấm của Giáo trình, không dùng Phát hiện lỗi.
- Âm thanh phản hồi cho **tiếng đi quân**: đến từ `move-landed` của Bàn cờ, không qua hệ này (tiếng làm đúng thì có, xem bảng trên).
- Lưu trên máy: hệ không lưu gì; Kiểm tra thành thạo lưu kết quả.
- Phân tích sau ván: nút mở bài của nó gửi yêu cầu cho Màn hình chính (`home-navigation.md`
  quy tắc 10), Màn hình chính mở phiên `practice` ở hệ này như mọi lần mở bài; hệ này không
  nhận gì trực tiếp từ Phân tích sau ván (`post-game-analysis.md` OQ 7).

**Đồng bộ hai chiều:**

- `stockfish-integration.md`, `curriculum.md`, `consequence-replay.md`, `mastery-check.md`,
  `home-navigation.md`, `feedback-audio.md`: đã ghi hệ này (kiểm tra ở review 2026-12-08).
- `interactive-board.md`: chế độ `select` đã có. Cách đổi `orientation` giữa hai bài tập đã
  chốt: mở một phiên bàn mới cho mỗi bài tập (`interactive-board.md` Core Rule 1, OQ 14;
  cross-review 2026-12-08, C-12).
- `feedback-audio.md`: giả định `practice-complete` đến trong khoảng W≈300ms sau
  `exercise-result` của bài cuối không còn đúng, vì `practice-complete` chỉ phát sau khi
  người học bấm **Tiếp** (Core Rules 11). Nhánh "thay `correct` bằng `complete`" thực tế
  không bao giờ chạy ở `practice`; đã ghi ở `feedback-audio.md` quy tắc 5–6 và AC 7.

## Visual/Audio Requirements

*Chưa có art bible; soạn từ Visual Identity Anchor ("Sơ đồ sách giáo khoa", màu là ngữ
nghĩa) và quy ước của Bàn cờ. Lens `art-director` áp dụng trong phiên (Lean: không gọi
agent).*

**1. Phản hồi cho từng sự kiện** (mọi phản hồi nằm **ngoài bàn**, trong khung bài tập;
bàn không có dấu ✗, dấu tích hay chữ "SAI", theo `interactive-board.md`):

| Sự kiện | Hiện | Màu / ký hiệu |
|---|---|---|
| Đạt | Dòng "Đúng" và nút **Tiếp** | Màu `safe` (xanh lá) **kèm** ký hiệu hình tròn của `safe`, để không chỉ dựa vào màu |
| Chưa đúng (`practice` và `check`) | Dòng "Chưa đúng", không âm điệu chê trách | **Trung tính**, không dùng đỏ. Đỏ là `threat`/hậu quả; một lần sai không phải đe dọa, và người học có thể là trẻ nhỏ (concept, rủi ro) |
| Gợi ý thói quen hiện ra | Dòng tên thói quen (ví dụ "Đối thủ muốn gì?") dưới đề bài; hiện tức thì, không nhấp nháy | Màu `idea` (xanh dương) **kèm** ký hiệu hình thoi của `idea`: thói quen là ý tưởng để mang theo |
| Đang chờ nước của bot (`play-to-goal`) | Chỉ báo chờ nhỏ cạnh bàn | Trung tính |
| `unavailable` | Một dòng ngắn "Bài này cần máy cờ, tạm bỏ qua" | Trung tính |
| Hết luyện tập / kiểm tra | Màn tổng kết liệt kê kết quả từng bài tập | Ký hiệu như hai dòng đầu; không pháo hoa, không phần thưởng ngẫu nhiên (anti-pillar) |

**2. Chuyển động:** hệ không có hoạt ảnh riêng. Nước đi và nước đáp trượt theo Bàn cờ
(F2). Dựng lại bài tập hay vị trí của lượt luôn là `instant`, vì "Thử lại" phải tức thì.
Không rung, không đổi màu cả màn hình.

**3. Âm thanh:** hệ **không tự phát âm thanh**. Tiếng đi quân đến từ `move-landed` của
Bàn cờ. Âm thanh phản hồi (`feedback-audio.md` quy tắc 5–6) phát tiếng nhẹ khi bài tập được
giải và khi xong luyện tập, im khi "Chưa đúng"; hệ cung cấp `exercise-result` (quy tắc 11).

**4. NOT SOURCEABLE:** giá trị màu, cỡ chữ, độ tương phản và chỉ báo chờ cụ thể chưa có
nguồn. Không có art bible, và `docs/engine-reference/web/` không có trang về UI.

> 📌 **Asset Spec** — Visual/Audio requirements are defined. After the art bible is
> approved, run `/asset-spec system:lesson-runner` to produce per-asset visual
> descriptions, dimensions, and generation prompts from this section.

## Game Feel

**Cảm giác mong muốn:** "thử ngay, không mất gì" (concept, Recovery from failure).
Người học là người quyết nhịp.

- **Thử lại tức thì:** sau khi Xem hậu quả kết thúc, vị trí của lượt hiện ngay
  (`instant`), không màn chuyển và không đếm ngược. Không có gì đứng giữa "thấy hậu
  quả" và "đi lại".
- **Không hẹn giờ:** không tự sang bài, không đồng hồ, không điểm tốc độ (anti-pillar
  "tốc độ giải đố trên sự hiểu"). Người học bấm **Tiếp**.
- **Lần đầu là của người học:** gợi ý chỉ hiện sau lần sai đầu tiên, nên lần thử đầu
  luôn là suy nghĩ của chính họ (Pillar 4).
- **Nước đáp có nhịp tự nhiên:** nước đáp theo kịch bản xếp hàng sau hoạt ảnh của nước
  người học (Bàn cờ Core Rule 10), không xuất hiện cùng lúc. Có cần thêm khoảng dừng hay
  không thì chơi thử quyết (Open Questions; chưa có số).
- **Sai là thông tin, không phải hình phạt:** "Chưa đúng" trung tính, số lần sai không
  hiện cho người học trong lúc làm.

*Không có ngưỡng ms nào ở đây vì chưa có nguồn. `game-designer`, `ux-designer`,
`art-director` không được tham vấn bằng agent — Lean mode. Xem lại thủ công trước khi
vào production.*

## UI Requirements

Hệ sở hữu **màn hình bài học** (khung quanh bàn cờ dùng chung). Nút điều khiển phát lại
thuộc Xem hậu quả; bàn thuộc Bàn cờ.

- **Luôn hiện:** tên bài và vị trí trong lộ trình (Pillar 3); nhãn chế độ "Luyện tập" /
  "Kiểm tra"; tiến độ "Bài tập k/N"; nút rời bài (phát `abandoned`).
- **Giới thiệu:** chữ của bước, **Tiếp**, **Lùi** (tắt ở bước 1), **Bỏ qua giới thiệu**.
- **Bài tập:** đề bài; dòng gợi ý thói quen (ẩn tới lần sai đầu, chỉ `practice`); **Bỏ
  qua bài tập** (sau lần sai đầu, chỉ `practice`, chỉ ở `learner-turn`); **Xong** cho
  `select-square` `all` (tắt khi chưa chọn ô); chỉ báo chờ khi chờ bot.
- **Kết quả bài tập:** dòng "Đúng" / "Chưa đúng" / `unavailable` và **Tiếp**.
- **Tổng kết:** kết quả từng bài tập (ký hiệu Visual/Audio §1); ở `practice`: **Làm bài
  kiểm tra** và nút rời đi; ở `check`: chỉ nút rời đi. Đạt hay chưa đạt kiểm tra là thông
  điệp của Kiểm tra thành thạo, hiện theo `check-graded` (`mastery-check.md` UI
  Requirements).
- **Chữ:** mọi chuỗi qua i18n (khóa của hệ này dạng `runner.<phần>`, theo `i18n.md`; gồm cả
  chữ màn tổng kết `check`).
- **NOT SOURCEABLE:** bố cục trên điện thoại và máy tính, kích thước vùng chạm, điều
  khiển bằng bàn phím và trình đọc màn hình. `docs/engine-reference/web/` không có trang
  về UI, và chưa có `design/accessibility-requirements.md`.

> **📌 UX Flag — Trình chạy bài học**: hệ này có yêu cầu giao diện. Ở Phase 4
> (Pre-Production), chạy `/ux-design` cho màn hình bài học và màn tổng kết **trước** khi
> viết epic. Story liên quan giao diện nên trích `design/ux/[screen].md`, không trích
> thẳng GDD.

## Cross-References

| GDD | Nội dung tham chiếu | Dùng ở đâu trong GDD này |
|---|---|---|
| `curriculum.md` | Cấu trúc bài (Core Rules 2), luật 4 dạng bài tập và mục tiêu (Core Rules 7–8), `refutations` theo (`turn`, `path`, `move`), danh mục thói quen (Core Rule 6), `published` (States), Formulas 2 và 4; "việc cho làm lại thuộc Trình chạy bài học" | Core Rules 1, 4–10; Formulas; Edge Cases |
| `interactive-board.md` | `play`/`view`, `setGame`, `applyExternalMove`, `move-played`, hàng đợi FIFO trong `animating` (Core Rule 10), không có dấu ✗ trên bàn; chế độ `select` (Core Rule 2) | Core Rules 3–7; Visual/Audio; AC 23 |
| `consequence-replay.md` | Lược đồ yêu cầu `exercise` (Core Rule 1), `allowRetry`, `gameMode`, sự kiện kết thúc kèm `shown` (Core Rule 8), hệ gọi mở lại bàn sau phiên | Core Rules 2, 7–8; Edge Cases |
| `stockfish-integration.md` | `play` theo tên mức kèm `moves`, hủy theo owner, `engine-unavailable`, `unknown-level`, yếu tố ngẫu nhiên của bot (F3) | Core Rules 5, 9; Edge Cases |
| `chess-rules.md` | Tạo ván với chế độ hòa `auto`, chế độ `free-move` (Core Rules 10–12), kết quả ván | Core Rules 4–5 |
| `game-concept.md` | Core Loop vòng ngắn, Recovery from failure, Pillar 1, 3, 4, 5, anti-pillar (tốc độ, phần thưởng ngẫu nhiên), Visual Identity Anchor | Overview; Game Feel; Visual/Audio |

## Acceptance Criteria

Loại: **[Unit]** Vitest, bàn cờ, Xem hậu quả, Stockfish và dữ liệu bài học là bản giả
qua dependency injection · **[Int]** Bàn cờ và Luật cờ thật, Stockfish giả · **[UI]** ảnh
chụp giữ lại trong `production/qa/evidence/`.

Fixture (hàm factory trong thư mục test; FEN cụ thể được kiểm trên chess.js khi viết
test, GDD không ghi cứng): **`L1`**: bài `published`, intro 2 bước (bước 1 có FEN, bước
2 không), 5 bài tập, 3 `checkExercises`. **`F2`**: `find-move` 2 lượt; lượt 1 chấp nhận
A, nước đáp R; lượt 2 chấp nhận B (chiếu hết); nước sai X ở lượt 2 sau `path` [A] có
refutation `line` [Y].

**Phiên và giới thiệu**

1. **[Unit]** **GIVEN** `L1`, **WHEN** mở phiên `practice`, **THEN** trạng thái `intro`, bước 1 hiện qua `showFrame` với đúng FEN, `motion = instant`, không có `lastMove`; **WHEN** mở `check`, **THEN** trạng thái `learner-turn` ở `checkExercises[0]`, không gọi `showFrame` cho intro.
2. **[Unit]** **GIVEN** `lessonId` của bài `draft`, `retired` hoặc không tồn tại, **WHEN** mở phiên, **THEN** trả lỗi `lesson-unavailable`, trạng thái vẫn `idle`, không phát sự kiện kết thúc nào.
3. **[Unit]** **GIVEN** `L1` ở bước 1, **WHEN** bấm Tiếp, **THEN** bước 2 (không FEN) giữ nguyên vị trí của bước 1; **WHEN** bấm Bỏ qua giới thiệu ở bước 1, **THEN** vào `learner-turn` ở bài tập 1. **GIVEN** một bài có bài tập 1 Trắng đi trước và bài tập 2 Đen đi trước, **THEN** `orientation = w` ở bài tập 1 và `orientation = b` ở bài tập 2; **GIVEN** bài tập 1 Đen đi trước, **THEN** `orientation = b` từ bài tập 1 và ở các bước intro.
4. **[Unit]** **GIVEN** bài tập `free-move`, `select-square`, `find-move`, **WHEN** dựng từng bài, **THEN** ván `free-move` tạo ở chế độ `free-move`, hai bài còn lại ở chế độ hòa `auto`; bàn nhận `setGame(…, instant)` (với `select-square`: chế độ `select`); `movableSide` = bên đi trước; `showLegalMoves` bật ở cả `practice` lẫn `check`; gợi ý thói quen chưa hiện.

**Chấm**

5. **[Unit]** **GIVEN** `F2`, **WHEN** người học đi A, **THEN** `applyExternalMove(R)` được gọi đúng 1 lần, `turn` = 2, `path` = [A]; **WHEN** đi B, **THEN** `exercise-done` với `solved-first-try`.
6. **[Unit]** **GIVEN** `find-move` chiếu hết 1 nước có 2 nước chiếu hết, danh sách ghi 1, **WHEN** đi nước còn lại, **THEN** đạt ngay. **GIVEN** cùng bài mà người học phong cấp `e7e8n` trong khi danh sách ghi `e7e8q` và `e7e8n` không chiếu hết, **THEN** tính sai.
7. **[Unit]** **GIVEN** `find-move` mục tiêu `material-gain(3)` một lượt có nước đáp, **WHEN** người học đi nước chấp nhận, **THEN** nước đáp được áp **trước** khi có kết quả, và kết quả tính trên vị trí sau nước đáp.
8. **[Unit]** **GIVEN** `select-square` `one`, ô đúng e4, **WHEN** chạm d4, **THEN** sai ngay. **GIVEN** `all`, ô đúng {e4, d5}, **WHEN** chưa chọn ô nào, **THEN** Xong bị tắt; **WHEN** chọn {e4, d5} rồi Xong, **THEN** đạt; tập ô gửi bàn để vẽ dấu khớp tập đang chọn sau mỗi lần chạm.
9. **[Unit]** **GIVEN** `play-to-goal` mức `beginner-2`, **WHEN** người học đi nước 1, **THEN** Stockfish giả nhận đúng 1 yêu cầu `play` (mức `beginner-2`, owner `lesson-runner`, FEN gốc, `moves` = [nước 1]); `movableSide = none` cho tới khi nước của bot được áp bằng `applyExternalMove`. **GIVEN** nước của người học kết thúc ván, **THEN** không có yêu cầu `play` nào.
10. **[Unit]** **GIVEN** `free-move` mục tiêu `promote` mà Tốt duy nhất bị chặn sau nước 1, **WHEN** người học hết nước hợp lệ, **THEN** thất bại ngay (ở `practice`: dựng lại bài tập; ở `check`: `wrong`).
11. **[Unit]** (đồng hồ giả) **GIVEN** một bài tập vừa đạt, **THEN** `movableSide = none`, hiện "Đúng" và Tiếp; **WHEN** 60 000 ms trôi qua không bấm gì, **THEN** vẫn ở `exercise-done` (không tự sang bài).

**Sai ở `practice`**

12. **[Unit]** **GIVEN** `F2` sau `path` [A], **WHEN** đi X, **THEN** Xem hậu quả giả nhận đúng 1 yêu cầu: `source = exercise`, `fen` = vị trí sau A, R; `m = X`; `allowRetry = true`; `gameMode = none`; `author_line = [Y]`; `habit_hint_keys` = `habitHints` của bài. **WHEN** đi nước sai Z không có refutation, **THEN** `author_line = []`.
13. **[Unit]** **GIVEN** phiên Xem hậu quả của bước trên, **WHEN** phiên báo `retry-requested`, **hoặc** `dismissed` (`learner`), **THEN** bàn nhận `setGame` (vị trí sau A, R; `instant`) và trạng thái `learner-turn` ở `turn` 2. **WHEN** phiên báo `shown = false`, **THEN** hiện thêm "Chưa đúng"; **WHEN** `shown = true`, **THEN** không hiện.
14. **[Unit]** **GIVEN** bài tập có `habitHints = [habit.opponent-wants]`, **WHEN** chưa sai lần nào, **THEN** gợi ý và Bỏ qua bài tập đều ẩn; **WHEN** sai lần 1, **THEN** cả hai hiện và còn hiện sau lần thử lại kế tiếp. **GIVEN** `habitHints` rỗng, **THEN** không hiện gợi ý.
15. **[Unit]** **GIVEN** `select-square` ở `practice`, **WHEN** sai 10 lần rồi đúng, **THEN** kết quả `solved-after-retry`, `wrongTries = 10`; **WHEN** thay vào đó bấm Bỏ qua bài tập sau lần sai 1, **THEN** `not-solved`. **GIVEN** Xem hậu quả đang mở, **THEN** Bỏ qua bài tập không có.

**Sai ở `check`**

16. **[Unit]** **GIVEN** `F2` trong `checkExercises`, **WHEN** đi X, **THEN** yêu cầu Xem hậu quả có `allowRetry = false`; **WHEN** phiên báo bất kỳ sự kiện kết thúc nào, **THEN** kết quả `wrong`, hiện "Chưa đúng" và Tiếp. **GIVEN** `select-square` trong `check`, **WHEN** sai, **THEN** `wrong` ngay, không có lần chọn lại. Ở `check`, gợi ý và Bỏ qua bài tập không bao giờ hiện.

**Engine, kết quả, sự kiện**

17. **[Unit]** **GIVEN** `play-to-goal` và Stockfish giả trả `engine-unavailable` lúc dựng, **hoặc** ở nước 2, **hoặc** trả `unknown-level`, **THEN** kết quả `unavailable`, hiện Tiếp, bài tập kế vẫn chạy; trường hợp `unknown-level` ghi đúng 1 dòng log lỗi.
18. **[Unit]** **GIVEN** `L1` ở `practice`, **WHEN** làm 5 bài tập rồi bấm **Tiếp** ở bài cuối, **THEN** phát đúng 1 `practice-complete` mang `lessonId`, `version`, `mode = practice` và 5 kết quả theo thứ tự; trạng thái `complete`, hiện Làm bài kiểm tra. **WHEN** bấm Làm bài kiểm tra, **THEN** phiên kết thúc và hệ gọi nhận yêu cầu mở `check`; hệ này không tự vào bài tập kiểm tra nào. **GIVEN** bài tập cuối vừa có kết quả và chưa bấm Tiếp, **WHEN** hệ gọi đóng phiên, **THEN** phát `abandoned` (không `practice-complete`) kèm kết quả có tới bài cuối.
19. **[Unit]** **GIVEN** đang chờ Stockfish trong `opponent-turn`, **WHEN** hệ gọi đóng phiên, **THEN** phát đúng 1 `abandoned` kèm kết quả đã có, Stockfish giả nhận lệnh hủy cho owner `lesson-runner`, và nước trả về sau đó không được áp. **GIVEN** đang ở `replay`, **WHEN** mở phiên mới, **THEN** phiên cũ phát `abandoned` và phiên Xem hậu quả bị hủy **trước khi** phiên mới vào `intro`.
20. **[Unit]** **GIVEN** phiên `check` đã làm 2/3 bài, **WHEN** bỏ phiên, **THEN** phát `abandoned`, không bao giờ phát `check-complete`. **GIVEN** mọi bài tập đều `unavailable`, **THEN** vẫn phát `practice-complete` với toàn `unavailable`.
21. **[Unit]** **GIVEN** cả một phiên `practice` lẫn một phiên `check` có nước sai `find-move`, **THEN** mọi yêu cầu gửi Xem hậu quả đều có `gameMode = none`.
22. **[Unit]** **GIVEN** Xem hậu quả giả từ chối yêu cầu với `invalid-request`, **THEN** hiện "Chưa đúng", trạng thái `learner-turn` ở vị trí của lượt, `wrongTries` tăng 1, ghi 1 dòng log. **GIVEN** FEN của một bước intro bị Luật cờ từ chối, **THEN** chữ của bước vẫn hiện, vị trí giữ nguyên, ghi 1 dòng log.

**Liên hệ và giao diện**

23. **[Int]** **GIVEN** Bàn cờ và Luật cờ thật, `F2`, **WHEN** người học kéo-thả A, **THEN** R trượt sau khi A xong (hàng đợi của bàn), và thao tác của người học trong lúc R trượt bị bỏ qua; **WHEN** đi B, **THEN** hiện "Đúng".
24. **[UI]** Giữ lại ảnh chụp cho: bước intro có chú thích; `learner-turn` có gợi ý thói quen và nút Bỏ qua bài tập; `exercise-done` "Đúng" và "Chưa đúng"; chỉ báo chờ của `play-to-goal`; màn tổng kết `practice` có Làm bài kiểm tra.

**Sự kiện cho Âm thanh phản hồi**

25. **[Unit]** **GIVEN** `L1` ở `practice` và một phiên `check`, **WHEN** mỗi bài tập vào `exercise-done` (đạt, sai, bỏ qua, `unavailable`), **THEN** phát đúng 1 `exercise-result` mang `lessonId`, `mode`, chỉ số bài tập và kết quả thô (quy tắc 10); không phát lúc vào `learner-turn`, `replay` hay `complete`; bấm Tiếp không phát thêm `exercise-result`.

**Ghi chú:** không có tiêu chí cho công thức vì hệ không có công thức (Formulas). AC 8 và
phần `select-square` của AC 4, 15, 16 dùng chế độ `select` của Bàn cờ (đã có, AC 47 của Bàn cờ).
Không có ngưỡng thời gian hay cảm giác vì chưa có nguồn; xem Open Questions.

> `qa-lead` lens applied in-session (Lean mode: no agent spawned).

## Open Questions

| # | Câu hỏi | Ai trả lời | Khi nào |
|---|---|---|---|
| 1 | Có cần khoảng dừng trước nước đáp theo kịch bản hay nước của bot không? Nếu có, nó thành công thức và tuning knob | Chơi thử MVP | Sau lần chơi thử đầu tiên |
| 2 | Kiểm tra lúc build của Giáo trình (Core Rule 10) chỉ nói tới FEN của bài tập; FEN của bước intro có được kiểm không? | Giáo trình | Trước khi soạn nội dung MVP |
| 3 | ~~Bàn cờ cần chế độ `select`, sự kiện `square-tapped` và dấu ô đang chọn~~ **Đã giải quyết:** `interactive-board.md` Core Rule 2, AC 47 | Bàn cờ | Xong |
| 4 | ~~Kiểm tra thành thạo xử lý `not-solved`, `unavailable`, `wrongTries` thế nào; thông điệp đạt / chưa đạt trên màn tổng kết `check`~~ **Đã giải quyết 2026-12-07:** xem `mastery-check.md` Core Rules 4–5, Formulas, UI Requirements | GDD Kiểm tra thành thạo | Xong |
| 5 | Tiếp tục bài dở sau MVP | Lưu trên máy / hệ này | Vertical Slice |
| 6 | Tiếng cho "Đúng", "Chưa đúng", hết bài | GDD Âm thanh phản hồi | **Đã trả lời 2026-12-08:** `feedback-audio.md` quy tắc 5–6; sự kiện `exercise-result` (quy tắc 11) |
| 7 | Điều khiển bằng bàn phím và trình đọc màn hình cho màn hình bài học | `/ux-design` + yêu cầu tiếp cận | Pre-Production |
| 8 | Bài xếp lớp dùng hệ này thế nào (chế độ riêng hay `check`) | GDD Bài xếp lớp | Full Vision |
| 9 | Ngân sách thời gian từ nước đi tới phản hồi "Đúng" / "Chưa đúng" | Chơi thử MVP | Sau lần chơi thử đầu tiên |
| 10 | ~~Bàn đổi `orientation` giữa hai bài tập bằng cách nào: mở phiên bàn mới mỗi bài tập hay lệnh `setOrientation` (Bàn cờ Core Rules 1, 13 chỉ đặt hướng lúc mở phiên)~~ **Đã trả lời 2026-12-08:** mở một phiên bàn mới cho mỗi bài tập, phiên mới mang `orientation` của bài tập đó; không có `setOrientation` (`interactive-board.md` Core Rule 1; cross-review 2026-12-08, C-12) | Bàn cờ | Xong |
| 11 | ~~Màn tổng kết `check` hiện ngay rồi cập nhật khi `check-graded` đến, hay chờ verdict mới hiện~~ **Đã giải quyết 2026-12-08:** `check-graded` phát đồng bộ ngay khi xử lý `check-complete` (`mastery-check.md` Game Feel), nên màn hiện kết quả luôn, không chờ. Màn tổng kết `check` chỉ có thông điệp và nút rời đi (`mastery-check.md` UI Requirements) | Kiểm tra thành thạo | Xong |
