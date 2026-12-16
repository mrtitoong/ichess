# Phát hiện chủ đề lỗi

> **Status**: Designed
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-08
> **Last Verified**: 2026-12-08
> **Implements Pillar**: Pillar 2 — Mọi lỗi có đường về bài học; Pillar 1 — Hậu quả dạy tốt hơn lời nói (cung cấp lỗi cho Xem hậu quả)

## Summary

Phát hiện chủ đề lỗi xem từng nước của người học và gọi tên lỗi khi chắc chắn. MVP có
ba loại lỗi: quân bị treo, bỏ lỡ bắt quân, bỏ lỡ chiếu hết 1 nước. Mỗi lỗi được gắn
một chủ đề trong giáo trình, nên dẫn thẳng về bài cần học (Pillar 2). Một nước chỉ bị
gọi là lỗi khi đủ hai điều kiện: Stockfish thấy nước đó mất từ 200 cp trở lên, và luật
cờ thấy một mẫu lỗi cụ thể. Riêng chiếu hết 1 nước được xác định chỉ bằng luật. Hệ
chạy ngay sau từng nước khi có thầy kèm, và quét lại mọi ván sau khi ván kết thúc, cho
Xem hậu quả, Phân tích sau ván và Nhật ký lỗi.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Luật cờ, Tích hợp Stockfish, Giáo trình & dữ liệu bài học`

## Overview

**Phát hiện chủ đề lỗi** xem từng nước của người học và trả lời hai câu hỏi: nước
này có phải là lỗi không, và nếu có thì là loại lỗi nào. MVP nhận ba loại lỗi:
**quân bị treo** (để một quân bị bắt mà không đòi lại được), **bỏ lỡ bắt quân** (có
quân đối thủ ăn được mà không ăn), và **bỏ lỡ chiếu hết 1 nước**. Mỗi lỗi được gắn
một mã chủ đề trong danh mục của Giáo trình, nhờ đó lỗi nào cũng có đường về một bài
học cụ thể (Pillar 2). Hệ so sánh vị trí trước và sau nước đi, dùng Luật cờ để biết
quân nào tấn công ô nào và Stockfish để biết nước đi có hậu quả thật hay không. Hệ
chạy ở hai nơi. Trong ván **có thầy kèm**, nó kiểm tra ngay sau mỗi nước để Xem hậu
quả & tua lại diễn ra nước trừng phạt. **Sau mọi ván**, kể cả đấu thật, nó quét lại
toàn bộ ván cho Phân tích sau ván và Nhật ký lỗi. Ở đấu thật, hệ chỉ chạy khi ván đã
kết thúc (Pillar 5). Hệ chỉ xét nước của người học; nước yếu của bot là cố ý, do lớp
giảm sức tạo ra. Người học không gọi hệ này trực tiếp, nhưng mọi thứ họ thấy về lỗi
đều bắt đầu ở đây. Vì vậy **báo nhầm còn tệ hơn bỏ sót**: một lỗi bị gọi sai tên làm
người học mất lòng tin vào lời "thầy", và làm sai chỉ số kiểm chứng của MVP. Khi hệ
làm đúng, người học có cảm giác có một người thầy nhìn thấy đúng chỗ mình vấp, gọi
đúng tên lỗi và chỉ ra bài cần học lại.

## Detailed Design

### Core Rules

1. **Đầu vào.** Mỗi lần kiểm tra nhận đúng một **nước của người học** `m` (UCI) và
   vị trí trước nước đó `P_before` (FEN, kèm `moves` từ lần bắt quân hoặc đi Tốt gần
   nhất). `P_after` là vị trí sau `m`, do Luật cờ tạo trên một bản sao. Nước của bot
   không bao giờ được kiểm tra.
2. **Hai lần phân tích.** Hệ gửi Stockfish `analyse` với k = 1, ở độ sâu và giới hạn
   thời gian mặc định của Stockfish (`analysis_depth` 14, `analysis_time_cap_ms`
   1500):
   - Trên `P_before`, để lấy **nước tốt nhất** `b`, điểm `S_before` và PV của nó.
   - Trên `P_after`, để lấy **nước trừng phạt** `r` (nước tốt nhất của đối thủ),
     điểm `S_after` và PV của nó.
   - Mọi yêu cầu kèm `moves` và dùng **một trong hai owner**: `mistake-detection:live`
     cho kiểm tra trong ván có thầy kèm (Core Rule 10), `mistake-detection:scan` cho
     quét sau ván (Core Rule 12). Hai owner tách riêng vì Stockfish hủy yêu cầu cũ khi
     cùng owner gửi yêu cầu mới (Stockfish Core Rule 8): nếu dùng chung, một ván mới
     bắt đầu kiểm tra sẽ hủy yêu cầu của lần quét đang chạy và làm mất kết quả.
   - Trong mỗi owner, hệ gửi **tuần tự**: không gửi yêu cầu mới khi yêu cầu trước của
     cùng owner chưa xong.
   - Hai owner chia sẻ chung một hàng đợi FIFO của Stockfish, nên một yêu cầu `live`
     có thể phải chờ sau một yêu cầu `scan` đang chạy (tối đa `analysis_time_cap_ms`).
     Hệ gọi nên không bắt đầu quét trong lúc có ván có thầy kèm đang chạy.
   - Màu của người học (`learner`) được suy ra từ bên đi ở `P_before` khi kiểm tra
     trong ván có thầy kèm. Khi quét sau ván, `learner` là tham số của lời gọi
     (Core Rule 12), và chỉ nửa nước mà bên đi trùng `learner` mới được kiểm tra.
   - Câu hỏi mở số 5 của Stockfish được chốt như sau: k = 1, không cần độ sâu riêng.
3. **Cổng engine.** Độ mất `loss` là số điểm người học mất do đi `m` thay vì `b`,
   tính theo góc nhìn người học (công thức ở Formulas). Hai loại lỗi dựa vào engine
   (quân bị treo, bỏ lỡ bắt quân) chỉ được xét khi `loss ≥ mistake_loss_min_cp`. Dưới
   ngưỡng này, nước đi không bao giờ bị gọi là lỗi.
4. **Ba mẫu lỗi của MVP.** Ở đây Δquân là thay đổi `material_balance` của người học
   (công thức của Giáo trình), tính từ `P_before`.
   - **`missed-mate-in-1` (bỏ lỡ chiếu hết 1 nước):**
     - Điều kiện: ở `P_before` có ít nhất một nước chiếu hết ngay, và `m` không phải
       nước chiếu hết.
     - Cách xác định: chỉ dùng Luật cờ, thử từng nước hợp lệ trên bản sao. **Không
       qua cổng engine**: việc có nước chiếu hết là sự thật chắc chắn của bàn cờ, kể
       cả khi người học vẫn thắng sau đó.
   - **`hanging-piece` (quân bị treo):** cần đủ ba điều kiện.
     - Nước trừng phạt `r` là một nước **bắt quân** của người học.
     - Δquân sau chuỗi [`m`, `r`, nước đáp tốt nhất của người học trong PV] ≤
       −`hang_material_min`.
     - Qua cổng engine (quy tắc 3).
     - Bao gồm cả trường hợp quân đã bị treo từ trước mà người học không cứu.
     - Nếu đòn trừng phạt không phải là bắt quân ngay (ví dụ bắt đôi, chiếu rồi mới
       ăn), thì nước đó **không** phải `hanging-piece`.
   - **`missed-capture` (bỏ lỡ bắt quân):** cần đủ bốn điều kiện.
     - `b` là nước bắt quân.
     - Lời do `b`: Δquân sau [`b`, nước đáp tốt nhất của đối thủ] ≥
       `capture_gain_min`.
     - Lời do `b` trừ lời do `m` (Δquân sau [`m`, `r`]) ≥ `capture_gain_min`.
     - Qua cổng engine.
   - **Giới hạn đã biết:** vì k = 1, nước bắt quân lời chỉ được nhận ra khi nó là
     nước tốt nhất của engine.
   - **Giới hạn đã biết (cửa sổ 2 nửa nước):** `gain_b` đo sau `b` và nước đáp của đối
     thủ (F5). Nếu đối thủ đáp bằng một nước chiếu rồi mới lấy lại quân ở nửa nước thứ
     4, `gain_b` bị ước lượng cao. Cổng engine không chặn trường hợp này khi `b` vẫn là
     nước tốt nhất. MVP chấp nhận; bộ test có vị trí mồi cho trường hợp này (AC 28) và
     câu hỏi mở số 8 theo dõi.
5. **Không khớp mẫu nào.** Nước qua cổng engine nhưng không khớp mẫu nào được ghi là
   `unclassified`:
   - Được giữ trong kết quả, để Nhật ký lỗi biết lỗi nào nên thêm thành loại mới ở
     các tầng sau.
   - **Không** hiện cho người học, không có chủ đề, và **không** tính vào chỉ số
     kiểm chứng.
6. **Nhiều loại cùng lúc.** Kết quả liệt kê mọi loại khớp, kèm **một loại chính**
   theo thứ tự ưu tiên `missed-mate-in-1` > `hanging-piece` > `missed-capture`.
   - Chiếu hết đứng đầu vì được mất lớn nhất và chắc chắn.
   - Quân bị treo đứng thứ hai vì hậu quả hiện ngay trên bàn (Pillar 1).
   - `unclassified` chỉ có mặt khi không có loại nào khác.
7. **Bảng loại lỗi → chủ đề** do hệ này sở hữu, lưu trong file dữ liệu riêng
   `data/mistake-detection/topics.json`; bốn hằng số (`mistake_loss_min_cp`,
   `hang_material_min`, `capture_gain_min`, `verdict_min_depth`) nằm ở phần
   `mistakeDetection` của `data/tuning/tuning.json` (ADR-0008, Open Questions 9). Câu hỏi
   mở số 8 của Giáo trình được chốt ở đây.

   | Loại lỗi | Chủ đề |
   |---|---|
   | `missed-mate-in-1` | `checkmate-basic` |
   | `hanging-piece` | `defend-piece` |
   | `missed-capture` | `capture` |
   | `unclassified` | — |

   Mã chủ đề phải có trong danh mục của Giáo trình. Khi build, Giáo trình đọc bảng
   này để kiểm tra mỗi chủ đề trong bảng có bài `published` ở bậc 1.
8. **Kết quả cho mỗi nước** gồm:
   - Nửa nước (ply) và `m`.
   - `verdict`: `ok`, `mistake` hoặc `unassessed`.
   - `types` (danh sách loại khớp) và `primary` (loại chính).
   - `themes` (chủ đề tương ứng).
   - `S_before`, `S_after` (góc nhìn của Trắng, như Stockfish trả) và `loss`.
   - `b` kèm PV; `r` kèm PV (Xem hậu quả dùng lại, không phải hỏi engine lần nữa).
   - Danh sách nước chiếu hết bị bỏ lỡ, nếu có.
   - Cờ `truncated`.
   - `unclassified` có `verdict = mistake` nhưng có cờ `hidden = true`.
   - **Trường có thể là `null`** (người dùng kết quả phải xử lý, không đoán):
     - `S_before`, `b`, `loss`: `null` khi không gửi phân tích `P_before` (chỉ một nước
       hợp lệ) hoặc engine không dùng được.
     - `S_after`, `r`, `loss`: `null` khi không gửi phân tích `P_after` (`m` trùng `b`,
       `m` chiếu hết, hoặc engine không dùng được). Khi `m` làm hòa, `S_after = cp 0`
       (đặt cố định) và `r = null`.
9. **Khi kết quả engine không dùng được.** Gồm các trường hợp: engine không chạy,
   lỗi, hoặc kết quả `truncated` với `score = null`. Khi đó:
   - Hệ chỉ xét `missed-mate-in-1`, loại không cần engine.
   - Có lỗi chiếu hết bị bỏ lỡ → `mistake`. Không có → `unassessed`, **không bao
     giờ** `ok`.
   - Nước `unassessed` không được tính vào chỉ số kiểm chứng như một nước "không
     lỗi".
10. **Chế độ có thầy kèm (kiểm tra ngay trong ván):**
    1. Ngay khi đến lượt người học, nếu `P_before` có **hơn một** nước hợp lệ (Luật cờ
       cho biết), hệ gửi phân tích `P_before` trước, chạy trong lúc người học suy nghĩ,
       với owner `mistake-detection:live`. Nếu chỉ có một nước hợp lệ, hệ không gửi gì
       và chuyển thẳng sang `awaiting-move` (nước bắt buộc, xem Edge Cases).
    2. Khi người học đi, hệ xét `missed-mate-in-1` ngay.
    3. Hệ chờ phân tích `P_before` xong (không hủy nó), rồi gửi phân tích `P_after`.
    4. Đủ dữ liệu thì hệ trả kết quả cho Đấu với AI và Xem hậu quả.
    - Hiện lỗi nào và hiện thế nào là việc của các hệ đó.
    - **Bốn lời gọi của hệ gọi** (tên là hợp đồng ngữ nghĩa; chữ ký cuối cùng chốt cùng
      GDD Đấu với AI, Open Questions 10):
      - `beginTurn(P_before, moves)`: đến lượt người học (quy tắc 10.1).
      - `submitMove(m)`: người học đi (quy tắc 10.2–10.4); kết quả trả về khi đủ dữ
        liệu. Nước của người học làm ván kết thúc (chiếu hết, hòa) cũng đi qua lời gọi
        này và có kết quả như thường (Edge Cases).
      - `endGame(reason)`: ván kết thúc **không** bởi nước của người học. `reason` là một
        trong `resign` (xin thua), `abandoned` (rời ván), `bot-move` (nước của bot kết
        thúc ván) hoặc `aborted` (engine của bot hỏng); MVP không có đồng hồ nên không có
        hết giờ. Mọi `reason` xử lý như nhau: hệ hủy yêu cầu `live` đang chờ, không tạo kết
        quả cho nước chưa kiểm tra.
      - `takeBack(toPly)`: lùi nước (xem Edge Cases, Vòng đời). Chỉ **đặt lại**: hủy yêu
        cầu đang chờ và bỏ kết quả của các nước bị lùi; **không** gửi phân tích nào. Phân
        tích trước cho vị trí mới chỉ bắt đầu khi hệ gọi `beginTurn` (cross-review
        2026-12-08, C-01).
    - Sau `submitMove` làm ván kết thúc hoặc sau `endGame`, hệ gọi `scanGame`
      (quy tắc 12).
11. **Đấu thật:** trong ván, hệ **không gửi yêu cầu nào** cho engine (Pillar 5). Mọi
    phân tích dời đến lúc quét sau ván.
12. **Quét sau ván:** khi một ván kết thúc (mọi chế độ), hệ gọi
    `scanGame({ startFen, moves, learner, result })`:
    - `startFen` và `moves` (UCI) là cả ván; `learner` (`w` / `b`) là màu người học;
      `result` là kết quả ván; có thể là `resign`, `abandoned` hoặc `aborted`, những kết quả
      mà phát lại các nước không tái tạo được. Hệ **nhận nhưng không dùng** `result`: không
      dùng để quyết định loại lỗi, không đối chiếu với phát lại, và không trả lại trong kết
      quả quét (hệ gọi đã giữ `result` trong bản ghi ván).
    - Hệ tự phát lại ván trên một bản sao của Luật cờ để có từng `P_before` và `moves`
      kể từ lần bắt quân hoặc đi Tốt gần nhất (quy tắc 1). Chỉ các nửa nước do `learner`
      đi được kiểm tra, lần lượt từ đầu đến cuối, với owner `mistake-detection:scan`.
    - **Tái dùng kết quả của chế độ có thầy kèm:** với mỗi nước, nếu chế độ có thầy kèm
      đã tạo kết quả `ok` hoặc `mistake` cho cùng (FEN, `moves`, tham số), hệ dùng lại
      và không gửi engine. Kết quả `truncated` vẫn được dùng lại, giữ cờ `truncated`.
      Kết quả **`unassessed` không được dùng lại**: quét gửi lại phân tích cho nước đó,
      vì engine có thể đã chạy lại sau một lần lỗi thoáng qua, và để chỉ số kiểm chứng
      không thừa hưởng lỗi tạm thời. (Lý do tái dùng là tránh gửi lại việc đã làm; không
      cần kết quả giống hệt từng bit, vì kết quả `truncated` có thể khác nhau theo tải
      máy, xem AC 29.)
    - **Kết quả trả về:** một kết quả cho mỗi nước của người học, kèm `unassessedCount`.
      Mọi hệ nhận cùng một kết quả đầy đủ (gồm `hidden`, `unclassified` và `unassessedCount`)
      qua `scan-finished` của Đấu với AI; mỗi hệ tự lọc: Phân tích sau ván bỏ lỗi ẩn
      (`post-game-analysis.md` quy tắc 3), Nhật ký lỗi giữ tất cả (cross-review 2026-12-10, P2A-01).
    - **Tiến độ và hủy:** hệ báo tiến độ i/n (n là số nước của người học). Hệ gọi hủy
      bằng lời gọi `cancelScan()`; hệ giữ các kết quả đã có và trả về kết quả từng phần
      kèm `unassessedCount` và cờ lần quét chưa đủ (để hệ gọi đặt `scanComplete = false`).
      Chữ ký cuối cùng của lời gọi này chốt cùng Open Questions 10.

### States and Transitions

Mỗi lần quét sau ván đi qua các trạng thái sau:

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `idle` | Không có việc | `scanning` khi một ván kết thúc |
| `scanning` | Đang kiểm tra nước thứ i/n | `done` khi xong n nước; `cancelled` khi hệ gọi hủy |
| `done` | Đủ kết quả cho cả ván (có thể có nước `unassessed`) | `idle` |
| `cancelled` | Bị hủy giữa chừng, giữ các kết quả đã có | `scanning` khi được yêu cầu lại; bỏ qua các nước đã có kết quả |

Kiểm tra trong ván có thầy kèm, với mỗi nước:

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `pre-analysing` | Đang phân tích `P_before` trong lúc người học suy nghĩ | `awaiting-move` khi phân tích xong, hoặc ngay lập tức khi `P_before` chỉ có một nước hợp lệ (không gửi gì, Core Rule 10.1); `checking` nếu người học đi trước khi xong |
| `awaiting-move` | Đã có phân tích `P_before`, chờ người học đi | `checking` khi người học đi |
| `checking` | Xét chiếu hết, chờ `P_before` xong nếu cần, phân tích `P_after` | `reported` khi có kết quả |
| `reported` | Đã trả kết quả | `pre-analysing` khi đến lượt người học lần sau |

Từ mọi trạng thái trên: ván kết thúc (`endGame` với `resign`, `abandoned`, `bot-move` hoặc `aborted`)
→ hủy yêu cầu đang chờ của owner `live`, không tạo kết quả cho nước chưa kiểm tra, rồi
chuyển sang quét sau ván. **Ngoại lệ:** nước của người học làm ván kết thúc (chiếu hết,
hòa) không thuộc dòng này; nó đi hết `checking` → `reported` như thường và có kết quả
(Edge Cases, "Ván kết thúc ngay sau nước của người học"), rồi mới quét; lùi nước (`takeBack`) → hủy yêu cầu đang chờ, bỏ kết quả của nước bị lùi,
rồi chờ không gửi gì cho tới `beginTurn`, khi đó mới vào `pre-analysing` cho vị trí mới (xem
Edge Cases, Vòng đời).

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Luật cờ | ra và vào | Bản sao ván; danh sách nước hợp lệ; áp nước trên bản sao; có chiếu hết không; quân trên bàn (để đếm quân); cờ bắt quân của nước | Luật cờ |
| Tích hợp Stockfish | ra và vào | Ra: `analyse` k = 1, owner `mistake-detection:live` hoặc `mistake-detection:scan`, kèm `moves`. Vào: nước tốt nhất, điểm, PV, `truncated`, độ sâu đạt | Stockfish |
| Giáo trình | vào và ra | Vào: danh mục mã chủ đề, giá trị quân, công thức `material_balance`. Ra: bảng loại lỗi → chủ đề, cho kiểm tra lúc build | Giáo trình (danh mục, giá trị quân); hệ này (bảng ánh xạ) |
| Đấu với AI | vào và ra | Vào: chế độ ván (có thầy kèm hay đấu thật), bốn lời gọi `beginTurn` / `submitMove` / `endGame` / `takeBack` (Core Rule 10), `scanGame` (Core Rule 12). Ra: kết quả từng nước khi có thầy kèm; kết quả quét cả ván kèm tiến độ i/n | Hệ này |
| Xem hậu quả & tua lại | ra | Kết quả của nước: loại chính, `r` kèm PV, `b`, các nước chiếu hết bị bỏ lỡ (nguồn `coached-move` và `post-game`) | Hệ này |
| Phân tích sau ván | ra | Kết quả cả ván, đầy đủ như Nhật ký lỗi; Phân tích sau ván tự lọc lỗi ẩn | Hệ này |
| Nhật ký lỗi & đo kiểm chứng | ra | Kết quả cả ván, gồm cả `unclassified` và số nước `unassessed` | Hệ này |

*`game-designer`, `ai-programmer`, `systems-designer` không được tham vấn — Lean mode.
Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Điểm theo góc nhìn người học (`cmp_L`)

The cmp_L formula is defined as:

`cmp_L(S) = (learner = w) ? cmp(S) : −cmp(S)`, với `cmp(S) = cp` nếu S là dạng `cp`,
và `cmp(S) = sign(n_mate) × (MATE_CP − |n_mate|)` nếu S là dạng `mate n_mate`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `S` | score | `cp` hoặc `mate` | calculated (Stockfish) | Điểm theo góc nhìn Trắng (Stockfish Core Rule 6) |
| `learner` | enum | `w` / `b` | calculated | Màu quân của người học |
| `n_mate` | int | ±1…±250 | calculated | Số nước đến chiếu hết (đặt tên khác `m`, là nước của người học) |
| `MATE_CP` | int | 100000 | constant (Stockfish F2) | Dùng lại hằng số của Stockfish, không định nghĩa lại |

**Output Range:** khoảng −100000 đến +100000.
**Example:** người học cầm Đen, `S = cp +120` → `cmp_L = −120`.

### F2. Độ mất (`loss`)

The loss formula is defined as:

`loss = cmp_L(S_before) − cmp_L(S_after)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `S_before` | score | — | calculated | Điểm của `P_before` (người học đến lượt) |
| `S_after` | score | — | calculated | Điểm của `P_after` (đối thủ đến lượt) |
| `mistake_loss_min_cp` | int | 100–300 | data file | Cổng engine, đặt là **200** |

