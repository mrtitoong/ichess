# Bàn cờ tương tác

> **Status**: In Review (was Approved 2026-12-04; reopened 2026-12-04 to add the `select` mode for `select-square` exercises, requested by `lesson-runner.md`; awaiting re-review)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-16 (ADR-0009 follow-ups: input, reduced motion, `select` tap rule)
> **Last Verified**: 2026-12-04
> **Implements Pillar**: Pillar 1 — Hậu quả dạy tốt hơn lời nói; Pillar 4 — Thói quen tư duy có tên; Pillar 5 — Đấu thật là đấu thật

## Summary

Bàn cờ tương tác là bàn cờ duy nhất của iChess: người học đi quân bằng kéo-thả hoặc chạm, còn mọi hệ khác (bài học, đấu với AI, xem hậu quả) hiện vị trí và chú thích lên chính bàn này. Bàn chỉ cho thả quân vào ô hợp lệ, vẽ chú thích theo vai trò ngữ nghĩa bằng màu kèm hình dạng cho người mù màu, và không biết gì về engine. Hệ này tồn tại để hậu quả (Pillar 1) có chỗ diễn ra trên một bàn sạch, đọc ngay được.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Luật cờ` (mềm: Giáo trình, chỉ từ vựng vai trò)

## Overview

Bàn cờ tương tác là màn hình bàn cờ duy nhất của iChess. Người học đi quân bằng kéo-thả hoặc chạm, và bàn chỉ cho thả quân vào ô mà Luật cờ báo là hợp lệ, nên người học không bao giờ thấy thông báo lỗi luật. Mọi hệ khác dùng chung bàn này thay vì tự vẽ: bài tập, ván đấu với AI và Xem hậu quả đều gửi vào một vị trí (FEN) cùng các chú thích theo **vai trò ngữ nghĩa** (`threat`, `safe`, `idea`). Bàn quyết định mỗi vai trò hiện bằng màu và hình dạng nào. Bàn trả ra nước người học vừa đi (UCI, kèm quân phong khi cần) và các cờ của nước đó để Âm thanh phản hồi chọn tiếng. Nếu không có hệ này thì app không có chỗ để đi quân, và hậu quả (Pillar 1) không có nơi diễn ra.

Cảm giác nhắm tới là một bàn sạch như sơ đồ trong sách cờ: đọc được vị trí ngay, màu chỉ xuất hiện khi mang nghĩa (Visual Identity Anchor). Bàn không tự tính điều gì về cờ: luật do Luật cờ, nước tốt do Stockfish, chọn chú thích nào để hiện do hệ gọi.

*(Đã quyết: SVG + DOM; nhập liệu và chuyển động ở ADR-0009.)*

## Detailed Design

### Core Rules

1. **Một bàn dùng chung, một phiên một lúc.** Mọi hệ hiện vị trí qua cùng một bàn. Hệ gọi mở **phiên** với: `mode` (`play`, `view` hoặc `select`, Core Rule 2), `orientation` (`w` hoặc `b`, mặc định là màu của người học), `showLegalMoves` (mặc định bật), `movableSide` (`w`, `b`, `both` hoặc `none`) và vị trí đầu. Mở phiên mới thay phiên cũ (phiên cũ kết thúc, không để lại gì trên bàn).
   - **Mở lại `play` sau Xem hậu quả.** Phiên `view` của Xem hậu quả đóng khi phiên đó kết thúc; bàn **không** tự quay về `play`. Hệ gọi (Đấu với AI, Trình chạy bài học) mở một phiên `play` mới (`orientation`, `movableSide`, `showLegalMoves`) rồi gọi `setGame(game, instant)` (cross-review 2026-12-08, C-03).
   - **Đổi hướng giữa hai bài tập.** Bàn không có lệnh `setOrientation`; hệ gọi mở một phiên mới cho mỗi bài tập, phiên mới mang `orientation` của bài tập đó (Trình chạy bài học quy tắc 4; cross-review 2026-12-08, C-12).
2. **Ba chế độ.**
   - **`play`**: bàn giữ một ván Luật cờ do hệ gọi đưa vào (`game`) và nhận nước đi của người học trên ván đó.
   - **`view`**: chỉ hiện các khung vị trí do hệ gọi gửi qua `showFrame` (Core Rule 10), không có ván, không nhận nước đi. Xem hậu quả dùng chế độ này; hết phiên thì tự rời `view`.
   - **`select`** (thêm 2026-12-04, cho bài `select-square` của Trình chạy bài học): bàn hiện vị trí của ván do hệ gọi đưa vào qua `setGame` và **không nhận nước đi** (không nhấc, không kéo quân). Mỗi lần chạm vào một ô (F1, kể cả ô có quân) bàn phát `square-tapped(ô)`; chạm ra ngoài bàn ("không có ô") thì không phát gì. Hệ gọi gửi `setSelection(danh sách ô)` và bàn vẽ dấu **trung tính** "ô đang chọn" trên đúng các ô đó (Visual/Audio). Bàn **không biết** ô nào đúng và không tự đổi tập ô đang chọn; chỉ `setSelection` mới đổi. Chạm = thả mà chưa vượt `drag_threshold_px` (F3); `square-tapped` mang ô tại điểm thả. Kéo (đã vượt ngưỡng) hoặc thao tác bị hủy thì không phát gì (ADR-0009 §2).
3. **Bàn không tự quyết luật.** Mọi câu hỏi về luật đi hỏi Luật cờ, đồng bộ: nước hợp lệ từ một ô, quân trên ô, bên đến lượt, trạng thái chiếu, cờ của nước vừa đi, kết quả ván. Bàn không giữ bản sao luật riêng. *(Giả định tạm: bàn áp nước lên `game` rồi báo hệ gọi; khớp `chess-rules.md` dòng "Bàn cờ tương tác: Vào: nước UCI (có quân phong)".)*
4. **Chỉ nhấc được quân của bên được đi.** Quân nhấc được khi nó thuộc `movableSide` **và** bên đó đang đến lượt. Quân khác không phản ứng gì, không có thông báo. Khi `movableSide = none` (bot đang nghĩ, đang xem hậu quả) cả bàn không nhận thao tác.
5. **Hai cách đi, cùng kết quả.**
   - **Nhấn vào quân đi được** (ở `ready` hoặc `selected`): quân được nhấc ngay, hiện ô đi hợp lệ nếu `showLegalMoves` bật, trạng thái `dragging`. Nếu đang chọn một quân khác thì lựa chọn chuyển sang quân vừa nhấn.
   - **Kéo-thả**: di chuyển từ điểm nhấn ≥ `drag_threshold_px` (F3) là kéo; **đã là kéo thì giữ là kéo** đến lúc thả, kể cả khi con trỏ quay lại gần điểm nhấn. Ô được thả lên tính theo F1. Thả hợp lệ thì đi (Core Rules 8, 9); thả sai hoặc ngoài bàn theo Core Rule 7; thả lại đúng ô xuất phát thì không đi, quân về chỗ và không còn quân nào được chọn.
   - **Chạm quân** (thả khi chưa vượt ngưỡng): nếu quân đó đã được chọn từ trước thì bỏ chọn (`ready`), nếu chưa thì chọn nó (`selected`).
   - **Chạm ô đích** khi đang chọn một quân: nếu ô đó là ô đến hợp lệ (ô trống hoặc quân đối phương bắt được) thì đi. Chạm quân đối phương hoặc quân không đi được mà ô đó không phải ô đến hợp lệ, chạm ô trống mà quân không đi tới được, hoặc chạm ngoài bàn thì bỏ chọn, không đi, không báo gì. Nhấn vào ô không có quân của mình đi được thì không nhấc gì: chỉ tính là chạm nếu thả mà chưa vượt ngưỡng, còn đã vượt ngưỡng thì bỏ qua cả thao tác (lựa chọn giữ nguyên).
   - Cách đi do thiết bị hay con trỏ kích hoạt cụ thể (sự kiện chuột, chạm, bút): Pointer Events trên phần tử gốc của bàn, `setPointerCapture`, `touch-action: none` (ADR-0009 §2).
6. **Gợi ý ô đi hợp lệ.** Khi một quân được nhấc hoặc chọn và `showLegalMoves` bật, bàn đánh dấu mọi ô đến hợp lệ của quân đó (một dấu cho ô trống, một dấu khác cho ô có quân bắt được). Đây là luật cờ, không phải lời khuyên nước tốt, nên không vi phạm Pillar 5. Hệ gọi có thể tắt (`showLegalMoves = false`). Quân không có nước hợp lệ vẫn chọn được và không hiện ô nào.
7. **Thả sai là im lặng.** Thả hoặc chạm vào ô không có trong danh sách hợp lệ thì quân về chỗ cũ ngay, không chữ, không âm thanh, không đổi màu bàn (khớp `chess-rules.md`). Quân **coi như đã ở nhà ngay**: trạng thái về `ready` lập tức và người học có thể nhấn lại quân ngay. Hình quân trượt về ô cũ trong `return_anim_ms` (F2) chỉ là hiệu ứng, không chặn thao tác; nếu người học nhấn lại trong lúc đó thì hiệu ứng bị cắt và quân theo con trỏ.
8. **Quân phong.** Nếu nước tới ô đích là nước phong cấp, bàn **chưa gửi gì** mà hiện bộ chọn bốn quân (Hậu, Xe, Tượng, Mã) ngay tại ô đích. Chọn xong mới áp nước (UCI có quân phong). Bỏ chọn (chạm ngoài bộ chọn) thì quân về chỗ cũ, không đi. Không có quân phong mặc định.
9. **Nước thành công.** Bàn áp nước lên `game`, rồi phát sự kiện `move-played` mang UCI, SAN và cờ của nước (bắt quân, chiếu, nhập thành, phong cấp, kết thúc ván). Nước do người học đi bằng kéo-thả không cần trượt quân (quân đã ở ô đích); nước bằng chạm hoặc nước từ ngoài thì trượt trong `move_anim_ms` (F2).
10. **Nước và khung từ ngoài: hai lệnh, hệ gọi khai báo kiểu chuyển động.** Bàn **không tự suy ra** một vị trí mới là một nước hay một cú nhảy.
   - **`applyExternalMove(uci)`** (chỉ `play`; bot đi, đối thủ online): bàn áp nước lên `game` (cùng một bên sở hữu việc áp nước như Core Rule 9, hệ gọi **không** tự áp), trượt quân trong `move_anim_ms` (F2) và phát `move-played` kèm `source = external` lúc bắt đầu trượt (tiếng của nước do `move-landed` lo). UCI không hợp lệ thì từ chối, ghi log, vị trí không đổi.
   - **`showFrame(fen, annotations, lastMove, checkSquare, motion)`** (`view`) và **`setGame(game, motion)`** (`play` (và `select`); đổi bài tập, lùi nước): `motion` là `slide` hoặc `instant`, do hệ gọi khai báo. `instant` đặt vị trí tức thì, không trượt (tua về khung 0, lùi nước, bài tập kế). `slide` trượt các quân đổi ô giữa vị trí cũ và mới (quân đi theo `lastMove`; Xe nhập thành trượt cùng lúc; quân bị bắt biến mất) trong `move_anim_ms` (`play`) hoặc `view_anim_ms` (`view`). `slide` mà thiếu `lastMove`, hoặc `lastMove` không khớp hai vị trí, thì đặt tức thì và ghi log cho tác giả. Bước tiến hay lùi do hệ gọi quyết qua `motion`; bàn không phán xét.
   Thời gian trượt phải ≤ `ply_delay_ms` (ràng buộc từ `consequence-replay.md`, kiểm lúc build ở F2).
   **Lệnh của hệ gọi đến trong lúc `animating`.** Hai nhóm, không có lệnh nào bị bỏ:
   - **Xếp hàng (FIFO):** `applyExternalMove` chờ quân đang trượt xong rồi mới chạy; `move-played` của nó phát lúc nó **bắt đầu** trượt (không phải lúc được nhận). Ví dụ: người học chạm đi `e2e4` (230 ms), bot trả lời sau 100 ms, nước của bot bắt đầu trượt ở 230 ms. Đổi `movableSide` được ghi nhận ngay nhưng chỉ tác động lên trạng thái kế tiếp khi trượt xong.
   - **Nhảy ngay:** `showFrame`, `setGame` và mở phiên mới thay cả vị trí, nên quân đang trượt nhảy về ô đích, hàng đợi (nếu có) bị xóa, rồi lệnh mới được áp (Edge Cases).
   Thao tác của **người học** trong lúc `animating` vẫn bị bỏ qua, không xếp hàng (Game Feel).
   **Sự kiện `move-landed`** (thêm 2026-12-08 cho `feedback-audio.md`): mang `uci`, cờ của nước, `source` và `motion` (`drop` / `slide`), phát lúc quân **tới ô đích**: kéo-thả → ngay sau `move-played`; chạm, `applyExternalMove`, `showFrame` / `setGame` với `slide` → khi trượt xong. Với `showFrame` / `setGame`, cờ lấy bằng cách hỏi Luật cờ về `lastMove` trên vị trí cũ. Không phát khi `instant`, và không phát cho lượt trượt bị cắt ngang (quân nhảy về ô đích vì có lệnh mới).
11. **Lớp chú thích đi theo khung.** Mỗi khung vị trí mang trọn bộ chú thích của nó; bàn **không giữ chú thích giữa hai khung**. Có hai loại cho MVP: **tô ô** (`fill`) và **mũi tên** (`arrow`), mỗi cái mang một **vai trò** (`threat`, `safe` hoặc `idea`). Bàn **không nhận vai trò trung tính** trong chú thích: vai trò ngoài ba giá trị này bị bỏ và ghi log (Edge Cases); mọi dấu trung tính do bàn tự vẽ (Core Rule 12). **Thứ tự lớp, từ dưới lên:** ô cờ; dấu nước vừa đi; tô ô theo vai trò (**thay** dấu nước vừa đi trên cùng ô, không trộn màu); dấu ô đi hợp lệ và dấu chiếu; quân; mũi tên. Bàn quyết màu và hình dạng của từng vai trò (Visual/Audio); hệ gọi chỉ gửi vai trò.
12. **Dấu nước đi và dấu chiếu.** Bàn tự vẽ dấu trung tính trên ô đi và ô đến của nước vừa đi, và dấu riêng cho Vua đang bị chiếu. Hai dấu này không mang màu vai trò. Nguồn dữ liệu: trong `play`, nước vừa đi và trạng thái chiếu lấy từ Luật cờ (`game`). Trong `view` không có `game`, nên hệ gọi gửi `lastMove` và `checkSquare` (ô Vua đang bị chiếu, hoặc trống) trong mỗi khung và bàn **không tự tính chiếu**. Khung cuối có chiếu hết dùng chung dấu chiếu (hệ gọi lấy cờ từ Luật cờ rồi gửi `checkSquare`).
13. **Hướng bàn.** Bên `orientation` nằm ở dưới. Hệ gọi đặt; MVP không có nút lật. Tọa độ (a–h, 1–8) hiện ở mép bàn.
14. **Hết ván.** Khi Luật cờ báo ván kết thúc, bàn ngừng nhận nước (như `movableSide = none`) và giữ vị trí cuối cùng với dấu chiếu hết nếu có. Màn hình kết quả không thuộc bàn.
15. **Bàn không biết engine.** Bàn không có API gợi ý, không nhận điểm đánh giá và không tính nước tốt. Ở chế độ đấu thật, việc không gửi chú thích gợi ý là trách nhiệm của hệ gọi (Pillar 5).

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `idle` | Chưa có phiên | `locked`, `ready` hoặc `ended` khi mở phiên (`ended` nếu vị trí đầu đã có kết quả từ Luật cờ, AC 12, 14) |
| `ready` | `play`, chờ người học | `dragging` khi nhấn quân đi được; `selected` khi chạm quân; `locked` khi `movableSide = none`; `ended` khi hết ván |
| `selected` | Một quân đã chọn, hiện ô đến | `ready` khi bỏ chọn; `dragging` khi nhấn quân đi được (kể cả quân khác, lúc đó lựa chọn chuyển sang quân đó); `promoting` khi đích là nước phong cấp; `ready` sau khi áp nước hợp lệ (qua `animating` nếu nước đi bằng chạm) |
| `dragging` | Đang giữ quân (từ lúc nhấn) | `ready` khi thả hợp lệ, thả sai (hiệu ứng về chỗ `return_anim_ms` không chặn), hoặc thả lại đúng ô xuất phát sau khi đã kéo; `promoting` khi thả vào nước phong cấp; `selected` khi thả mà chưa vượt `drag_threshold_px` và quân chưa được chọn từ trước; `ready` khi thả mà chưa vượt ngưỡng và quân đã được chọn từ trước (bỏ chọn) |
| `promoting` | Chờ chọn quân phong | `ready` sau khi chọn (áp nước) hoặc khi bỏ chọn (quân về chỗ) |
| `animating` | Quân đang trượt do **nước từ ngoài hoặc nước đi bằng chạm** (không gồm hiệu ứng quân về chỗ, xem `dragging`) | Khi xong, **tính lại** trạng thái kế theo quy tắc dưới bảng (không quay về "trạng thái trước đó"); thao tác của người học bị bỏ qua; lệnh của hệ gọi theo Core Rule 10 |
| `locked` | `view`, hoặc `movableSide = none` (`play`); `view` chỉ nhận khung, `play` nhận thêm `applyExternalMove` | `ready` khi hệ gọi mở quyền đi; `ended` khi một nước từ ngoài làm ván có kết quả; `idle` khi phiên kết thúc |
| `selecting` | Chế độ `select`: không nhận nước, nhận chạm ô (phát `square-tapped`) và `setSelection` | `idle` khi phiên kết thúc; vị trí và tập ô đang chọn chỉ đổi theo lệnh của hệ gọi |
| `ended` | Ván kết thúc (`play`); không nhận nước | `ready` (hoặc `locked` nếu `movableSide = none`) chỉ khi hệ gọi lùi nước và Luật cờ cho phép (kết thúc do bàn cờ) |

**Quy tắc chọn trạng thái kế.** Sau mỗi nước được áp (từ `dragging`, `selected`, `promoting` hay `animating`, và nước từ ngoài ở `locked`) và sau khi `animating` xong, trạng thái kế là: `ended` nếu Luật cờ báo ván có kết quả; nếu không, `locked` nếu `movableSide = none`; nếu không, `ready`. `ended` do Luật cờ báo kết quả, không do việc hết nước đi của chế độ `free-move` (Edge Cases).

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Luật cờ | ra và vào | Ra: UCI của nước (kể cả quân phong). Vào: nước hợp lệ từ một ô, quân trên ô, bên đến lượt, chiếu, cờ của nước, kết quả ván | Luật cờ |
| Xem hậu quả & tua lại | vào | Mỗi khung qua `showFrame`: FEN, tập chú thích theo vai trò, `lastMove`, `checkSquare`, `motion` (`slide`/`instant`, hệ này quyết); chế độ `view`. Bàn hiện, hệ này quyết nhịp | Bàn cờ (khung và vai trò) |
| Trình chạy bài học | vào và ra | Vào: vị trí bài tập (`setGame`), chú thích của tác giả (intro, qua `showFrame`), `movableSide`, nước đáp (`applyExternalMove`), `setSelection` (chế độ `select`). Ra: `move-played`, `square-tapped`. Hệ này quyết nước hay ô đúng sai, bàn không phán xét | Bàn cờ (`lesson-runner.md`) |
| Đấu với AI (`ai-opponent.md`) | vào và ra | Vào: nước của bot, `movableSide` đổi theo lượt, `showLegalMoves`. Ra: `move-played`, kết thúc ván | Bàn cờ (`ai-opponent.md`) |
| Âm thanh phản hồi (`feedback-audio.md`) | ra | Sự kiện `move-landed` (Core Rule 10) với cờ (đi thường, bắt quân, chiếu, nhập thành, phong cấp, kết thúc ván) và `motion`, lúc quân tới ô. Không có sự kiện cho thả sai | Bàn cờ |

*Trình chạy bài học, Đấu với AI và Âm thanh phản hồi đã có GDD (`lesson-runner.md`, `ai-opponent.md`, `feedback-audio.md`) và dùng các sự kiện và tham số ở trên. `ux-designer`, `ui-programmer`, `art-director`, `technical-artist` không được tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Từ vị trí con trỏ sang ô cờ

The square_at formula is defined as:

```
cell_px = board_px / 8
col = floor((x − left) / cell_px)         row = floor((y − top) / cell_px)
hợp lệ nếu 0 ≤ col ≤ 7 và 0 ≤ row ≤ 7, ngược lại "không có ô"
file = (orientation = w) ? col : 7 − col
rank = (orientation = w) ? 7 − row : row           (rank 0..7 là hàng 1..8)
ô    = "abcdefgh"[file] + (rank + 1)
```

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `x`, `y` | float | không giới hạn | calculated (con trỏ) | Vị trí con trỏ so với góc trên trái của trang |
| `left`, `top` | float | không giới hạn | calculated (bố cục) | Góc trên trái của bàn |
| `board_px` | float | > 0 khi bàn hiện | calculated (bố cục) | Cạnh của bàn vuông |
| `cell_px` | float | `board_px` / 8 | calculated | Cạnh một ô |
| `orientation` | enum | `w` / `b` | calculated (phiên) | Bên nằm ở dưới |
| `col`, `row` | int | 0–7 nếu hợp lệ | calculated | Chỉ số cột và hàng trên màn hình |

**Output Range:** một trong 64 ô, hoặc "không có ô". Điểm nằm đúng mép phải hoặc mép dưới (`x − left = board_px`) cho `col = 8`, tức là **không có ô**, không bao giờ bị kéo về ô sát mép. "Không có ô" khi thả thì quân về chỗ cũ (Core Rule 7); khi chạm thì bỏ chọn (Core Rule 5). Nếu `board_px ≤ 0` thì bàn không vẽ và không nhận thao tác (tránh chia cho 0); ghi log.
**Example:** `board_px` = 640, `left` = `top` = 0, con trỏ (330, 570). Trắng ở dưới: `col` = 4, `row` = 7 → `file` = 4, `rank` = 0 → **e1**. Đen ở dưới: `file` = 7 − 4 = 3, `rank` = 7 → **d8**.

### F2. Thời gian trượt của một nước

The move_anim formula is defined as:

```
d = max(|Δfile|, |Δrank|)                                  (d ≥ 1)
move_anim_ms (play) = min(anim_base_ms + anim_per_square_ms × d, anim_max_ms)
move_anim_ms (view) = view_anim_ms
return_anim_ms      = hằng số (hiệu ứng quân về chỗ sau khi thả sai; không có d)
```

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `d` | int | 1–7 | calculated | Số ô quân đi (Mã đi chữ L tính d = 2) |
| `anim_base_ms` | int | 0–400 | data file | Phần cố định của thời gian trượt khi `play` |
| `anim_per_square_ms` | int | 0–100 | data file | Thêm bao nhiêu ms cho mỗi ô |
| `anim_max_ms` | int | 0–`ply_delay_ms` | data file | Trần khi `play` |
| `view_anim_ms` | int | 0–`ply_delay_ms` | data file | Thời gian trượt cố định khi `view` (tua lại) |
| `return_anim_ms` | int | 0–`anim_max_ms` | data file | Thời gian hiệu ứng quân trượt về ô cũ sau khi thả sai. Cố định vì điểm bắt đầu là vị trí con trỏ (có thể ngoài bàn, hoặc ngay ô xuất phát) nên không có `d`. Không chặn thao tác (Core Rule 7) |
| `ply_delay_ms` | int | 1000 | registry (`consequence-replay.md`) | Khoảng cách giữa hai khung của phát lại |

**Output Range:** `play`: 190 ms (d = 1), 390 ms (d = 6), 400 ms (chỉ d = 7 chạm trần); `view`: luôn 600 ms; quân về chỗ: luôn 150 ms. Mọi giá trị ≤ `ply_delay_ms`. Nhập thành: hai quân trượt cùng lúc, thời gian của nước là thời gian của quân đi xa hơn.
**Ràng buộc kiểm tra lúc build:** `anim_max_ms` ≤ `ply_delay_ms` và `view_anim_ms` ≤ `ply_delay_ms` (nếu không các khung của Xem hậu quả chồng lên nhau); `return_anim_ms` ≤ `anim_max_ms` (quân về chỗ không chậm hơn nước đi dài nhất).
**Biên:** `anim_per_square_ms` = 0 → thời gian không đổi; `anim_base_ms` = 0 và `anim_per_square_ms` = 0 → nước hiện tức thì (0 ms được phép). Nếu `anim_base_ms + 7 × anim_per_square_ms ≤ anim_max_ms` thì trần không bao giờ chạm (tham số `anim_max_ms` thành vô nghĩa). **Giảm chuyển động** (`prefers-reduced-motion`): mọi thời gian trượt là 0 ms nhưng vẫn là `slide`, nên `move-played` và `move-landed` vẫn phát (khác `instant`) (ADR-0009 §4).
**Example:** `play`, Tốt đi 1 ô: 150 + 40 × 1 = **190 ms**. Hậu đi 3 ô: 150 + 120 = **270 ms**. Xe đi 7 ô: min(430, 400) = **400 ms**. `view`: mọi nước **600 ms**. Thả sai (kể cả thả ngoài bàn): quân về chỗ trong **150 ms**.
*Mọi giá trị ms ở đây là ước lượng của tác giả, chưa có nguồn: hiệu chỉnh khi chơi thử.*

### F3. Ngưỡng phân biệt chạm và kéo

The drag_threshold formula is defined as:

```
moved = sqrt(dx² + dy²)                          (từ điểm nhấn tới con trỏ hiện tại)
drag_threshold_px = max(drag_threshold_min_px, drag_ratio × cell_px)
là kéo nếu moved ≥ drag_threshold_px, ngược lại là chạm
(moved tính liên tục từ lúc nhấn: vượt ngưỡng một lần là kéo cho đến lúc thả, không quay lại thành chạm)
```

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `dx`, `dy` | float | không giới hạn | calculated | Dịch chuyển của con trỏ từ lúc nhấn |
| `cell_px` | float | > 0 | calculated | Như F1 |
| `drag_threshold_min_px` | int | 1–10 | data file | Sàn của ngưỡng, để tay run không thành kéo |
| `drag_ratio` | float | 0.05–0.4 | data file | Tỉ lệ của cạnh ô |

**Output Range:** từ `drag_threshold_min_px` đến `0.4 × cell_px`. Luôn nhỏ hơn nửa ô, nên một lần kéo sang ô khác luôn vượt ngưỡng. Nếu `drag_ratio` ≥ 0.5 thì kéo sang ô sát bên có thể vẫn tính là chạm: build từ chối giá trị này.
**Example:** `cell_px` = 80: max(4, 0.15 × 80 = 12) = **12 px**. `cell_px` = 20: max(4, 3) = **4 px**.
*`drag_threshold_min_px` = 4 và `drag_ratio` = 0.15 là ước lượng của tác giả. Độ nhạy thật của chạm trên máy tính bảng: **NOT SOURCEABLE** (`docs/engine-reference/web/` không có trang về giao diện); đo trên máy của CLB.*

Không có vòng lặp phản hồi dương (positive feedback loop).

## Edge Cases

**Thao tác đầu vào**
- **If có con trỏ hoặc ngón tay thứ hai trong lúc một con trỏ đang kéo quân**: bỏ qua con trỏ thêm cho đến khi con trỏ đầu thả ra.
- **If con trỏ bị hủy hoặc rời cửa sổ giữa lúc kéo**: tính như thả vào "không có ô" (F1): quân về chỗ cũ, trạng thái `ready`, không gửi nước nào.
- **If kéo rồi thả đúng ô xuất phát của quân**: không phải một nước. Quân về chỗ, trạng thái `ready`, không còn quân nào được chọn.
- **If người học nhấn quân trong lúc hiệu ứng quân về chỗ còn chạy**: hiệu ứng bị cắt, quân nhảy tới con trỏ và được nhấc như bình thường (AC 36).
- **If hệ gọi đổi vị trí, đổi `movableSide` hoặc mở phiên mới trong lúc kéo, đang chọn quân hoặc đang hiện bộ chọn quân phong**: thao tác bị hủy, bộ chọn đóng, quân về chỗ. Không gửi nước nào, rồi mới áp khung mới.
- **If cửa sổ đổi cỡ hoặc thiết bị xoay màn hình giữa lúc kéo**: hủy thao tác như trên, rồi tính lại bố cục (F1).
- **If kéo quân bằng cảm ứng**: trang không được cuộn trong lúc đang kéo quân. `touch-action: none` trên bàn (ADR-0009 §2); kiểm tra trên máy (AC 30).

**Cờ của nước đi**
- **If nước là bắt tốt qua đường, nhập thành hoặc phong cấp kèm bắt quân**: sau mỗi nước, vị trí được vẽ **đọc lại từ Luật cờ**, không dùng sổ sách riêng của bàn, nên tốt bị bắt biến mất và Xe về đúng ô.
- **If người học muốn nhập thành**: đi Vua hai ô (ví dụ `e1g1`). Thả Vua lên Xe của mình là thả sai.
- **If nước phong cấp ở mép bàn**: bốn quân của bộ chọn xếp vào phía trong bàn theo cột của ô phong, luôn nằm trọn trong bàn. Nước phong cấp của bot hoặc phát lại hiện đúng quân ghi trong nước, không có bộ chọn.
- **If vị trí không có Vua đối phương (`free-move`)**: bàn vẽ mọi vị trí Luật cờ chấp nhận và không đòi có Vua. Trong `free-move` lượt đi luôn thuộc người học và Luật cờ **không kết thúc ván** (`chess-rules.md`, chế độ `free-move`): nếu người học không còn nước hợp lệ, bàn giữ `ready`, không chuyển `ended`, không phản hồi gì; hệ gọi quyết cách chấm hoặc cho làm lại.
- **If ván chuẩn (không phải `free-move`) mà bên đến lượt không còn nước hợp lệ**: Luật cờ báo kết quả (chiếu hết hoặc hết nước đi), nên trạng thái `ended` (Core Rule 14).

**Khung và chú thích**
- **If `showFrame`, `setGame` hoặc phiên mới tới trong lúc `animating`**: quân đang trượt nhảy ngay về ô đích, hàng đợi bị xóa, rồi áp lệnh mới.
- **If `applyExternalMove` hoặc đổi `movableSide` tới trong lúc `animating`**: không nhảy và không bỏ lệnh; xếp hàng theo Core Rule 10 (AC 44, 45).
- **If cùng một FEN được gửi lại** (ví dụ "tua về khung 0" khi đang ở khung 0): không trượt; chú thích được làm mới.
- **If chú thích có tên ô không hợp lệ, vai trò ngoài `threat`/`safe`/`idea` (kể cả "trung tính"), hoặc mũi tên có ô đầu trùng ô cuối**: bỏ mục đó, ghi log cho tác giả; vẽ các mục còn lại.
- **If hai tô ô cùng nằm trên một ô**: vai trò ưu tiên cao hơn thắng (`threat` > `safe` > `idea`), mục thua ghi log. Tô ô theo vai trò **thay** dấu nước vừa đi trên cùng ô (không trộn màu, Core Rule 11); dấu chiếu luôn được vẽ.
- **If hệ gọi đổi `showLegalMoves` giữa phiên**: có hiệu lực từ lần nhấc quân kế tiếp.

**Chưa quyết (chuyển vào Open Questions):** điều khiển hoàn toàn bằng bàn phím; kích thước bàn tối thiểu (`board_px` nhỏ nhất vẫn dùng được).

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Luật cờ | **Cứng** | Nước hợp lệ từ một ô, quân trên ô, bên đến lượt, trạng thái chiếu, cờ của nước, kết quả ván; áp nước UCI (Core Rules 3, 4, 6, 8, 9, 14; Edge Cases) | MVP |
| Giáo trình & dữ liệu bài học | Mềm (chỉ từ vựng) | Tên ba vai trò chú thích `threat`, `safe`, `idea`. Bàn **không đọc** dữ liệu bài học; hệ gọi chuyển chú thích sang | MVP |

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Xem hậu quả & tua lại | **Cứng** | Chế độ `view`; khung (FEN), chú thích theo vai trò, `lastMove`, `checkSquare`, `motion`; thời gian trượt ≤ `ply_delay_ms` (F2) | MVP |
| Trình chạy bài học | **Cứng** | Chế độ `play`, `view` (intro) và `select`; `movableSide`, `move-played`, `square-tapped`, `setSelection` (`lesson-runner.md`) | MVP |
| Đấu với AI (`ai-opponent.md`) | **Cứng** | Chế độ `play`, nước của bot, `movableSide` đổi theo lượt, `showLegalMoves`, `move-played` | MVP |
| Âm thanh phản hồi (`feedback-audio.md`) | **Cứng** | Sự kiện `move-landed` kèm cờ của nước và `motion` | MVP |
| Đấu online & ghép cặp *(chưa có GDD)* | **Cứng** | Như Đấu với AI, nước đối thủ đến từ mạng | Alpha |
| Công cụ soạn bài *(chưa có GDD)* | **Cứng** | Chế độ soạn chú thích (**chưa có** trong MVP; xem Open Questions) | Vertical Slice |

Phát hiện lỗi **không** phụ thuộc trực tiếp: dữ liệu tô sáng của nó đến bàn qua Xem hậu quả. Bàn không dùng Stockfish và không biết engine (Core Rule 15).

## Visual/Audio Requirements

*Chưa có art bible (`design/art/art-bible.md` không tồn tại). Phần này soạn từ Visual Identity Anchor trong concept (đề xuất, AD-CONCEPT-VISUAL đã bỏ qua ở Lean) và các Pillar; rà lại khi có art bible. `art-director` không được tham vấn — Lean mode.*

**1. Phản hồi hình ảnh cho từng sự kiện:**

| Sự kiện | Bàn hiện | Vai trò |
|---|---|---|
| Nhấc hoặc chọn quân | Quân nổi lên trên mọi quân khác; ô xuất phát có dấu nhạt. Không đổi màu bàn | trung tính |
| Ô đi hợp lệ (`showLegalMoves`) | Chấm nhỏ ở ô trống, **vòng** quanh ô có quân bắt được | trung tính |
| Thả sai | Quân trượt về ô cũ trong `return_anim_ms` (F2), không chặn thao tác. Không rung, không chữ, không âm thanh | — |
| Nước thường | Quân trượt `move_anim_ms` (F2). Quân bị bắt biến mất ngay khi quân bắt tới ô, không hiệu ứng riêng | — |
| Bộ chọn quân phong | Hộp nổi gồm bốn quân xếp theo cột ô phong, nằm trọn trong bàn (Edge Cases) | — |
| Nước vừa đi | Tô nhạt trên ô đi và ô đến | trung tính |
| Vua bị chiếu | **Vòng đôi** quanh ô Vua; khung có chiếu hết dùng chung | trung tính |
| Ô đang chọn (`select`) | **Viền dày phía trong** ô, khác chấm, vòng, tô nhạt và vòng đôi; không che quân | trung tính |
| Chú thích `fill` | Màu của vai trò **kèm ký hiệu ở góc ô** (bảng dưới); quân vẽ trên tô ô | `threat` / `safe` / `idea` |
| Chú thích `arrow` | Màu của vai trò **kèm kiểu nét** (bảng dưới); mũi tên vẽ trên quân | `threat` / `safe` / `idea` |
| Ván kết thúc | Bàn giữ nguyên vị trí cuối, không có hiệu ứng ăn mừng hay thất bại | — |

**2. Hình dạng của từng vai trò (quyết ở đây, theo yêu cầu của `consequence-replay.md`):**

| Vai trò | Màu (Visual Anchor) | Tô ô: ký hiệu góc ô | Mũi tên: kiểu nét |
|---|---|---|---|
| `threat` | đỏ | tam giác | nét liền |
| `safe` | xanh lá | hình tròn | nét liền, có chấm tròn ở đầu gốc |
| `idea` | xanh dương | hình thoi | nét đứt |

Không dùng dấu ✗, dấu tích, chữ "SAI" hay biểu tượng cảnh báo trên bàn. Dấu ô đi hợp lệ, dấu nước vừa đi và dấu chiếu là **trung tính** và có hình riêng (chấm, vòng, tô nhạt, vòng đôi), nên không bao giờ bị nhầm với vai trò.

**3. Ràng buộc về chuyển động và phong cách:**
- **Giọng nhẹ:** không rung màn hình, không nhấp nháy, không đổi cả bàn sang một màu. Màu chỉ nằm ở lớp chú thích.
- **Rõ trước đẹp sau:** hiệu ứng nào làm khó đọc vị trí quân thì bỏ. Ký hiệu góc ô nhỏ, không che quân.
- **Nhịp:** mọi chuyển động theo F2 và ≤ `ply_delay_ms`; khung của Xem hậu quả không chồng nhau.
- **Giá trị màu, độ tương phản, kích thước ký hiệu, bộ quân SVG:** **NOT SOURCEABLE** — không có trong `docs/engine-reference/web/` và chưa có art bible. Concept ghi "bộ quân SVG giấy phép mở (kiểm tra giấy phép)", **chưa kiểm tra**. Quyết trong art bible.
- **Giảm chuyển động:** khi `prefers-reduced-motion` bật, mọi thời gian trượt là 0 ms, sự kiện giữ nguyên (F2; ADR-0009 §4). Bản thân truy vấn `prefers-reduced-motion` không có trong tài liệu engine; `app` đọc và được kiểm chứng ở đó.

**4. Âm thanh:** Bàn **không tự phát âm thanh**. Bàn phát sự kiện `move-played` kèm cờ của nước (đi thường, bắt quân, chiếu, nhập thành, phong cấp, kết thúc ván) và `move-landed` lúc quân tới ô (Core Rule 10); Âm thanh phản hồi (`feedback-audio.md`) chọn tiếng theo `move-landed`. **Không có âm thanh cho thả sai**, và không có âm "thua" hay "sai" nào từ bàn.

> 📌 **Asset Spec** — Visual/Audio requirements are defined. After the art bible is approved, run `/asset-spec system:interactive-board` to produce per-asset visual descriptions, dimensions and generation prompts from this section.

## Game Feel

**Cảm giác mong muốn:** "quân đi theo tay mình": trực tiếp, nhẹ, im lặng khi sai. Bàn là thứ người học chạm vào nhiều nhất, nên cảm giác đến từ độ phản hồi và độ nhẹ của quân, không từ hiệu ứng. Concept không nêu game tham chiếu cho cảm giác đi quân (Lichess/Chess.com chỉ là tham chiếu cho phân tích sau ván), nên **chưa chọn tham chiếu cảm giác**.

| Thành phần | Mục tiêu | Nguồn / trạng thái |
|---|---|---|
| Quân khi kéo | Tâm quân nằm đúng điểm con trỏ (lệch 0 px) ở mọi khung hình của lần kéo | Thiết kế; AC 36 |
| Phản hồi khi nhấc hoặc chọn quân (quân nổi, hiện ô đi hợp lệ) | ≤ 100 ms từ lúc nhấn | **Ước lượng**, chưa đo; AC 37. Truy vấn Luật cờ chạy đồng bộ nên không phải chờ |
| Thả hợp lệ bằng kéo | Quân vào giữa ô ngay, không trượt thêm | Core Rule 9 |
| Nước bằng chạm hoặc từ ngoài | Trượt 190–400 ms (`play`) hoặc 600 ms (`view`) | F2 |
| Thả sai | Quân trượt về chỗ cũ trong `return_anim_ms` = 150 ms, không chặn thao tác; không rung, không âm thanh | Core Rule 7; F2 (ước lượng) |
| Quyền kiểm soát | Trong lúc `animating` (nước đi bằng chạm hoặc nước từ ngoài; tối đa 400 ms ở `play`) thao tác bị bỏ qua, không xếp hàng. Hiệu ứng quân về chỗ không chặn | Core Rules 5, 7; States |

**Nguyên tắc cảm giác:**
- **Nhẹ, không nảy.** Chuyển động giảm tốc nhẹ ở cuối, không đàn hồi, không vượt quá ô đích, không rung (Visual Identity Anchor: "rõ trước đẹp sau").
- **Hai đường, cùng cảm giác.** Kéo-thả và chạm-chạm cho cùng kết quả; không đường nào chậm hơn hay kém phản hồi hơn.
- **Sai thì im lặng.** Thả sai không bị "phạt" (rủi ro trẻ nhỏ trong concept): quân chỉ về chỗ, không có tiếng, chữ hay màu.
- **Không bắt chờ.** Ô đi hợp lệ hiện ngay khi nhấc quân vì truy vấn là đồng bộ (`chess-rules.md`).

**Rủi ro đã ghi:** ngón tay có thể che quân đang kéo trên màn cảm ứng. Có nâng quân lên khỏi ngón hay không **chưa quyết** (Open Questions).

*Mọi mục tiêu ms ở trên là ước lượng của tác giả. `game-designer`, `ux-designer`, `gameplay-programmer` không được tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## UI Requirements

Bàn là một **thành phần dùng chung**, không phải màn hình riêng: nó nằm trong màn hình của Trình chạy bài học, Đấu với AI và Xem hậu quả. Bàn không có nút nào của riêng mình; nút điều khiển phát lại thuộc Xem hậu quả, nút xin thua hay hòa thuộc Đấu với AI.

- **Thành phần trên bàn:** 64 ô, quân, tọa độ a–h và 1–8 ở mép, lớp chú thích (tô ô và mũi tên), dấu ô đi hợp lệ, dấu nước vừa đi, dấu chiếu, bộ chọn quân phong.
- **Bố cục:** bàn vuông, lấy cạnh lớn nhất vừa chỗ trống mà hệ gọi cho; tính lại khi đổi cỡ hoặc xoay thiết bị (Edge Cases). Kích thước tối thiểu dùng được: **NOT SOURCEABLE** (Open Questions).
- **Con trỏ:** chuột, cảm ứng và bút đều đi quân được; cùng kết quả (Core Rule 5). Cách xử lý sự kiện con trỏ và cảm ứng: ADR-0009 §2. Kích thước vùng chạm tối thiểu: **NOT SOURCEABLE** (Open Questions 1).
- **Chữ hiện cho người học:** bàn **không có chuỗi riêng** nào cần dịch. Tọa độ a–h và 1–8 là ký hiệu cờ, không qua i18n. Người học không bao giờ thấy thông báo lỗi luật (Core Rule 7).
- **Khả năng tiếp cận:** vai trò chú thích phân biệt được không cần màu (ký hiệu góc ô và kiểu nét, Visual/Audio §2). Điều khiển bằng bàn phím và trình đọc màn hình (tên quân, tên ô, nhãn bộ chọn quân phong) **chưa quyết** (Open Questions); chưa có `design/accessibility-requirements.md`.

> **📌 UX Flag — Bàn cờ tương tác**: hệ này có yêu cầu giao diện. Ở Phase 4 (Pre-Production), chạy `/ux-design` để lập spec UX cho thành phần bàn cờ **trước** khi viết epic. Story liên quan giao diện nên trích `design/ux/[screen].md`, không trích trực tiếp GDD.

## Cross-References

| GDD | Nội dung tham chiếu | Section ở GDD này |
|---|---|---|
| `chess-rules.md` | Hợp đồng "Bàn cờ tương tác: vào và ra" (Interactions): nước UCI có quân phong, nước hợp lệ từ một ô, quân trên ô, chiếu, cờ nước đi. Quân phong phải hỏi người chơi, không mặc định. Thả sai im lặng. Truy vấn đồng bộ | Core Rules 3, 4, 6, 7, 8, 9; Interactions |
| `consequence-replay.md` | Chế độ `view`: khung FEN, chú thích theo vai trò, `lastMove`. Chuyển động một nước ≤ `ply_delay_ms` (Open Questions 7). Bước tay một nửa nước dùng cùng chuyển động; "tua về khung 0" đặt vị trí tức thì. Hình dạng từng vai trò | Core Rules 2, 10, 11; F2; Visual/Audio §2 |
| `curriculum.md` | Chú thích chỉ lưu vai trò (`threat`, `safe`, `idea`), không lưu mã màu; màu và hình dạng do Bàn cờ quyết | Core Rule 11; Visual/Audio §2 |
| `mistake-detection.md` | Dữ liệu tô sáng được vẽ bằng màu có nghĩa, kèm hình dạng cho người mù màu (Visual/Audio) | Visual/Audio §1–2 |
| `stockfish-integration.md` | Hệ hiển thị không có API gợi ý và không nhận điểm đánh giá trong ván đấu thật (Pillar 5) | Core Rule 15; AC 15 |
| `game-concept.md` | Visual Identity Anchor ("Sơ đồ sách giáo khoa", màu là ngữ nghĩa, chuyển động kể chuyện); Pillar 1, 4, 5; bộ quân SVG giấy phép mở (chưa kiểm tra) | Overview; Visual/Audio |
| `systems-index.md` | Hệ #3, Category `UI`, Priority MVP, phụ thuộc Luật cờ; mô tả "kéo-thả/chạm, lớp chú thích, màu ngữ nghĩa và hình dạng cho người mù màu" | Overview; Dependencies |

## Acceptance Criteria

Nhãn: **[Unit]** Vitest, Luật cờ thật (chess.js 1.4.0) hoặc Luật cờ giả khi ghi rõ, giờ giả (fake timers) · **[Build]** kiểm tra lúc build · **[Visual]** ảnh chụp giữ lại trong `production/qa/evidence/` · **[Device]** đo tay trên máy tính bảng của CLB. Mọi vị trí đã chạy trên chess.js 1.4.0.

| Tên | FEN | Kết quả đã đo |
|---|---|---|
| P1 vị trí đầu | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | từ e2: `e2e3`, `e2e4`; từ b1: `b1a3`, `b1c3`; từ e1: không có |
| P2 phong cấp | `4k3/P7/8/8/8/8/8/4K3 w - - 0 1` | từ a7: `a7a8q/r/b/n` |
| P3 nhập thành | `r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1` | `e1g1` (cờ `k`), `e1c1` (cờ `q`); sau `e1g1`: `r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1` |
| P4 tốt qua đường | `4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2` | `e5d6` (cờ `e`); sau nước: `4k3/8/3P4/8/8/8/8/4K3 b - - 0 2` |
| P5 bị chiếu | `4k3/8/8/8/8/8/4r3/4K3 w - - 0 1` | Vua e1 bị chiếu; nước: `e1e2` (bắt Xe), `e1f1`, `e1d1` |
| P6 bị chiếu hết | `rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3` | Trắng đến lượt, bị chiếu hết, không có nước |
| P7 phong cấp bắt quân | `1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1` | từ a7: `a7a8q/r/b/n` (cờ `np`), `a7b8q/r/b/n` (cờ `cp`) |

**Phiên và chế độ (Core Rules 1, 2)**

1. **[Unit]** **GIVEN** phiên A đang mở với một tô ô trên e4, **WHEN** hệ gọi mở phiên B với `orientation = b` và không có chú thích, **THEN** bàn không còn chú thích nào của A và hướng bàn là Đen ở dưới.
2. **[Unit]** **GIVEN** phiên `view` với P1, **WHEN** nhấn vào quân tại e2, **THEN** trạng thái vẫn là `locked`, không có dấu ô đi, không có sự kiện `move-played`.

**Đi quân (Core Rules 3–9)**

3. **[Unit]** **GIVEN** P1 ở `play` và một Luật cờ giả chỉ cho `e2e3` từ e2, **WHEN** kéo e2 thả lên e4, **THEN** quân về chỗ cũ và không có `move-played` (bàn không tự tính luật). **GIVEN** Luật cờ thật, **WHEN** kéo e2 thả lên e4, **THEN** có đúng 1 sự kiện `move-played` với UCI `e2e4` và ván ở vị trí sau `e2e4`.
4. **[Unit]** **GIVEN** P1 và `movableSide = b`, **WHEN** nhấn quân tại e2, **THEN** không có phản ứng. **GIVEN** `movableSide = w`, **WHEN** nhấn quân Đen tại e7, **THEN** không có phản ứng. **GIVEN** `movableSide = none`, **WHEN** nhấn quân tại e2, **THEN** không có phản ứng.
5. **[Unit]** **GIVEN** P1 (`cell_px` = 80), **WHEN** chạm e2 rồi chạm e4, **THEN** có `move-played` `e2e4`. **WHEN** nhấn e2 và di chuyển 11,9 px rồi thả, **THEN** tính là chạm (e2 được chọn); **WHEN** di chuyển đúng 12 px, **THEN** tính là kéo. **WHEN** chạm e2 rồi chạm e5, **THEN** bỏ chọn, không có nước.
6. **[Unit]** **GIVEN** P1 và `showLegalMoves = true`, **WHEN** chọn quân tại e2, **THEN** các ô được đánh dấu đúng bằng tập `{e3, e4}`. **GIVEN** `showLegalMoves = false`, **THEN** không ô nào được đánh dấu. **GIVEN** P7, **WHEN** chọn a7, **THEN** a8 mang dấu "ô trống", b8 mang dấu "bắt quân" (hai dấu khác nhau).
7. **[Unit]** **GIVEN** P1, **WHEN** kéo e2 thả lên e5 (không hợp lệ), **THEN** quân về e2, trạng thái `ready`, và **không** sự kiện nào được phát ra (không `move-played`, không sự kiện lỗi hay âm thanh).
8. **[Unit]** **GIVEN** P2, **WHEN** kéo a7 thả lên a8, **THEN** bộ chọn bốn quân hiện tại a8, ván chưa đổi và chưa có `move-played`; **WHEN** chọn Mã, **THEN** có `move-played` `a7a8n`. **WHEN** thay vào đó chạm ngoài bộ chọn, **THEN** quân về a7, ván không đổi, không có sự kiện.
9. **[Unit]** **GIVEN** P3, **WHEN** kéo Vua e1 thả lên g1, **THEN** `move-played` mang UCI `e1g1`, SAN `O-O`, cờ nhập thành, và vị trí vẽ là `r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1`. **GIVEN** P3, **WHEN** thả Vua lên ô Xe h1, **THEN** coi là thả sai (AC 7). **GIVEN** P7, **WHEN** chọn Hậu cho `a7b8`, **THEN** cờ gồm bắt quân và phong cấp; **GIVEN** P5, **WHEN** `e1e2`, **THEN** cờ có bắt quân.

**Nước và khung từ ngoài (Core Rules 10, 11, 12, 13, 14)**

10. **[Unit]** **GIVEN** `play` ở P1, **WHEN** hệ gọi `applyExternalMove("e2e4")`, **THEN** `game` ở vị trí sau `e2e4` (hệ gọi không áp lần nào), quân trượt trong 230 ms (F2, `play`, d = 2 cho Tốt hai ô), và có đúng 1 `move-played` với `source = external` ở lúc bắt đầu trượt. **WHEN** `applyExternalMove("e2e5")` (không hợp lệ), **THEN** vị trí không đổi, không có `move-played`, có 1 dòng log. **WHEN** `setGame(game, instant)` hoặc `showFrame(..., instant)`, **THEN** vị trí được đặt trong 0 ms.
11. **[Unit]** **GIVEN** khung 1 có tô ô `threat` tại e4, **WHEN** gửi khung 2 không có chú thích, **THEN** bàn không còn tô ô nào.
12. **[Unit]** **GIVEN** P5, **THEN** dấu chiếu nằm trên e1. **GIVEN** P6, **THEN** dấu chiếu nằm trên e1 và trạng thái là `ended`. **GIVEN** một nước vừa đi `e2e4`, **THEN** dấu trung tính nằm trên e2 và e4 và không mang lớp vai trò nào (`threat`, `safe`, `idea`).
13. **[Unit]** **GIVEN** `orientation = b` và bàn 640 px, **THEN** a1 nằm ở góc trên phải và h8 ở góc dưới trái; **GIVEN** `orientation = w`, a1 ở góc dưới trái. **[Visual]** ảnh chụp hai hướng, tọa độ a–h và 1–8 hiện ở mép bàn.
14. **[Unit]** **GIVEN** phiên `play` mở thẳng ở P6 (`idle` → `ended`), **WHEN** nhấn bất kỳ quân nào, **THEN** không có phản ứng và trạng thái là `ended`. **WHEN** hệ gọi lùi nước và Luật cờ cho phép, **THEN** trạng thái về `ready`.
15. **[Build]** **GIVEN** đồ thị mô-đun của bàn, **THEN** không có import nào tới mô-đun Stockfish, và kiểu của phiên và của mọi sự kiện không có trường `cp`, `mate`, `score` hay `loss`.

**Công thức**

16. **[Unit]** (F1) **GIVEN** `board_px` = 640, `left` = `top` = 0, con trỏ (330, 570), **THEN** Trắng ở dưới cho **e1** và Đen ở dưới cho **d8**.
17. **[Unit]** (F1, biên) **GIVEN** `board_px` = 640, **THEN** (639,9, 639,9) là h1 (Trắng ở dưới); (640, 10) là "không có ô"; (−0,1, 5) là "không có ô". **GIVEN** `board_px` = 0, **THEN** bàn không vẽ, không nhận thao tác và có một dòng log.
18. **[Unit]** (F2) **GIVEN** `play` và cấu hình mặc định, **THEN** `move_anim_ms` bằng 190 (d = 1), 230 (Mã, d = 2), 270 (d = 3), 390 (d = 6, chưa chạm trần), 400 (d = 7, chạm trần). **GIVEN** `view`, **THEN** luôn 600. **GIVEN** nhập thành `e1c1` ở P3, **THEN** thời gian của nước là 270 ms (Xe a1→d1 đi 3 ô, dài hơn Vua đi 2 ô).
19. **[Build]** (F2, ràng buộc) **GIVEN** `anim_max_ms` = 1001 hoặc `view_anim_ms` = 1001 (trong khi `ply_delay_ms` = 1000), **THEN** build thất bại. Với 1000 thì build qua. **GIVEN** `return_anim_ms` > `anim_max_ms`, **THEN** build thất bại.
20. **[Unit]** (F3) **GIVEN** `cell_px` = 80, **THEN** `drag_threshold_px` = 12; **GIVEN** `cell_px` = 20, **THEN** 4. **[Build]** **GIVEN** `drag_ratio` = 0,5, **THEN** build thất bại.

**Edge Cases**

21. **[Unit]** **GIVEN** đang kéo e2 bằng con trỏ 1, **WHEN** con trỏ 2 nhấn vào d2, **THEN** d2 không được chọn; thả con trỏ 1 lên e4 vẫn cho `e2e4`.
22. **[Unit]** **GIVEN** đang kéo e2, **WHEN** con trỏ bị hủy (`pointercancel`), **THEN** quân về e2, trạng thái `ready`, không có sự kiện `move-played`.
23. **[Unit]** **GIVEN** (a) đang kéo e2 ở P1, hoặc (b) bộ chọn quân phong đang mở ở P2, **WHEN** hệ gọi gửi khung mới, **THEN** thao tác bị hủy, bộ chọn (nếu có) đóng, không có `move-played`, rồi khung mới được áp.
24. **[Unit]** **GIVEN** P4, **WHEN** kéo e5 thả lên d6, **THEN** vị trí vẽ là `4k3/8/3P4/8/8/8/8/4K3 b - - 0 2` (Tốt Đen d5 biến mất).
25. **[Unit]** **GIVEN** đang `animating` một nước, **WHEN** khung mới tới ở thời điểm giữa lúc trượt, **THEN** quân đã ở ô đích trước khi khung mới được áp, và không có hai khung chồng nhau.
26. **[Unit]** **GIVEN** đang ở khung có FEN X, **WHEN** gửi lại cùng FEN X kèm chú thích khác, **THEN** không trượt (0 ms) và chú thích được thay.
27. **[Unit]** **GIVEN** chú thích gồm tô ô `e4`, tô ô `i9` và mũi tên `e4→e4`, **THEN** chỉ tô ô `e4` được vẽ và có đúng hai dòng log (một cho `i9`, một cho mũi tên).
28. **[Unit]** **GIVEN** hai tô ô trên e4 với vai trò `threat` và `safe`, **THEN** chỉ `threat` được vẽ, `safe` ghi log. **GIVEN** nước vừa đi `e2e4` và tô ô `threat` trên e4, **THEN** e4 chỉ có màu `threat` (dấu nước vừa đi không được vẽ trên e4, e2 vẫn có dấu). **GIVEN** P5 và tô ô `threat` trên e1, **THEN** dấu chiếu trên e1 vẫn được vẽ. **GIVEN** chú thích có vai trò "neutral", **THEN** mục bị bỏ và có 1 dòng log.
29. **[Unit]** **GIVEN** `orientation = b` và Đen phong cấp ở hàng 1, **THEN** hộp của bộ chọn nằm trọn trong hình chữ nhật của bàn (không tràn ra ngoài). **[Visual]** ảnh chụp.
30. **[Device]** **GIVEN** máy tính bảng của CLB, **WHEN** kéo một quân bằng ngón tay, **THEN** vị trí cuộn của trang không đổi trong suốt lần kéo.

**Liên hệ giữa các hệ**

31. **[Unit]** (Xem hậu quả) **GIVEN** phiên `view` nhận khung 0, 1, 2 cách nhau `ply_delay_ms` = 1000 ms, **THEN** tại mỗi khung, nước trước đã trượt xong (600 ms) và không có lần nhảy cưỡng bức (AC 25).
32. **[Unit]** (Âm thanh) **GIVEN** các nước ở AC 9, **THEN** `move-played` mang đúng cờ nhập thành, bắt quân, phong cấp, bắt-quân-và-phong-cấp. **GIVEN** nước chiếu hoặc chiếu hết, **THEN** cờ chiếu hoặc kết thúc ván có mặt.

**Hình ảnh và thiết bị**

33. **[Visual]** **GIVEN** bàn ở P1 với một tô ô `threat`, một `safe`, một `idea` và một mũi tên mỗi vai trò, **THEN** ảnh chụp giữ lại trong `production/qa/evidence/`: tô ô nằm dưới quân, mũi tên nằm trên quân, và không có hiệu ứng nhấp nháy hay đổi cả bàn sang một màu.
34. **[Visual]** **GIVEN** ảnh chụp ở AC 33 chuyển sang thang xám, **THEN** người xem gọi đúng cả ba vai trò chỉ nhờ hình dạng. *(Chờ Visual/Audio quyết hình dạng.)*
35. **[Device]** **GIVEN** máy tính bảng của CLB, **WHEN** người kiểm thử kéo 20 quân tới 20 ô cho trước, **THEN** ít nhất 19 quân rơi đúng ô định. *(Ngưỡng 19/20 là ước lượng của tác giả, chưa có nguồn.)*
36. **[Unit]** (Game Feel) **GIVEN** một lần kéo đang diễn ra, **THEN** ở mọi khung hình được vẽ, tâm quân bằng đúng vị trí con trỏ (lệch 0 px).
37. **[Device]** (Game Feel) **GIVEN** máy tính bảng của CLB, **WHEN** người kiểm thử nhấc 20 quân, **THEN** dấu quân nổi và các ô đi hợp lệ hiện trong ≤ 100 ms ở ít nhất 19 trong 20 lần. *(100 ms và 19/20 là ước lượng của tác giả, chưa có nguồn.)*
38. **[Unit]** (Core Rule 5) **GIVEN** P1 ở `play`, `cell_px` = 80 và e2 đã được chọn bằng chạm, **WHEN** nhấn d2 và kéo ≥ 12 px, **THEN** d2 được nhấc, lựa chọn chuyển sang d2 và các ô đi hiện đúng `{d3, d4}`; **WHEN** thả lên d4, **THEN** có `move-played` `d2d4`.
39. **[Unit]** (Core Rule 5) **GIVEN** P1 và e2 đã được chọn, **WHEN** chạm lại e2 (thả < 12 px), **THEN** bỏ chọn, trạng thái `ready`. **GIVEN** e2 đã được chọn, **WHEN** chạm quân Đen tại e7 (không phải ô đến), **THEN** bỏ chọn, không `move-played`, không phản hồi nào khác. **GIVEN** P5 và Vua e1 đã được chọn, **WHEN** chạm Xe Đen tại e2 (ô đến hợp lệ), **THEN** có `move-played` `e1e2` (bắt quân).
40. **[Unit]** (F3, giữ là kéo) **GIVEN** P1, **WHEN** nhấn e2, kéo 50 px rồi đưa con trỏ về cách điểm nhấn 5 px (vẫn trong ô e2) và thả, **THEN** không có nước, quân về chỗ, trạng thái `ready`, không quân nào được chọn (đã là kéo, không thành chạm).
41. **[Unit]** (Core Rule 7, quân về chỗ) **GIVEN** P1, **WHEN** kéo e2 thả lên e5, **THEN** trạng thái là `ready` ngay lúc thả (trước khi hiệu ứng xong) và hiệu ứng dài 150 ms; **WHEN** nhấn lại e2 ở 50 ms sau lúc thả (giờ giả), **THEN** hiệu ứng bị cắt, e2 được nhấc và tâm quân bằng vị trí con trỏ (AC 36). **GIVEN** thả ở ngoài bàn, **THEN** hiệu ứng cũng dài 150 ms (không phụ thuộc khoảng cách).
42. **[Unit]** (Core Rule 10, `showFrame`) **GIVEN** `view` ở P1, **WHEN** `showFrame` với FEN sau `e2e4`, `lastMove = e2e4`, `motion = slide`, **THEN** quân trượt trong 600 ms. **WHEN** `motion = slide` nhưng thiếu `lastMove`, **THEN** đặt vị trí trong 0 ms và có 1 dòng log. **WHEN** `motion = instant`, **THEN** 0 ms. **GIVEN** P3 và khung sau `e1g1` với `motion = slide`, **THEN** Vua và Xe h1→f1 trượt cùng lúc trong 600 ms.
43. **[Unit]** (Core Rule 12, `checkSquare`) **GIVEN** `view` và khung P5 với `checkSquare = e1`, **THEN** dấu chiếu nằm trên e1. **GIVEN** `checkSquare` trống, **THEN** không có dấu chiếu và bàn không gọi Luật cờ để tự tính chiếu (Luật cờ giả đếm 0 lần gọi).
44. **[Unit]** (Core Rule 10, hàng đợi) **GIVEN** `play` ở P1, giờ giả, người học chạm `e2` rồi `e4` (trượt 230 ms), **WHEN** ở 100 ms hệ gọi gửi `applyExternalMove("e7e5")`, **THEN** ở 100 ms `game` chưa có `e7e5` và chưa có `move-played` của nó; quân Trắng không nhảy; ở 230 ms nước của bot bắt đầu trượt và có đúng 1 `move-played` với `source = external`. **WHEN** `showFrame`/`setGame` tới ở 100 ms, **THEN** quân nhảy về `e4`, hàng đợi rỗng, lệnh mới được áp (AC 25).
45. **[Unit]** (States) **GIVEN** nước chạm `e2e4` đang `animating` và hệ gọi đặt `movableSide = none` ở 50 ms, **THEN** sau 230 ms trạng thái là `locked` (không phải `ready`). **GIVEN** `play` ở `locked` và `applyExternalMove` là nước chiếu hết (P6 trước nước đó), **THEN** sau khi trượt xong trạng thái là `ended` và có dấu chiếu.
46. **[Unit]** (Edge Cases, `free-move`) **GIVEN** Luật cờ giả ở chế độ `free-move` báo "không có nước hợp lệ" và không có kết quả, **WHEN** người học nhấn một quân, **THEN** không phản hồi, trạng thái giữ `ready` (không phải `ended`) và không có sự kiện nào. **GIVEN** ván chuẩn hết nước đi có kết quả từ Luật cờ, **THEN** trạng thái là `ended`.
47. **[Unit]** (Core Rule 2, `select`) **GIVEN** chế độ `select` ở P1, **WHEN** chạm e4, **THEN** phát đúng 1 `square-tapped(e4)` và vị trí không đổi; **WHEN** hệ gọi gửi `setSelection([e4, d5])`, **THEN** đúng hai ô e4, d5 có dấu "ô đang chọn"; **WHEN** người học nhấn e2 rồi kéo tới e4, **THEN** không quân nào di chuyển và không có `move-played`; **WHEN** chạm ra ngoài bàn, **THEN** không có `square-tapped`.

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | Kích thước bàn tối thiểu dùng được và kích thước vùng chạm tối thiểu (NOT SOURCEABLE) | Chủ dự án, đo trên máy tính bảng của CLB | Trước khi khóa MVP |
| 2 | Điều khiển bằng bàn phím và trình đọc màn hình: tên quân, tên ô, nhãn bộ chọn quân phong (khóa i18n) | `design/accessibility-requirements.md`, `/ux-design` | Trước Pre-Production |
| 3 | ~~`prefers-reduced-motion`: khi nào dùng thời gian trượt 0 ms (NOT SOURCEABLE)~~ | Accessibility requirements, ADR | **Đã trả lời 2026-12-16:** ADR-0009 (Proposed) §4: bật thì mọi thời gian trượt 0 ms, vẫn phát `move-landed` (F2) |
| 4 | Trên cảm ứng có nâng quân lên khỏi ngón tay khi kéo không | Chơi thử MVP trên máy tính bảng | Khi chơi thử MVP |
| 5 | Chế độ soạn chú thích (đặt tô ô và mũi tên) cho Công cụ soạn bài | GDD Công cụ soạn bài | Vertical Slice |
| 6 | Giá trị màu, độ tương phản, kích thước ký hiệu, bộ quân SVG và kiểm tra giấy phép | `/art-bible` | Trước Production |
| 7 | ~~Cách vẽ bàn (SVG hay Canvas) và xử lý sự kiện con trỏ, cảm ứng~~ | ADR (`/architecture-decision`) | **Đã trả lời 2026-12-16:** SVG + DOM (`architecture.md`); Pointer Events, model thuần + view SVG, chuyển động rAF: ADR-0009 (Proposed) |
| 8 | Hiệu chỉnh F2 và F3: 150 ms + 40 ms/ô, trần 400 ms, 600 ms khi `view`, 4 px, 0,15 (tất cả là ước lượng) | Chơi thử MVP, có trẻ em | Khi chơi thử MVP |
| 9 | `move-played` phát lúc bắt đầu trượt: Âm thanh phản hồi có cần thêm sự kiện lúc quân tới ô (tiếng bắt quân)? | GDD Âm thanh phản hồi | **Đã trả lời 2026-12-08:** thêm `move-landed` (Core Rule 10; `feedback-audio.md` quy tắc 2) |
| 10 | Giả định "bàn áp nước lên `game` rồi báo hệ gọi" (Core Rule 3) có hợp với Trình chạy bài học, Đấu với AI (lùi nước để thử lại) và Đấu online (nước đối thủ từ mạng) | GDD của ba hệ đó | Khi viết các GDD đó |
| 11 | ~~MVP không có nút lật bàn; Phân tích sau ván có cần lật không~~ | GDD Phân tích sau ván | **Đã trả lời 2026-12-08:** không cần; Phân tích sau ván không hiện bàn cờ, hướng bàn do Xem hậu quả đặt theo `fen` (`post-game-analysis.md`, ghi chú cuối Open Questions) |
| 12 | Tọa độ luôn hiện hay tắt được (ví dụ ẩn ở các bài đầu của Bậc 1) | `/ux-design` | Trước Pre-Production |
| 13 | ~~Xem hậu quả phải gửi `motion`, `lastMove` và `checkSquare` trong mỗi khung và quyết bước lùi một nửa nước là `slide` hay `instant` (Core Rule 10); `consequence-replay.md` (Interactions, Visual/Audio) chưa nêu. Thêm: bảng tô sáng của Xem hậu quả (Core Rules 6) gán vai trò trung tính cho ô của `m`; bàn không nhận vai trò trung tính trong chú thích (bỏ 2026-12-04) và chỉ có một dấu nước vừa đi mỗi khung (`lastMove`), nên Xem hậu quả quyết `m` đi qua `lastMove` hay chỉ ở khung 0~~ | GDD Xem hậu quả (đồng bộ) | **Đã trả lời 2026-12-08:** `consequence-replay.md` Core Rule 6: bảng dữ liệu mỗi khung (`lastMove`, `checkSquare`, `motion`; bước lùi là `instant`), dấu `m` đi qua `lastMove` (không có vai trò trung tính trong chú thích), chỉ `threat` / `safe` được gửi |
| 14 | ~~Hệ gọi đổi `orientation` giữa hai bài tập và quay lại `play` sau phiên `view` của Xem hậu quả bằng cách nào (Trình chạy bài học OQ 10)~~ | Bàn cờ | **Đã trả lời 2026-12-08:** mở một phiên mới trong cả hai trường hợp; sau Xem hậu quả hệ gọi mở phiên `play` mới rồi `setGame(game, instant)`; không có `setOrientation` (Core Rule 1; cross-review 2026-12-08, C-03, C-12) |