**Output Range:** về lý thuyết từ −2·MATE_CP đến +2·MATE_CP.
- `loss < 0` là nhiễu của engine: `P_after` được đánh giá sâu hơn một nửa nước.
  Trường hợp này tính như dưới cổng, không phải lỗi.
- Đi vào thế bị chiếu hết cho `loss` khoảng 100000, luôn qua cổng.
- Bỏ lỡ chiếu hết mà vẫn còn chiếu hết dài hơn cho `loss` rất nhỏ (ví dụ `mate 1` →
  `mate 3` cho loss = 2). Vì thế `missed-mate-in-1` không dùng `loss` (Core Rule 4).

**Example:** người học cầm Trắng, `S_before = cp +40`, `S_after = cp −260` →
`loss = 300` ≥ 200, qua cổng.

**Rationale:** 200 nhỏ hơn giá trị một quân nhẹ (khoảng 300 cp) nên quân treo thật
luôn qua cổng, và lớn hơn một Tốt (100 cp) nên đổi quân có bù đắp không bị gọi là
lỗi. Dùng thẳng centipawn, không đổi sang xác suất thắng: với người mới, treo quân là
bài học kể cả khi đang thắng đậm.
- **Ngoại lệ có chủ ý — đang có chiếu hết cưỡng bức:** điểm dạng `mate` đổi thành
  ±(`MATE_CP` − |n_mate|), nên khi người học đang có chiếu hết cưỡng bức và vẫn còn chiếu
  hết sau nước đi (ví dụ `mate +5` → `mate +7`), `loss` rất nhỏ và nước đi **không**
  bị gọi là lỗi, kể cả khi treo quân. Lý do: người học vẫn thắng cưỡng bức, báo lỗi ở
  đây dễ thành báo nhầm. Chiếu hết bị bỏ lỡ vẫn được bắt riêng bởi `missed-mate-in-1`.

### F3. Thay đổi quân sau một chuỗi nước (`Δmat`)

The delta_material formula is defined as:

`Δmat(seq) = material_balance_L(P_before + seq) − material_balance_L(P_before)`

`material_balance_L` là công thức `material_balance` của Giáo trình, với "own" là
người học, dùng bảng giá trị quân 1/3/3/5/9/0 của registry.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `seq` | danh sách nước UCI | 2–3 nửa nước | calculated | Chuỗi nước đo, áp lần lượt từ `P_before` |
| `material_balance_L` | int | −39…39 (vượt được khi phong cấp) | calculated (Giáo trình F1) | Cân bằng quân của người học |

**Output Range:** thường từ −39 đến +39; phong cấp có thể vượt khoảng này, và điều đó
hợp lệ.
- Nếu `seq` dài hơn số nửa nước có được (ván kết thúc, hoặc PV ngắn), đo ở nửa nước
  cuối cùng có được.

**Example:** `seq = [Nxe5, d6d5]`, trong đó Mã ăn Mã không được bảo vệ và đối thủ đi
nước khác → `Δmat = +3`.

### F4. Điều kiện quân bị treo (`hanging-piece`)

The hanging_piece formula is defined as:

`hanging = isCapture(r) ∧ Δmat([m, r, pv_after[1]]) ≤ −hang_material_min ∧ loss ≥ mistake_loss_min_cp`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `r` | UCI | — | calculated (Stockfish, PV của `P_after`) | Nước trừng phạt |
| `pv_after[1]` | UCI | — | calculated | Nước đáp tốt nhất của người học sau `r` |
| `hang_material_min` | int | 1–9 | data file | Đặt là **3** (chỉ tính từ một quân nhẹ trở lên) |

**Output Range:** true hoặc false.
**Example:** Trắng đi Mã tới g5 vào ô Tốt h6 đang tấn công; `r = h6g5`; người học
không ăn lại được → `Δmat = −3` ≤ −3, `loss = 300` → **true**. Nếu Mã có Tốt bảo vệ
và người học ăn lại → `Δmat = −3 + 1 = −2` → **false**.

### F5. Điều kiện bỏ lỡ bắt quân (`missed-capture`)

The missed_capture formula is defined as:

```
gain_b = Δmat([b, pv_before[1]])
gain_m = Δmat([m, r])
missed = isCapture(b) ∧ gain_b ≥ capture_gain_min ∧ (gain_b − gain_m) ≥ capture_gain_min ∧ loss ≥ mistake_loss_min_cp
```

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `b` | UCI | — | calculated (Stockfish, PV của `P_before`) | Nước tốt nhất |
| `pv_before[1]` | UCI | — | calculated | Nước đáp tốt nhất của đối thủ sau `b` |
| `gain_b`, `gain_m` | int | −39…39 | calculated | Lời nếu đi `b`; lời của nước thật `m` |
| `capture_gain_min` | int | 1–9 | data file | Đặt là **3** |

**Output Range:** true hoặc false.
**Example:** Mã đen ở e5 không được bảo vệ; `b = f3e5` → `gain_b = +3`. Người học đi
`a2a3`, đối thủ cứu Mã → `gain_m = 0` → 3 ≥ 3 và 3 − 0 ≥ 3; `loss = 290` → **true**.
Nếu người học ăn một Tượng khác cũng miễn phí → `gain_m = +3` → 3 − 3 = 0 → **false**.

### Ràng buộc giữa các ngưỡng

`mistake_loss_min_cp ≤ 100 × min(hang_material_min, capture_gain_min)`
- Nếu vi phạm, ngưỡng quân mất tác dụng. Ví dụ cổng 500 với ngưỡng quân 3: Mã bị treo
  không bao giờ được báo.
- File dữ liệu bị từ chối lúc build nếu vi phạm ràng buộc này.

### Hằng số

| Tên | Giá trị | Khoảng an toàn | Source | Lý do |
|---|---|---|---|---|
| `mistake_loss_min_cp` | 200 | 100–300 | data file | F2 |
| `hang_material_min` | 3 | 1–9 | data file | F4 |
| `capture_gain_min` | 3 | 1–9 | data file | F5 |
| `verdict_min_depth` | 8 | 6–14 | data file | Lỗi treo quân hay bắt quân 1–2 nước lộ rõ từ độ sâu 8, còn dưới mức đó dễ báo nhầm. Ràng buộc: `verdict_min_depth ≤ analysis_depth` của Stockfish |

Không có vòng phản hồi dương (positive feedback loop).

## Edge Cases

**Ván kết thúc ngay sau nước của người học**

- **If `m` chiếu hết đối thủ**: `verdict = ok`. Không gửi phân tích `P_after`.
- **If `m` làm hòa** (hết nước đi, không đủ quân, lặp 3 lần, 50 nước): không gửi
  phân tích `P_after`; hệ đặt `S_after = cp 0` vì vị trí hòa có điểm 0.
  - Nếu ở `P_before` có chiếu hết 1 nước, nước đó là `missed-mate-in-1`.
  - Nếu không, và `loss ≥ 200` (đang thắng mà tự làm hòa), nước đó là
    `unclassified`.

**Nước đi đặc biệt**

- **If `P_before` chỉ có một nước hợp lệ**: `verdict = ok`, không gửi phân tích nào.
  Nước bắt buộc không bao giờ là lỗi.
- **If `m` trùng `b`**: `verdict = ok`, không phân tích `P_after`. Nước tốt nhất không
  bao giờ là lỗi, kể cả khi engine đánh giá `P_after` hơi khác `P_before`.
- **If `r` vừa bắt quân vừa chiếu hết người học** (`S_after = mate −1`): không phải
  `hanging-piece`, mà là `unclassified`. Lý do: bài học ở đây là "không thấy mình bị
  chiếu hết", không phải "bảo vệ quân". MVP chưa có loại lỗi này. Nếu chiếu hết còn
  xa hơn (ví dụ treo Hậu rồi bị chiếu hết sau 12 nước), các mẫu vẫn áp dụng bình
  thường.
- **If `b` vừa bắt quân vừa chiếu hết**: cả `missed-mate-in-1` và `missed-capture` có
  thể cùng khớp. Loại chính là chiếu hết (Core Rule 6).
- **If `m` tự ăn quân đang được bảo vệ** (ví dụ Hậu ăn Tốt có Tốt bảo vệ, rồi bị ăn
  lại): `Δmat = +1 − 9 = −8`, nên khớp `hanging-piece` và dẫn về `defend-piece`. MVP
  chấp nhận cách gọi tên này. Tách thành loại "đổi quân thiệt", dẫn về chủ đề
  `piece-value`, là câu hỏi mở cho tầng sau.
- **If ăn tốt qua đường hoặc phong cấp có bắt quân**: được tính là nước bắt quân.
  Δmat đếm cả quân được phong. Phong cấp **không** bắt quân thì không bao giờ là
  `missed-capture`; nếu qua cổng engine thì là `unclassified`.

**Trường hợp engine ngăn báo nhầm**

- **If hai quân bị tấn công cùng lúc** (bị bắt đôi từ nước trước) và người học cứu
  một quân, quân kia bị ăn: `b` cũng mất quân, nên `loss` nhỏ và nước này **không**
  phải lỗi. Lỗi thật nằm ở nước trước đó: nước đã để bị bắt đôi, là `unclassified`
  nếu qua cổng.
- **If bot ở mức thấp không ăn quân bị treo**: nước của người học vẫn là
  `hanging-piece`, vì engine phân tích ở sức mạnh tối đa. Hậu quả được diễn ra bằng
  `r` (Xem hậu quả), không phụ thuộc vào việc bot thật có ăn hay không.
- **If bot cố ý đi sai để mất quân mà người học không ăn**: `missed-capture`. Đây là
  cơ hội học mà lớp giảm sức của Stockfish tạo ra có chủ đích.

**Kết quả engine**

- **If kết quả `truncated` có điểm, độ sâu đạt ≥ `verdict_min_depth` (8)**: dùng bình
  thường, giữ cờ `truncated = true` trong kết quả.
- **If độ sâu đạt < 8 ở một trong hai phân tích (`P_before` hoặc `P_after`), hoặc
  `score = null`, hoặc engine báo `engine-unavailable` hay `illegal-engine-move`**:
  xử lý như "engine không dùng được" (Core Rule 9). Chỉ xét chiếu hết; còn lại là
  `unassessed`. Ngưỡng `verdict_min_depth` áp cho **cả hai** phân tích.
- **If PV của `P_after` chỉ có `r`** (vì `r` kết thúc ván, hoặc Luật cờ cắt PV tại
  nước sai): Δmat đo ở nửa nước cuối cùng có được (F3).
- **If Stockfish trả `invalid-fen`**: không xảy ra với ván thật, vì mọi vị trí đều do
  Luật cờ tạo. Nếu vẫn xảy ra, nước đó là `unassessed` và hệ ghi log `invalid-fen`.

**Vòng đời**

- **If người học đi trước khi phân tích `P_before` xong**: chờ nó xong, không hủy và
  không gửi yêu cầu mới (Core Rules 2, 10).
- **If nước bị lùi trong ván có thầy kèm** (nếu Đấu với AI cho lùi): hệ hủy yêu cầu
  đang chờ của nó, bỏ kết quả của các nước đã lùi, và **không** tự gửi phân tích. Hệ gọi
  `beginTurn` cho vị trí mới (`ai-opponent.md` quy tắc 7(d)), khi đó hệ mới vào
  `pre-analysing`. Quét sau ván chỉ xét chuỗi nước cuối cùng của ván.
- **If ván rất dài**: thời gian quét xấu nhất ≈ 2 × số nước người học × 1500 ms, ví
  dụ 60 nước mất khoảng 3 phút trên máy yếu. Hệ báo tiến độ i/n. Hệ gọi có thể hủy;
  kết quả đã có được giữ, quét lại thì bỏ qua các nước đã có (bảng trạng thái).
- **If ván kết thúc vì xin thua hoặc rời ván khi đang đến lượt người học**: không có
  nước mới nào để kiểm tra. Phân tích `P_before` đang chờ (nếu có) bị hủy.
- **If một ván có thầy kèm mới bắt đầu trong lúc một lần quét đang chạy**: hai việc dùng
  hai owner khác nhau (Core Rule 2) nên không hủy nhau. Yêu cầu `live` xếp sau yêu cầu
  `scan` đang chạy trong hàng đợi Stockfish và có thể chờ tới `analysis_time_cap_ms`.
  Hệ gọi nên hoãn quét cho tới khi ván có thầy kèm kết thúc.
- **If đấu thật**: không có yêu cầu nào trong ván, kể cả phân tích trước (Core Rule
  11). Hệ gọi lỡ gửi nước của người học trong lúc đấu thật thì hệ từ chối, trả lỗi
  `not-allowed-in-real-play`.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Luật cờ | **Cứng** | Bản sao ván; danh sách nước hợp lệ; áp nước trên bản sao; có chiếu hết không và loại kết thúc; quân trên bàn (để đếm quân); cờ bắt quân của nước; kiểm tra và cắt PV (qua Stockfish) | MVP |
| Tích hợp Stockfish | **Cứng** cho 2 loại lỗi dựa vào engine; **mềm** cho cả hệ | `analyse` k = 1, kèm `moves`, owner `mistake-detection:live` / `mistake-detection:scan`; điểm, PV, `truncated`, độ sâu đạt. Không có engine thì hệ vẫn chạy nhưng chỉ nhận `missed-mate-in-1` (Core Rule 9) | MVP |
| Giáo trình & dữ liệu bài học | **Cứng** | Danh mục mã chủ đề (bảng ánh xạ chỉ được trỏ tới mã có trong danh mục); công thức `material_balance` và bảng giá trị quân | MVP |
| i18n | **Mềm** | Khóa `mistake.*` (đã xác nhận, `i18n.md`) cho tên và mô tả ngắn từng loại lỗi; họ khóa động theo loại, khai báo danh sách đóng | MVP |

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Giáo trình & dữ liệu bài học | **Cứng (lúc build)** | Bảng loại lỗi → chủ đề, để kiểm tra mỗi chủ đề trong bảng có bài `published` ở bậc 1 | MVP |
| Xem hậu quả & tua lại | **Cứng** (ván có thầy kèm; `post-game` qua Phân tích sau ván) | Kết quả từng nước: loại chính, `r` kèm PV, `b`, các nước chiếu hết bị bỏ lỡ | MVP |
| Đấu với AI | **Cứng** (chế độ có thầy kèm) | Kết quả từng nước ngay trong ván; quét sau ván khi ván kết thúc | MVP |
| Phân tích sau ván | **Cứng** | Kết quả cả ván, đầy đủ (cùng kết quả với Nhật ký lỗi); Phân tích sau ván tự lọc lỗi ẩn | MVP |
| Nhật ký lỗi & đo kiểm chứng | **Cứng** | Kết quả cả ván, gồm `unclassified` và số nước `unassessed` | MVP |
| *(VS)* Ôn tập ngắt quãng | Mềm (qua Nhật ký lỗi) | Không gọi trực tiếp | VS |

**Ngân sách hiệu năng phần luật** (trả lời câu hỏi mở số 2 của Luật cờ):

- **Việc phải làm cho mỗi nước của người học:**
  - Lấy danh sách nước hợp lệ ở `P_before` một lần.
  - Thử từng nước để tìm chiếu hết: áp nước trên bản sao rồi kiểm tra chiếu hết.
  - Áp tối đa khoảng 6 nước PV để đo Δmat.
- **Không dùng truy vấn "quân nào tấn công ô":** cách nhận diện dựa vào engine đã thay
  thế cách đếm tấn công và bảo vệ.
- **Ngân sách đề xuất:** phần luật cho một nước ≤ **50 ms** trên PC. Con số này là
  **ước lượng, chưa đo**; được đo ở Acceptance Criteria, và đo lại trên máy tính bảng
  (Open Questions).

## Visual/Audio Requirements

Hệ này không tự vẽ và không phát âm thanh. Nó cung cấp **dữ liệu để tô sáng**; Xem
hậu quả và Bàn cờ vẽ theo dữ liệu đó, dùng màu có nghĩa như Visual Anchor quy định
(đỏ là đe dọa hoặc hậu quả, kèm hình dạng cho người mù màu).

| Loại lỗi | Dữ liệu tô sáng hệ cung cấp |
|---|---|
| `hanging-piece` | Ô của quân bị ăn (ô đến của `r`) và quân ăn (ô đi của `r`) |
| `missed-capture` | Nước `b`: ô đi và ô đến |
| `missed-mate-in-1` | Mọi nước chiếu hết bị bỏ lỡ: ô đi và ô đến |

Không có âm thanh riêng. Âm thanh khi diễn ra hậu quả là việc của Xem hậu quả và Âm
thanh phản hồi.

*`art-director` không được tham vấn — Lean mode (hệ không tự vẽ). Xem lại thủ công
trước khi vào production.*

## Game Feel

- **Độ trễ trong ván có thầy kèm:** tính từ lúc người học thả quân đến lúc có kết
  quả. Vì `P_before` đã được phân tích trước, thường chỉ còn chờ một lần phân tích
  `P_after` cộng phần luật.
  - Mục tiêu: ≤ 500 ms trên PC. Đây là **ước lượng**: độ sâu 14 trên PC mất khoảng
    100–200 ms theo GDD Stockfish.
  - Trường hợp xấu nhất khi `P_before` đã phân tích xong: 1500 ms (giới hạn của engine)
    cộng 50 ms. Nếu người học đi ngay khi `P_before` chưa xong, hệ chờ nốt `P_before`
    (tối đa 1500 ms) rồi mới phân tích `P_after`, nên xấu nhất khoảng 3050 ms. Con số này
    khớp chuỗi 4550 ms của Đấu với AI (F1).
  - Hàng đợi Stockfish là FIFO dùng chung, nhưng bot không tranh hàng đợi với lần kiểm
    tra: Đấu với AI chỉ gửi `play` sau khi kết quả kiểm tra về, nên bot chờ kết quả rồi
    mới đi (`ai-opponent.md` Core Rule 5; Open Questions 6 đã trả lời).
- **Lòng tin quan trọng hơn tốc độ:** người học phải cảm thấy "thầy chỉ nói khi chắc
  chắn". Vì vậy hệ thà im lặng (`unassessed`, hoặc không báo) còn hơn đưa ra một lỗi
  sai.
- **Quét sau ván không làm đứng màn hình:** hệ báo tiến độ i/n để Đấu với AI hiện thanh
  tiến độ (trạng thái `scanning`, `ai-opponent.md`; cross-review 2026-12-08, C-11).

## UI Requirements

Hệ này không có màn hình riêng. Nó cung cấp cho giao diện của các hệ khác:

- **Khóa i18n cho tên và mô tả ngắn của từng loại lỗi** (ví dụ
  `mistake.hanging-piece.name`), do hệ này sở hữu. Tên chủ đề vẫn do Giáo trình sở
  hữu.
- **Tiến độ quét i/n**, cho Đấu với AI (trạng thái `scanning`; cross-review 2026-12-08, C-11).
- **Số nước `unassessed`**, để Phân tích sau ván có thể hiện "x nước chưa phân tích
  được" thay vì im lặng.
- Lỗi `unclassified` không bao giờ xuất hiện trên giao diện người học.

## Cross-References

| Tài liệu | Phần được dẫn | Dùng ở |
|---|---|---|
| `design/gdd/game-concept.md` | MVP Definition (3 loại lỗi, chỉ số kiểm chứng), Pillar 1, 2, 5, rủi ro báo nhầm | Overview; Core Rules 5, 9, 11; AC 28 |
| `design/gdd/systems-index.md` | High-Risk Systems (báo nhầm, bộ test vị trí); cắt vòng phụ thuộc Giáo trình ↔ Phát hiện lỗi | Core Rule 7; AC 28 |
| `design/gdd/curriculum.md` | Core Rules 3–5 (danh mục chủ đề, tra cứu chủ đề → bài); Formula 1 `material_balance`; Formula 2 (đo sau nước đáp); Open Question 8 | Core Rules 4, 7; F3; AC 30 |
| `design/gdd/stockfish-integration.md` | Core Rules 4–6, 8 (`analyse`, ngân sách tìm, quy ước điểm, hàng đợi theo owner); F2 (`cmp`, `MATE_CP`); Edge Cases (cắt PV, `truncated`); Open Question 5 | Core Rules 2, 9; F1, F2; Edge Cases |
| `design/gdd/chess-rules.md` | Core Rules 3–5 (truy vấn, bản sao, kết thúc ván); Open Question 2 | Core Rule 4; Dependencies |
| `design/gdd/ai-opponent.md` | Core Rules 7, 11–12 (bốn lời gọi, lý do `endGame`, `scanGame`, `scan-finished`); OQ 5, 13 | Core Rules 10, 12; Open Questions 10 |
| `design/gdd/mistake-log.md` | Core Rule 2 (hình dạng kết quả, `unassessedCount`) | Core Rules 8, 12 |
| `design/gdd/post-game-analysis.md` | Lỗi không bị ẩn kèm chủ đề | Core Rule 12; AC 12 |

## Acceptance Criteria

Nhãn: **[Unit]** dùng engine giả trả sẵn điểm và PV (tái lập); **[Int]** dùng
Stockfish 19.0.1 thật; **[Build]** kiểm tra lúc build; **[Perf]** đo hiệu năng. Các
vị trí cụ thể nằm trong bộ test vị trí (AC 28), do tác giả soạn và chạy thử.

**Đầu vào và yêu cầu engine**

1. **[Unit]** **GIVEN** một ván có thầy kèm, **WHEN** bot đi một nước, **THEN** hệ không tạo kết quả nào cho nửa nước đó; chỉ nửa nước của người học có kết quả.
2. **[Unit]** **GIVEN** engine giả ghi lại mọi yêu cầu, **WHEN** kiểm tra một nước thường của người học, **THEN** có đúng 2 yêu cầu `analyse`, cả hai có k = 1, owner `mistake-detection:live`, kèm `moves`; yêu cầu thứ hai chỉ được gửi sau khi yêu cầu thứ nhất đã trả kết quả.
3. **[Unit]** **GIVEN** chế độ có thầy kèm, **WHEN** đến lượt người học, **THEN** yêu cầu phân tích `P_before` được gửi trước khi người học đi; **WHEN** người học đi trước khi yêu cầu đó xong, **THEN** yêu cầu không bị hủy và không có yêu cầu `P_after` nào được gửi trước khi nó xong.

**Cổng engine và các mẫu lỗi**

4. **[Unit]** **GIVEN** nước trừng phạt `r` bắt quân, Δmat = −3, **WHEN** `loss` = 199, **THEN** nước đó không phải lỗi (`ok`); **WHEN** `loss` = 200, **THEN** `types` chứa `hanging-piece`.
5. **[Unit]** **GIVEN** `loss` = 300 và `r` bắt quân, **WHEN** Δmat([m, r, pv_after[1]]) = −3, **THEN** có `hanging-piece`; **WHEN** Δmat = −2, **THEN** không có.
6. **[Unit]** **GIVEN** `loss` = 300, Δmat = −3, **WHEN** `r` không phải nước bắt quân (ví dụ một nước bắt đôi), **THEN** không có `hanging-piece`, và `types = [unclassified]`.
7. **[Unit]** **GIVEN** `b` là nước bắt quân với `gain_b` = 3, `loss` = 290, **WHEN** `gain_m` = 0, **THEN** có `missed-capture`; **WHEN** `gain_m` = 1, **THEN** không có (3 − 1 < 3); **WHEN** `gain_b` = 2, **THEN** không có.
8. **[Unit]** **GIVEN** `b` không phải nước bắt quân (ví dụ phong cấp không ăn quân) và `loss` = 400, **WHEN** kiểm tra, **THEN** không có `missed-capture`; `types = [unclassified]`.
9. **[Unit]** **GIVEN** `P_before` có một nước chiếu hết ngay và người học đi nước khác, **WHEN** `loss` = 2 (vẫn còn chiếu hết dài hơn), **THEN** có `missed-mate-in-1`, và kết quả liệt kê đủ mọi nước chiếu hết bị bỏ lỡ.
10. **[Unit]** **GIVEN** `P_before` có nước chiếu hết ngay, **WHEN** người học đi đúng một nước chiếu hết (kể cả không phải nước `b`), **THEN** `verdict = ok` và không có yêu cầu `P_after`.

**Nhiều loại, unclassified, bảng ánh xạ**

11. **[Unit]** **GIVEN** một nước khớp cả `missed-mate-in-1` và `hanging-piece`, **WHEN** kiểm tra, **THEN** `types` chứa cả hai và `primary = missed-mate-in-1`; **GIVEN** khớp `hanging-piece` và `missed-capture`, **THEN** `primary = hanging-piece`.
12. **[Unit]** **GIVEN** `loss` ≥ 200 mà không khớp mẫu nào, **WHEN** kiểm tra, **THEN** `verdict = mistake`, `types = [unclassified]`, `hidden = true`, không có chủ đề; kết quả quét có nước này với `hidden = true` (Phân tích sau ván tự bỏ nó theo quy tắc 3 của nó; cross-review 2026-12-10, P2A-01).
13. **[Unit]** **GIVEN** bảng ánh xạ mặc định, **WHEN** có kết quả `hanging-piece`, `missed-capture`, `missed-mate-in-1`, **THEN** `themes` lần lượt là `defend-piece`, `capture`, `checkmate-basic`.
14. **[Build]** **GIVEN** bảng ánh xạ trỏ tới một mã không có trong danh mục chủ đề, **WHEN** chạy build, **THEN** build thất bại và báo mã đó.
15. **[Build]** **GIVEN** file dữ liệu có `mistake_loss_min_cp` = 400, `hang_material_min` = 3, **WHEN** chạy build, **THEN** build thất bại vì vi phạm ràng buộc 400 > 300; **WHEN** đặt 300, **THEN** build qua. **GIVEN** `verdict_min_depth` = 15 > `analysis_depth` 14, **THEN** build thất bại.

**Công thức**

16. **[Unit]** **GIVEN** người học cầm Đen, **WHEN** `S` = `cp +120`, **THEN** `cmp_L = −120`; **WHEN** `S` = `mate −3`, **THEN** `cmp_L = +99997`.
17. **[Unit]** **GIVEN** `cmp_L(S_before)` = 50, `cmp_L(S_after)` = 80 (`loss` = −30), **WHEN** kiểm tra, **THEN** `verdict = ok`.
18. **[Unit]** **GIVEN** PV của `P_after` chỉ có `r`, **WHEN** tính Δmat([m, r, pv_after[1]]), **THEN** đo tại vị trí sau `r`, không báo lỗi thiếu nước.
19. **[Unit]** **GIVEN** `b` là phong cấp có ăn Xe, **WHEN** tính `gain_b`, **THEN** kết quả gồm +5 (Xe bị ăn) và +8 (Tốt thành Hậu), trừ đi nước đáp của đối thủ.

**Engine không dùng được**

20. **[Unit]** **GIVEN** engine báo `engine-unavailable`, **WHEN** kiểm tra một nước không bỏ lỡ chiếu hết, **THEN** `verdict = unassessed`, không bao giờ `ok`; **WHEN** nước đó bỏ lỡ chiếu hết 1 nước, **THEN** `verdict = mistake`, `types = [missed-mate-in-1]`.
21. **[Unit]** **GIVEN** kết quả `truncated` có điểm, **WHEN** độ sâu đạt = 8, **THEN** kết quả được dùng và `truncated = true`; **WHEN** độ sâu đạt = 7, **THEN** xử lý như AC 20. **GIVEN** phân tích `P_before` đạt độ sâu 14 và phân tích `P_after` `truncated` ở độ sâu 7, **THEN** cũng xử lý như AC 20 (ngưỡng áp cho cả hai phân tích).

**Edge cases**

22. **[Unit]** **GIVEN** chế độ có thầy kèm và `P_before` chỉ có một nước hợp lệ, **WHEN** đến lượt người học và sau khi họ đi nước đó, **THEN** không có yêu cầu engine nào được gửi ở cả hai thời điểm, `verdict = ok`, và các trường `S_before`, `b`, `S_after`, `r`, `loss` là `null`.
23. **[Unit]** **GIVEN** `m` trùng `b`, **WHEN** kiểm tra, **THEN** `verdict = ok` và không có yêu cầu `P_after`.
24. **[Unit]** **GIVEN** `cmp_L(S_before)` = +500 và `m` làm hết nước đi (hòa), không có chiếu hết 1 nước, **WHEN** kiểm tra, **THEN** không gửi yêu cầu `P_after`, `S_after = cp 0`, `types = [unclassified]`.
25. **[Unit]** **GIVEN** `r` bắt quân và chiếu hết người học (`S_after = mate −1`), Δmat = −3, **WHEN** kiểm tra, **THEN** không có `hanging-piece`; `types = [unclassified]`.

**Vòng đời**

26. **[Unit]** **GIVEN** ván đấu thật đang diễn ra, **WHEN** đấu hết ván, **THEN** engine giả nhận 0 yêu cầu từ `mistake-detection` cho tới khi ván kết thúc; **WHEN** hệ gọi gửi một nước của người học trong lúc ván đang diễn ra, **THEN** trả lỗi `not-allowed-in-real-play`.
27. **[Unit]** **GIVEN** ván có thầy kèm đã kiểm tra đủ mọi nước (không nước nào `unassessed`), **WHEN** ván kết thúc và quét sau ván chạy, **THEN** không có yêu cầu engine mới nào, và kết quả quét trùng kết quả từng nước. **GIVEN** quét bị hủy ở nước 5/20, **WHEN** quét lại, **THEN** bỏ qua 4 nước đã có kết quả và tiến độ báo đúng i/20.

**Tích hợp và chất lượng nhận diện**

28. **[Int]** **GIVEN** bộ test vị trí do tác giả soạn: mỗi loại lỗi ≥ 10 vị trí có lỗi đúng loại, và ≥ 15 vị trí "sạch" (nước tốt, thí quân có bù đắp, đổi quân ngang giá, bị bắt đôi rồi cứu một quân; vị trí mồi cho cửa sổ 2 nửa nước của F5: nước bắt quân mà đối thủ đáp bằng chiếu rồi lấy lại quân; và vị trí mà `loss` ≥ 200 do một nguyên nhân khác — ví dụ đe dọa chiếu hết — trong khi có một quân trông như bị treo hoặc một quân ăn được), **WHEN** chạy với Stockfish 19.0.1 thật **ở độ sâu cố định `analysis_depth` (14), không dùng giới hạn thời gian** (để kết quả tái lập được trong CI; hành vi khi bị cắt giờ đã có AC 21 và AC 29 với engine giả), **THEN** **0 vị trí sạch bị báo lỗi không ẩn** (không báo nhầm), và ≥ 80% vị trí có lỗi được nhận đúng loại *(80% là ước lượng, hiệu chỉnh sau khi chạy bộ test)*. **Lưu ý:** với ≥ 15 vị trí sạch, "0 báo nhầm" là bộ chống hồi quy (regression guard), không phải bằng chứng thống kê về tỉ lệ báo nhầm; mỗi lần thêm hoặc sửa mẫu lỗi phải thêm vị trí sạch tương ứng vào bộ test.
29. **[Int]** **GIVEN** cùng một ván, **WHEN** quét sau ván hai lần trên cùng máy, **THEN** mọi nước có kết quả không `truncated` giống hệt nhau giữa hai lần. Kết quả `truncated` bị loại khỏi phép so sánh, vì giới hạn thời gian làm độ sâu đạt phụ thuộc tải máy. **[Unit]** Với engine giả trả kết quả cố định, hai lần quét cho kết quả giống hệt nhau cho mọi nước.
30. **[Int]** **GIVEN** một nước có kết quả `hanging-piece` ở bậc 1, **WHEN** Phân tích sau ván tra chủ đề `defend-piece` qua Giáo trình (Core Rule 5 của Giáo trình), **THEN** nhận được bài `published` ở bậc 1.
31. **[Perf]** **GIVEN** bộ test vị trí của AC 28, **WHEN** đo riêng phần luật (không tính thời gian engine) trên PC, **THEN** mỗi nước ≤ 50 ms.

**Owner, ngưỡng cưỡng bức và độ trễ**

32. **[Unit]** **GIVEN** một lần quét đang chờ yêu cầu `mistake-detection:scan`, **WHEN** một ván có thầy kèm bắt đầu và gửi yêu cầu `mistake-detection:live`, **THEN** yêu cầu `scan` không bị hủy và vẫn trả kết quả; ngược lại, hai yêu cầu `scan` liên tiếp của cùng một lần quét vẫn gửi tuần tự (không có yêu cầu mới khi yêu cầu trước chưa xong).
33. **[Unit]** **GIVEN** `S_before = mate +5` và `S_after = mate +7` (cùng góc nhìn người học), `r` bắt một Mã, **WHEN** kiểm tra, **THEN** `loss` = 2, không có `hanging-piece`, `verdict = ok` (ngoại lệ có chủ ý ở F2).
34. **[Perf]** **GIVEN** chế độ có thầy kèm, `P_before` đã được phân tích xong từ trước, **WHEN** đo từ lúc người học đi đến lúc có kết quả, trên PC và với bot không tìm nước song song, **THEN** trung vị ≤ 500 ms và lớn nhất ≤ 1550 ms *(500 ms là ước lượng, hiệu chỉnh sau khi đo)*.

**Hợp đồng gọi, vòng đời và dữ liệu cung cấp**

35. **[Unit]** **GIVEN** `scanGame({ startFen, moves, learner = b, result })` với 40 nửa nước, **WHEN** quét, **THEN** chỉ 20 nửa nước của Đen có kết quả (n = 20), mỗi nước dùng đúng `P_before` và `moves` kể từ lần bắt quân hoặc đi Tốt gần nhất, và mọi yêu cầu mang owner `mistake-detection:scan`. **GIVEN** `result` là `resign`, `abandoned` hoặc `aborted`, **THEN** các nước vẫn được quét như thường, loại lỗi không đổi so với cùng ván có `result` khác, và kết quả quét không chứa `result`.
36. **[Unit]** **GIVEN** chế độ có thầy kèm tạo kết quả `unassessed` cho nước 5 (engine giả báo `engine-unavailable`) và `ok`/`mistake` cho các nước khác, **WHEN** ván kết thúc và quét chạy với engine đã hoạt động lại, **THEN** engine giả nhận đúng các yêu cầu cho nước 5 (owner `scan`) và không nhận yêu cầu nào cho các nước còn lại; nước 5 có kết quả mới và `unassessedCount` được tính lại.
37. **[Unit]** **GIVEN** trạng thái `checking`, **WHEN** nước `m` của người học là nước chiếu hết, **THEN** `submitMove` trả kết quả `verdict = ok` và quét chạy sau đó. **GIVEN** trạng thái `pre-analysing` hoặc `checking`, **WHEN** `endGame(reason)` với `reason` là `resign`, `abandoned`, `bot-move` hoặc `aborted`, **THEN** yêu cầu `live` đang chờ bị hủy, không có kết quả nào cho nước chưa kiểm tra, và nước đó được kiểm tra khi quét.
38. **[Unit]** **GIVEN** đã có kết quả cho nước ở nửa nước 3 và 5 và một yêu cầu `live` đang chờ, **WHEN** `takeBack(2)`, **THEN** yêu cầu đang chờ bị hủy, kết quả của nửa nước 3 và 5 bị bỏ, và engine giả nhận 0 yêu cầu mới; **WHEN** sau đó `beginTurn` cho vị trí mới, **THEN** hệ gửi đúng một yêu cầu phân tích trước (`pre-analysing`) nếu có hơn một nước hợp lệ.
39. **[Unit]** **GIVEN** quét một ván có n = 20 nước của người học, **WHEN** quét chạy, **THEN** tiến độ báo i/20 tăng dần và kết thúc ở 20/20, và `unassessedCount` bằng số nước `unassessed` trong kết quả.
40. **[Unit]** **GIVEN** các loại `hanging-piece`, `missed-capture`, `missed-mate-in-1`, **WHEN** lấy dữ liệu tô sáng, **THEN** nhận lần lượt: ô đi và ô đến của `r`; ô đi và ô đến của `b`; ô đi và ô đến của mọi nước chiếu hết bị bỏ lỡ; `unclassified` không có dữ liệu tô sáng. **GIVEN** danh sách loại lỗi không bị ẩn, **THEN** mỗi loại có khóa i18n `mistake.<loại>.name` và `mistake.<loại>.description` (`[Build]` kiểm tra khóa tồn tại).
41. **[Unit]** **GIVEN** Stockfish trả `invalid-fen` cho một yêu cầu, **WHEN** kiểm tra nước đó, **THEN** `verdict = unassessed` (trừ khi bỏ lỡ chiếu hết 1 nước) và hệ ghi log `invalid-fen`.

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | Soạn bộ test vị trí của AC 28: ≥ 10 vị trí cho mỗi loại lỗi và ≥ 15 vị trí sạch | Chủ dự án | Trước khi code hệ này |
| 2 | Hiệu chỉnh `mistake_loss_min_cp`, `hang_material_min`, `capture_gain_min`, `verdict_min_depth` và ngưỡng 80% ở AC 28 | Chạy bộ test, rồi chơi thử MVP | Sau khi có bộ test |
| 3 | Ngân sách 50 ms cho phần luật và thời gian quét một ván trên máy tính bảng của CLB | Chủ dự án, đo trên máy thật | Trước khi khóa MVP |
| 4 | k = 1 bỏ sót `missed-capture` khi nước bắt quân lời không phải nước tốt nhất; có cần k = 3 không | Kết quả bộ test | Sau khi có bộ test |
| 5 | Thêm loại lỗi mới từ dữ liệu `unclassified` (bắt đôi, ghim, không thấy bị chiếu hết, đổi quân thiệt → `piece-value`) | GDD này, dựa trên Nhật ký lỗi | Vertical Slice |
| 6 | ~~Đấu với AI có cho lùi nước ở chế độ có thầy kèm không; bot có chờ kết quả kiểm tra rồi mới đi không~~ **Đã trả lời 2026-12-08:** chỉ lùi nước qua "Thử lại"; bot chờ kết quả kiểm tra rồi mới đi (`ai-opponent.md` Core Rules 5, 7) | GDD Đấu với AI | Xong |
| 7 | Kết quả phân tích chỉ giữ trong bộ nhớ hay lưu qua phiên | GDD Nhật ký lỗi, Lưu trên máy | **Đã trả lời:** không lưu kết quả đầy đủ; Nhật ký lỗi lưu bản tối giản (`mistake-log.md` quy tắc 8, `local-storage.md` quy tắc 13) |
| 8 | Cửa sổ 2 nửa nước của F5 (`gain_b`) có thể ước lượng cao khi đối thủ đáp bằng chiếu rồi lấy lại quân; có cần đo hết chuỗi bắt quân trong PV (đến nước yên đầu tiên) không | Kết quả bộ test (vị trí mồi, AC 28) | Sau khi có bộ test |
| 9 | Đường dẫn và định dạng file dữ liệu (bảng loại lỗi → chủ đề và bốn hằng số) | **Đã trả lời (ADR-0008, Proposed):** bảng ở `data/mistake-detection/topics.json`, bốn hằng số ở `data/tuning/tuning.json` phần `mistakeDetection`; ràng buộc chặn lúc build do ADR-0008 kiểm | Trước khi code hệ này |
| 10 | Chữ ký cuối cùng của `beginTurn`, `submitMove`, `endGame`, `takeBack`, `scanGame` và `cancelScan` (Core Rules 10, 12). Ngữ nghĩa và các lý do `endGame` đã khớp ai-opponent.md (OQ 5, 13); còn lại là kiểu dữ liệu cụ thể | Kiến trúc, cùng GDD Đấu với AI | Trước khi code hệ này |
