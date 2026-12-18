# Nhật ký lỗi & đo kiểm chứng

> **Status**: Approved (review 2026-12-08)
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-07
> **Implements Pillar**: Kiểm chứng giả thuyết cốt lõi (Pillar 1 — Hậu quả dạy tốt hơn lời nói; Pillar 2 — Mọi lỗi có đường về bài học)

## Summary

Nhật ký lỗi & đo kiểm chứng ghi lại mọi ván đã chơi cùng các lỗi tìm thấy trong ván, rồi đo
xem sau khi học một bài, người học có ít mắc lại đúng loại lỗi đó hơn không (5 ván sau so với
5 ván trước). Người học không thấy con số nào; hệ xuất một tệp JSON mỗi thiết bị để đội sản
phẩm và CLB gộp lại và quyết định tiếp tục, đổi hướng hay bỏ giả thuyết cốt lõi. Hệ tồn tại
vì Pillar 1 và 2 chỉ đáng đầu tư nếu bài học thực sự làm giảm lỗi lặp lại.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Đấu với AI, Phát hiện chủ đề lỗi, Kiểm tra thành thạo, Giáo trình, Lưu dữ liệu trên máy, Phân tích sau ván (mềm), Luật cờ (mềm), Màn hình chính (mềm), i18n (mềm)`

## Overview

Nhật ký lỗi & đo kiểm chứng là lớp dữ liệu ghi lại **mọi ván người học đã chơi và mọi lỗi
tìm thấy trong ván**, rồi dùng chúng để trả lời một câu hỏi duy nhất của MVP: *học xong một
bài, người học có ít mắc lại đúng loại lỗi đó hơn không?* Hệ nhận bản ghi ván và kết quả quét
từ Đấu với AI (gồm cả lỗi `unclassified` bị ẩn với người học, các nước chưa phân tích được và
các lần thử lại trong ván có thầy kèm), nhận mốc "đã học bài" từ Kiểm tra thành thạo, lưu qua
Lưu dữ liệu trên máy, và tính **chỉ số kiểm chứng** của concept: số lần mắc lại ba loại lỗi
của MVP trong 5 ván **sau** khi học bài tương ứng so với 5 ván **trước**. Hệ cũng xuất dữ liệu
để gộp nhiều học viên (MVP chưa có tài khoản nên mỗi máy là một nguồn riêng).

Hệ **không tự phát hiện lỗi, không quyết nước nào là lỗi, không đổi tiến độ học và không chấm
điểm người học**: nó chỉ ghi và đo. Người học gần như không chạm vào nó trực tiếp; điều họ
cảm nhận là các ván của mình không biến mất và lỗi của mình được đếm để cải thiện bài học chứ
không để xếp hạng. Người hưởng lợi chính ở MVP là đội làm sản phẩm và huấn luyện viên của
CLB, những người cần biết giả thuyết có đứng vững để quyết định tiếp tục, đổi hướng hay bỏ.

## Detailed Design

### Core Rules

1. **Mỗi ván kết thúc tạo một mục.** Khi nhận `game-ended` từ Đấu với AI, hệ tạo ngay một
   **mục ván** cho mọi chế độ và mọi kết quả (kể cả `abandoned`, `aborted`), để không mất dữ
   liệu; ván có đủ điều kiện đo hay không là việc của quy tắc 5. Bản ghi mang `gameId` do Đấu
   với AI cấp (có trong bản ghi và trong `scan-finished`, `ai-opponent.md` quy tắc 11). Nhận lại cùng
   `gameId` thì không tạo mục thứ hai: phần bản ghi được thay, `scan` và `engagement` đã có
   được giữ.
2. **Mục ván lưu gì.**
   - `gameId`, `seq` (số thứ tự tăng dần do hệ cấp), `endedAt` (đồng hồ máy).
   - Bản ghi: `startFen`, `moves`, `learner`, `level`, `mode`, `result`, `pgn` (có khi Đấu với AI
     tạo được; nhận từ `game-ended` và lưu nguyên, ADR-0012).
   - `flagged`: các mục `{ ply, m, retried, result }`, trong đó `result` chỉ gồm `verdict`,
     `hidden`, `types`, `primary`, `themes`, `truncated`.
   - `scan`: `status` (`pending` / `complete` / `cancelled` / `interrupted`), `results` (mỗi
     nửa nước đã quét của người học: `ply`, `m`, `verdict`, `hidden`, `types`, `primary`,
     `themes`, `truncated`), `unassessedCount`.
   - `engagement`: danh sách sự kiện tương tác (quy tắc 6).
   - **Không lưu** đường đi của engine (PV), điểm đánh giá hay `loss`. Muốn xem lại ván cũ có
     PV thì quét lại từ bản ghi (Phân tích sau ván OQ 1, Vertical Slice).
3. **Trạng thái quét.** Mục mới có `scan.status = pending`. `scan-finished` với
   `scanComplete = true` đặt `complete` và điền kết quả; `scanComplete = false` đặt
   `cancelled`. Mục còn `pending` khi ứng dụng khởi động lại (quét không bao giờ xong, ví dụ
   đóng tab) được đổi thành `interrupted`. Mục `cancelled` và `interrupted` được giữ và xuất,
   nhưng **không vào cửa sổ đo**. `scan-finished` thứ hai cho cùng `gameId` thay kết quả và
   trạng thái (không gộp).
4. **Một "lần mắc lỗi".** Với mỗi ván và mỗi chủ đề `T`, tập lần mắc là các nước **khác nhau**
   theo (`ply`, `m`) mà người học đã đi và bị gọi là lỗi có chủ đề `T`:
   - lấy từ kết quả quét (`verdict = mistake`, `hidden = false`) **và** từ các mục `flagged`,
     kể cả `retried = true`;
   - cùng (`ply`, `m`) xuất hiện ở cả hai nơi thì **kết quả quét thắng**; mục `flagged` có
     `retried = false` mà không có kết quả quét tương ứng vẫn được tính;
   - mỗi **điểm quyết định** (`ply`) chỉ tính **một lần** cho mỗi chủ đề, dù người học thử bao
     nhiêu nước ở đó (chặn vòng thử lại không giới hạn; F1). Hệ không có `fen` trong mục
     `flagged`, nên hai vị trí khác nhau cùng `ply` (sau khi lùi về nước sớm hơn) bị coi là
     một điểm: chấp nhận ở MVP (Open Questions);
   - một nước có nhiều chủ đề trong `themes` tính cho **từng** chủ đề;
   - lỗi `unclassified` / `hidden` và nước `unassessed` **không** được tính (không có chủ đề,
     hoặc chưa biết).
5. **Cửa sổ trước/sau, theo từng cặp (người học, chủ đề).** "Bài dạy chủ đề `T`" là bài Giáo
   trình trả về khi tra `T` ở bậc nhỏ nhất của giáo trình (MVP: bậc 1). Mốc học `t` là
   `firstPracticedAt` của bài đó, lấy từ `learnedTimestamps` của Kiểm tra thành thạo. Ván
   **đủ điều kiện** khi `scan.status = complete`, `unassessedCount = 0` và người học đi ít nhất
   `min_learner_moves` nước. Trong các ván đủ điều kiện: **cửa sổ trước** là `window_games` ván gần nhất có
   `endedAt < t`; **cửa sổ sau** là `window_games` ván sớm nhất có `endedAt ≥ t`. Chưa có `t`
   (chưa học bài): cặp `not-learned`. Một trong hai cửa sổ thiếu ván: cặp `not-enough-data`,
   kèm số ván hiện có. Ngược lại cặp có `before` và `after` = tổng số lần mắc của `T` trong
   từng cửa sổ.
6. **Sự kiện tương tác.** Phân tích sau ván gửi hai sự kiện, mỗi sự kiện kèm `gameId`:
   `lesson-link-opened` (`theme`, `lessonId`) và `replay-opened` (`ply`, `m`). Hệ thêm vào
   `engagement` của ván kèm thời điểm. Sự kiện có `gameId` không tồn tại bị bỏ và ghi log. Các
   sự kiện này **không** tham gia chỉ số kiểm chứng; chúng chỉ để xuất. Hệ không đếm lần xem
   của phiên `coached-move` (Đấu với AI đã ghi `flagged`; trả lời Xem hậu quả OQ 13).
7. **Chỉ số kiểm chứng** do công thức F1–F3 (Formulas) tính trên một thiết bị từ các cặp ở
   quy tắc 5. Kết luận F4 chỉ tính trên dữ liệu **đã gộp** nhiều thiết bị (cần `min_learners`
   học viên), nên nằm ngoài ứng dụng. Hệ chỉ tính **khi xuất** (và trong kiểm thử), không
   chạy nền, và **không hiện con số nào cho người học**.
8. **Lưu trữ.** Lưu qua Lưu dữ liệu trên máy (`local-storage.md`) trong một không gian tên riêng
   (`mistakelog`); ghi sau mỗi lần thay đổi; ghi lỗi thì giữ trong bộ nhớ, thêm vào danh sách
   chưa lưu, và mỗi lần ghi sau đó thử ghi lại **toàn bộ** danh sách (cross-review 2026-12-10, P4-10). Chỉ giữ `max_games` ván mới nhất; vượt thì bỏ ván cũ nhất và tăng bộ đếm
   `droppedGames` (xuất kèm). Định dạng và dung lượng thật do ADR của Lưu trên máy quyết.
9. **Xuất dữ liệu.** Một thao tác "Xuất dữ liệu" tạo **một tệp JSON** tải xuống, gồm: phiên
   bản lược đồ, thời điểm xuất, `deviceId` ngẫu nhiên (sinh một lần khi dùng lần đầu, không
   chứa tên hay email), `tabGuard` (`on` / `off`: thiết bị có ngăn hai tab ghi đè nhau hay
   không, `local-storage.md` quy tắc 8), các hằng số đang dùng (`window_games`, ngưỡng,
   `min_learner_moves`), `learnedTimestamps` (`firstPracticedAt` và `passedAt`) của bài ứng
   với mỗi chủ đề, danh sách ván (đủ mọi trường ở quy tắc 2, gồm `pgn` đã lưu trong mục; mục không
   có `pgn` thì xuất không có trường này), `droppedGames`, `corruptEntries` (số mục lưu hỏng bị bỏ khi
   nạp), `warnings` (danh sách mã cảnh báo, ví dụ `not-persisted` khi dữ liệu chưa chắc đã
   lưu bền; ADR-0012), và chỉ số đã tính của thiết bị này: các cặp (`B_p`, `A_p`, hoặc
   `not-learned` / `not-enough-data`), tổng `B`, `A` và `R` (F1–F3); **không có kết luận**,
   vì `min_learners` cần nhiều thiết bị. Chỉ số tính lại được từ phần dữ liệu còn lại. Gộp
   nhiều thiết bị là việc ngoài ứng dụng: cộng `B` và `A` theo F3 rồi áp dụng F4.
10. **Riêng tư.** Không thu thập tên, email hay định danh nào ngoài `deviceId`; dữ liệu chỉ
    rời thiết bị khi người dùng bấm xuất; MVP không gửi gì qua mạng. Máy dùng chung (CLB) chỉ
    có một hồ sơ cho mọi người dùng nó (Kiểm tra thành thạo OQ 3).
11. **Hệ này không làm:** không phát hiện lỗi, không gọi engine, không đổi tiến độ hay mở/khóa
    bài, không hiện số liệu hay "điểm" nào cho người học, không quét lại ván (quét lại ván cũ
    là việc của Phân tích sau ván, ở tầng sau).

### States and Transitions

Trạng thái của **một mục ván** (`scan.status`):

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `pending` | Có bản ghi, quét chưa xong | `complete` khi `scan-finished` với `scanComplete = true`; `cancelled` khi `scanComplete = false`; `interrupted` khi ứng dụng khởi động lại mà vẫn `pending` |
| `complete` | Đủ kết quả quét | `complete` (thay thế) khi `scan-finished` lặp lại; `cancelled` nếu lần quét lặp lại bị hủy |
| `cancelled` | Quét bị hủy giữa chừng, giữ kết quả đã có | `complete` nếu sau này có `scan-finished` đầy đủ |
| `interrupted` | Quét không bao giờ xong | `complete` nếu sau này có `scan-finished` đầy đủ |

### Interactions with Other Systems

| Hệ | Chiều | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Đấu với AI | vào | `game-ended` (bản ghi, `flagged`, `gameId`), `scan-finished` (kết quả quét, `scanComplete`, `gameId`) | Đấu với AI |
| Phát hiện chủ đề lỗi | vào (qua Đấu với AI) | Hình dạng kết quả một nước (`types`, `primary`, `themes`, `hidden`, `truncated`), `unassessedCount`. Không gọi trực tiếp | Phát hiện lỗi |
| Phân tích sau ván | vào | `lesson-link-opened`, `replay-opened` kèm `gameId` | Hệ này |
| Kiểm tra thành thạo | ra | `learnedTimestamps` (`firstPracticedAt`, `passedAt`) | Kiểm tra thành thạo |
| Giáo trình | ra | Tra bài dạy chủ đề `T` ở bậc nhỏ nhất | Giáo trình |
| Luật cờ | — | Không gọi trực tiếp: `pgn` do Đấu với AI tạo khi ván kết thúc và đến trong `game-ended` (ADR-0012, 2026-12-18) | — |
| Lưu dữ liệu trên máy (`local-storage.md`) | ra và vào | `loadAll('mistakelog')`, `put`, `remove`, danh sách khóa hỏng, `status()` | Lưu trên máy |
| Màn hình chính & điều hướng (`home-navigation.md`) | ra | Lối vào thao tác "Xuất dữ liệu" (màn `coach`) | Hệ này |

**Đã chốt ở GDD khác:** (a) `gameId` có trong `game-ended`, `scan-finished`
(`ai-opponent.md` quy tắc 11) và hai sự kiện của Phân tích sau ván (`post-game-analysis.md`
quy tắc 13); (b) giao diện đọc/ghi của Lưu trên máy (`local-storage.md`); (c) chỗ đặt thao tác
"Xuất dữ liệu" (màn `coach`, `home-navigation.md` quy tắc 8). **Còn giả định:** (d) `themes`
của một kết quả liệt kê **mọi** chủ đề khớp của nước đó (Phân tích sau ván OQ 3).

*`systems-designer`, `gameplay-programmer` và `engine-programmer` không được tham vấn — Lean
mode. Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Số lần mắc lỗi của một ván (`count`)

`count(g, T) = | { ply : tồn tại m sao cho (ply, m) ∈ K(g) và T ∈ themes(ply, m) } |`

`K(g)` là tập nước bị gọi là lỗi của ván `g` theo quy tắc 4: kết quả quét
(`verdict = mistake`, `hidden = false`) hợp với các mục `flagged`, kết quả quét thắng khi
trùng (`ply`, `m`). Mỗi **điểm quyết định** (`ply`) chỉ tính một lần cho mỗi chủ đề, dù người
học đã thử bao nhiêu nước ở đó.

**Variables:**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `g` | ván | ván đủ điều kiện (quy tắc 5) | data (mục ván) | Một ván |
| `T` | chủ đề | `defend-piece`, `capture`, `checkmate-basic` (MVP) | data (bảng của Phát hiện lỗi) | Chủ đề đang đếm |
| `ply` | int | 0 … số nửa nước của ván − 1, chỉ nửa nước của người học | calculated | Chỉ số nửa nước |
| `m` | UCI | nước đã đi | data | Nước bị gọi là lỗi |
| `themes(ply, m)` | danh sách chủ đề | ⊆ danh mục Giáo trình | data (kết quả / `flagged`) | Mọi chủ đề khớp của nước đó |

**Output Range:** 0 … `L_g`, với `L_g` là số nửa nước của người học trong ván. Bằng 0 khi
không có lỗi chủ đề `T`; không bao giờ vượt `L_g`, nên vòng thử lại không giới hạn không làm
phình số đếm.
**Example:** người học cầm Trắng; lỗi ở `ply` 6 với `f3g5` (`defend-piece`), thử lại và đi
`f3h4` cũng ở `ply` 6 (`defend-piece`), rồi lỗi ở `ply` 12 với `d1h5` (`defend-piece` và
`capture`). Khi đó `count(g, defend-piece) = |{6, 12}| = 2`, `count(g, capture) = |{12}| = 1`,
`count(g, checkmate-basic) = 0`.

### F2. Tổng của một cặp (`B_p`, `A_p`)

`B_p = Σ count(g, T)` trên `g ∈ W_trước(p)`; `A_p = Σ count(g, T)` trên `g ∈ W_sau(p)`

`W_trước(p)` là `window_games` ván đủ điều kiện gần nhất có `endedAt < t`; `W_sau(p)` là
`window_games` ván đủ điều kiện sớm nhất có `endedAt ≥ t` (quy tắc 5). Cặp chỉ có `B_p`, `A_p`
khi **cả hai** cửa sổ đủ ván.

**Variables:**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `p` | cặp (người học, chủ đề) | — | calculated | Đơn vị đo |
| `t` | thời điểm | `firstPracticedAt` | Kiểm tra thành thạo | Mốc học bài dạy chủ đề `T` |
| `window_games` | int | 3–10 | data file (hằng số) | Số ván mỗi cửa sổ |
| `min_learner_moves` | int | 1–20 | data file (hằng số) | Số nước tối thiểu của người học để ván đủ điều kiện |

**Output Range:** `B_p`, `A_p` ∈ 0 … `window_games` × `L` lớn nhất (khoảng 200 với 5 ván dài 40
nước của người học). Cặp thiếu ván không có giá trị (`not-enough-data`), không phải 0.
**Example:** năm ván trước có số lần 2, 3, 1, 0, 2 nên `B_p = 8`; năm ván sau có 1, 0, 1, 0, 0
nên `A_p = 2`.

### F3. Mức giảm gộp (`R`)

`B = Σ B_p`, `A = Σ A_p` trên mọi cặp đủ điều kiện (mọi chủ đề, mọi thiết bị đem gộp);
`R = (B − A) / B`, **chỉ xác định khi `B > 0`**.

**Variables:**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `B` | int | ≥ 0 | calculated | Tổng lần mắc trong các cửa sổ trước |
| `A` | int | ≥ 0 | calculated | Tổng lần mắc trong các cửa sổ sau |
| `R` | số hữu tỉ | (−∞, 1] hoặc `no-baseline` | calculated | Tỉ lệ giảm |

**Output Range:** `R = 1` khi `A = 0`; `R = 0` khi `A = B`; âm khi `A > B` (tăng lỗi, không
chặn dưới nhưng `A` luôn hữu hạn). **`B = 0` cho `no-baseline`**: không phải 0% cũng không
phải 100%. Mọi so sánh ngưỡng dùng số nguyên (`100 × (B − A)` so với `pct × B`), không dùng số
thực.
**Example:** `B = 40`, `A = 24` cho `R = 16/40 = 40%`. `B = 10`, `A = 7` cho đúng 30%. `B = 0`,
`A = 3` cho `no-baseline`.

### F4. Kết luận (`verdict`)

Dùng cho dữ liệu **đã gộp** nhiều thiết bị; mỗi thiết bị là một học viên (máy dùng chung chỉ
tính là một).

`verdict` = lần lượt, cái đầu tiên đúng:
1. `no-baseline` nếu `B = 0`;
2. `insufficient-learners` nếu `N < min_learners`;
3. `continue` nếu `100 × (B − A) ≥ continue_pct × B`;
4. `pivot` nếu `100 × (B − A) ≥ pivot_pct × B`;
5. `cut` ngược lại (kể cả `A > B`).

**Variables:**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `N` | int | ≥ 0 | calculated | Số thiết bị có ít nhất một cặp đủ điều kiện |
| `min_learners` | int | 1–50 | data file (hằng số) | Số học viên tối thiểu (concept: 5) |
| `continue_pct` | int (%) | 1–100 | data file (hằng số) | Ngưỡng tiếp tục (concept: 30) |
| `pivot_pct` | int (%) | 0 … `continue_pct` − 1 | data file (hằng số) | Ngưỡng đổi hướng (concept: 1) |

**Output Range:** một trong `no-baseline`, `insufficient-learners`, `continue`, `pivot`,
`cut`. Phải giữ `pivot_pct < continue_pct`, nếu không `pivot` không bao giờ xảy ra. Số tuần đo
(concept: 4) là giao thức nghiên cứu của CLB; ứng dụng không ép.
**Example:** 6 thiết bị, `B = 40`, `A = 24` cho `continue`. `B = 40`, `A = 30` (25%) cho
`pivot`. `B = 40`, `A = 40` cho `cut`. 4 thiết bị với `B = 40`, `A = 10` cho
`insufficient-learners`. `B = 10`, `A = 7` cho `continue` (đúng 30%).

### Hằng số

| Hằng số | Giá trị | Nguồn / lý do | Khoảng an toàn; quá cao / quá thấp |
|---|---|---|---|
| `window_games` | 5 ván | Concept (MVP Definition) | 3–10. Thấp: số đếm nhiễu. Cao: ít học viên đủ ván trong 4 tuần, nhiều cặp `not-enough-data` |
| `min_learner_moves` | 5 nước | *Ước lượng của tôi*: ván quá ngắn không cho bằng chứng; chưa đo | 1–20. Thấp: ván bỏ dở lọt vào cửa sổ. Cao: loại nhiều ván ngắn của trẻ nhỏ |
| `max_games` | 200 ván | *Ước lượng, chưa đo*: một ván lưu khoảng vài KB; hạn mức lưu trữ của trình duyệt **NOT SOURCEABLE** trong `docs/engine-reference/web/` | 50–1000, chốt lại sau ADR của Lưu trên máy. Thấp: mất ván nền trước khi đo. Cao: nguy cơ vượt hạn mức |
| `continue_pct` | 30 | Concept | 1–100 |
| `pivot_pct` | 1 | Concept | 0 … `continue_pct` − 1 |
| `min_learners` | 5 | Concept | 1–50 |

**Vòng phản hồi:** không có. Chỉ số không đổi cách chơi hay tiến độ (quy tắc 11) và không hiện
cho người học. **Giới hạn hợp lệ của phép đo** (không phải lỗi công thức): không có nhóm đối
chứng, nên mức giảm có thể đến từ việc chơi thêm ván chứ không riêng từ bài học (Open
Questions).

## Edge Cases

**Dữ liệu vào**

- **If `game-ended` hoặc `scan-finished` đến không có `gameId`, hoặc có `gameId` không khớp
  mục nào (với `scan-finished` và sự kiện tương tác)**: bỏ sự kiện và ghi log. Đây là lỗi hợp
  đồng với Đấu với AI; hệ không tự đoán ghép cặp.
- **If `game-ended` lặp lại cho cùng `gameId`**: phần bản ghi được thay; `scan` và
  `engagement` đã có được giữ nguyên, trạng thái không lùi về `pending`.
- **If kết quả quét có `ply` ngoài số nước của ván, hoặc không phải nước của người học** (dữ
  liệu lệch): bỏ riêng mục đó, ghi log, giữ các mục còn lại.
- **If người học chưa đi nước nào** (xin thua ngay khi bot cầm Trắng đã đi): mục vẫn được tạo
  với `results` rỗng; ván không đủ điều kiện (dưới `min_learner_moves`).
- **If ván `aborted` (engine hỏng) hoặc quét xong nhưng còn nước `unassessed`**: mục được giữ
  và xuất, nhưng **không đủ điều kiện** vào cửa sổ đo. Ván đủ điều kiện phải có
  `scan.status = complete` **và `unassessedCount = 0`**; nếu không, một ván hỏng sẽ bị đếm như
  ván sạch và làm giả mức giảm. *(Đã sửa quy tắc 5.)*
- **If một kết quả quét và một mục `flagged` cùng (`ply`, `m`) nhưng khác `verdict`** (quét
  nói `ok`, quét trong ván nói `mistake`): kết quả quét thắng (quy tắc 4); nước đó không được
  tính.

**Cửa sổ trước/sau**

- **If người học luyện xong bài trước khi chơi đủ `window_games` ván** (hoặc chưa chơi ván
  nào): cặp `not-enough-data` với số ván hiện có. Muốn có đường cơ sở, giao thức nghiên cứu
  của CLB cho học viên chơi trước khi học (ngoài ứng dụng; Open Questions).
- **If `endedAt` đúng bằng `t`**: ván thuộc cửa sổ **sau** (`endedAt ≥ t`).
- **If học xong rồi chơi thêm sau đó**: cửa sổ sau là `window_games` ván **sớm nhất** sau
  `t`, nên không trượt khi chơi thêm; cửa sổ trước là `window_games` ván gần nhất trước `t`,
  cũng không đổi. Cặp `not-enough-data` tự thành có số khi đủ ván, vì chỉ số tính lại ở mỗi
  lần xuất.
- **If đồng hồ máy lùi** (một ván có `seq` lớn hơn mà `endedAt` nhỏ hơn ván liền trước): mục
  có `endedAt` bị lùi được gắn cờ `clockAnomaly`; cặp nào có ván bị cờ trong cửa sổ được gắn
  `clockSuspect` trong tệp xuất; vẫn tính theo `endedAt`.
- **If Giáo trình không có bài dạy chủ đề `T`** (không xảy ra nếu build đã kiểm tra): cặp
  `no-lesson`, loại khỏi chỉ số, ghi log.
- **If bài dạy chủ đề `T` bị thay phiên bản hoặc thay bởi bài khác**: `firstPracticedAt` do
  Kiểm tra thành thạo giữ theo chuỗi thay thế (Kiểm tra thành thạo Core Rule 11); `t` không
  đổi.
- **If một nước khớp hai chủ đề**: tính cho từng chủ đề (quy tắc 4), nên tổng `B` và `A` gộp
  mọi chủ đề đếm nước đó hai lần: đúng ý, vì mỗi chủ đề là một phép đo riêng.

**Lưu trữ, giới hạn và xuất**

- **If vượt `max_games`**: bỏ ván cũ nhất, tăng `droppedGames`. Cặp có `t` sớm hơn ván cũ
  nhất còn lại (khi `droppedGames > 0`) được gắn `historyTruncated` vì cửa sổ có thể đã
  trượt.
- **If ghi lên Lưu trên máy thất bại**: giữ trong bộ nhớ, thử lại ở lần thay đổi sau (quy tắc
  8); đóng ứng dụng trước khi ghi được thì mất phần thay đổi chưa ghi.
- **If Lưu trên máy không dùng được từ đầu** (không có chỗ lưu): hệ chạy trong bộ nhớ cho
  phiên; "Xuất dữ liệu" vẫn dùng được trong phiên và hiện cảnh báo "dữ liệu chưa được lưu lâu
  dài". Người học vẫn chơi bình thường, không thấy gì.
- **If bản ghi đọc lên thiếu trường hoặc sai kiểu**: bỏ riêng mục đó, ghi log, tăng
  `corruptEntries` (xuất kèm); không ném lỗi.
- **If xuất khi chưa có ván nào**: tệp hợp lệ với danh sách ván rỗng và mọi cặp `not-learned`.
  **If xuất khi một ván còn `pending`**: ván vẫn được xuất với trạng thái `pending` và không
  vào cửa sổ.
- **If tải xuống bị chặn hoặc lỗi**: báo lỗi ở thao tác xuất khi trang phát hiện được lỗi;
  bị chặn hoặc bị hủy thì trang không biết (ADR-0012), nên dòng báo thành công nhắc kiểm tra
  thư mục Tải về và thử lại. Dữ liệu không đổi. Xuất
  **không xóa** gì; MVP không có thao tác xóa (Open Questions).
- **If hai tab cùng mở**: MVP không hỗ trợ; ghi sau cùng thắng, và một mục `pending` của tab
  kia có thể bị đánh `interrupted` sớm. *Đã chốt:* chỉ một tab ghi; tab mở sau bị chặn và không ghi (`local-storage.md` quy tắc 8).

**Chiến lược lệch hướng**

- **Vòng thử lại không giới hạn** (Đấu với AI chấp nhận): không thổi phồng số đếm, vì mỗi
  điểm quyết định chỉ tính một lần cho mỗi chủ đề (F1).
- **Ván rất ngắn** (người học chỉ đi 5 nước rồi xin thua): đủ `min_learner_moves` nhưng ít cơ
  hội mắc lỗi, kéo cả `B` lẫn `A` xuống. Ngưỡng `min_learner_moves` là núm chỉnh; chuẩn hóa
  theo số nước là câu hỏi mở (Open Questions).
- **Người học không thấy chỉ số nào** (quy tắc 7), nên không có gì để "chơi" cho số đẹp.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Đấu với AI | **Cứng** | `game-ended` (bản ghi, `flagged`, `gameId`), `scan-finished` (kết quả quét, `scanComplete`, `gameId`). Không có thì không có ván nào để ghi | MVP |
| Phát hiện chủ đề lỗi | **Cứng** (qua Đấu với AI) | Hình dạng kết quả một nước: `types`, `primary`, `themes`, `hidden`, `truncated`; `unassessedCount`. Không gọi trực tiếp | MVP |
| Kiểm tra thành thạo & mở khóa | **Cứng** | `learnedTimestamps` (`firstPracticedAt`, `passedAt`). Thiếu thì vẫn ghi ván nhưng không đo được | MVP |
| Giáo trình & dữ liệu bài học | **Cứng** | Tra bài dạy chủ đề `T` ở bậc nhỏ nhất. Thiếu thì vẫn ghi ván nhưng không đo được | MVP |
| Lưu dữ liệu trên máy (`local-storage.md`) | **Cứng** | Đọc/ghi không gian tên `mistakelog`. Thiếu thì chỉ giữ trong bộ nhớ của phiên (Edge Cases) | MVP |
| Phân tích sau ván | **Mềm** | `lesson-link-opened`, `replay-opened` kèm `gameId`. Thiếu thì bỏ phần `engagement` | MVP |
| Luật cờ | — | Không còn phụ thuộc trực tiếp: `pgn` có sẵn trong bản ghi ván từ Đấu với AI (ADR-0012, 2026-12-18) | MVP |
| Màn hình chính & điều hướng (`home-navigation.md`) | **Mềm** | Lối vào thao tác "Xuất dữ liệu" | MVP |
| i18n | **Mềm** | Khóa chữ của thao tác xuất, cảnh báo "chưa được lưu lâu dài", lỗi tải xuống; thiếu khóa thì ẩn chữ | MVP |

**Không phụ thuộc:** Tích hợp Stockfish (không gọi engine) và Xem hậu quả (không đếm lần xem
của `coached-move`; lần mở `post-game` đến qua Phân tích sau ván).

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| *(VS)* Ôn tập ngắt quãng | Cứng | Danh sách lỗi theo chủ đề và thời điểm để lên lịch ôn | Vertical Slice |
| *(VS)* Phân tích sau ván | Mềm | Ván cũ đã lưu (bản ghi) để xem lại / quét lại (Phân tích sau ván OQ 1) | Vertical Slice |
| *(FV)* Màn hình HLV | Cứng | Dữ liệu lỗi theo học viên và chỉ số | Full Vision |

Các giả định trước đây đã chốt: (a) `local-storage.md`; (b) màn `coach`, `home-navigation.md`
quy tắc 8; (c) `gameId` do Đấu với AI cấp (`ai-opponent.md` quy tắc 11). Quan hệ ngược đã ghi ở
`post-game-analysis.md` (quy tắc 13, Dependencies), `curriculum.md` (Downstream) và
`ai-opponent.md` (cross-review 2026-12-08, C-05, C-09). **Còn phải ghi:** Ôn tập ngắt quãng khi
có GDD.

## Visual/Audio Requirements

Hệ này không có hình ảnh hay âm thanh dành cho người học (quy tắc 7, 11). Thao tác "Xuất dữ
liệu" dùng kiểu nút chuẩn của ứng dụng; vị trí và kiểu do Màn hình chính & điều hướng quyết.

## Game Feel

Không áp dụng: hệ không có tương tác thời gian thực. Một yêu cầu duy nhất: **ghi ván không
được làm chậm màn kết quả** của Đấu với AI (việc ghi chạy không đồng bộ; người học không bao
giờ chờ nó).

## UI Requirements

Hệ này không có màn hình riêng. Nó chỉ cần: một thao tác "Xuất dữ liệu", một cảnh báo "dữ
liệu chưa được lưu lâu dài" và một thông báo lỗi tải xuống (AC 33), mỗi cái là một khóa i18n
do hệ này sở hữu; thiếu khóa thì ẩn chữ. Vị trí thao tác thuộc Màn hình chính & điều hướng
(`home-navigation.md`, màn `coach`). Yêu cầu tiếp cận chờ `design/accessibility-requirements.md`. Không cần UX
flag riêng: thao tác này nằm trong UX spec của Màn hình chính.

## Cross-References

| Tài liệu | Phần được dẫn | Dùng ở |
|---|---|---|
| `design/gdd/game-concept.md` | MVP Definition: Tiêu chí kiểm chứng và mục "ghi lỗi theo từng ván"; Pillar 1, 2; Anti-Pillars (không điểm số, không chuỗi ngày) | Overview; Formulas F3–F4; Core Rules 7, 10 |
| `design/gdd/systems-index.md` | Hàng #12 và mô tả hệ | Dependencies |
| `design/gdd/ai-opponent.md` | Core Rules 9–13 (`game-ended`, `scan-finished`, `flagged`, `retried`); Edge Cases (dedupe, vòng thử lại); Open Questions 2, 3 | Core Rules 1–4; F1; Edge Cases |
| `design/gdd/mistake-detection.md` | Core Rules 7–8 (bảng loại → chủ đề, hình dạng kết quả, `hidden`, `unclassified`), 12 (quét, `unassessedCount`); Open Questions 5, 7 | Core Rules 2, 4; Edge Cases |
| `design/gdd/mastery-check.md` | Core Rule 11 (`learnedTimestamps`); Edge Cases (đồng hồ sai, máy dùng chung); Open Questions 3 | Core Rule 5; Edge Cases |
| `design/gdd/curriculum.md` | Core Rule 5 (tra chủ đề → bài); kiểm tra lúc build rằng mỗi chủ đề có bài ở bậc 1 | Core Rule 5 |
| `design/gdd/post-game-analysis.md` | Core Rules 6–7; Open Questions 1, 8 | Core Rule 6; Open Questions |
| `design/gdd/consequence-replay.md` | Open Questions 13, 15 | Core Rule 6; Open Questions |
| `design/gdd/chess-rules.md` | Xuất PGN và FEN (Interactions, Core Rules) | Core Rule 9 |

## Acceptance Criteria

Nhãn: **[Unit]** dùng Đấu với AI, Kiểm tra thành thạo, Giáo trình, Lưu trên máy và Luật cờ
giả; **[Int]** dùng hệ thật; **[Perf]** đo hiệu năng; **[UI]** ảnh chụp màn hình giữ lại.

**Ghi ván và trạng thái quét (quy tắc 1–3)**

1. **[Unit]** **GIVEN** không có ván nào, **WHEN** `game-ended` đến (`gameId` G1, `coached`, người học cầm Trắng, 30 nửa nước), **THEN** có đúng một mục G1 với `scan.status = pending`, `seq` tăng dần và đủ các trường: `startFen`, `moves`, `learner`, `level`, `mode`, `result`, `flagged`, `engagement` (rỗng). **WHEN** `game-ended` lặp lại cho G1 sau khi quét xong, **THEN** vẫn một mục, `scan` và `engagement` giữ nguyên, trạng thái vẫn `complete`.
2. **[Unit]** **GIVEN** G1 `pending`, **WHEN** `scan-finished` với `scanComplete = true` và 15 kết quả, **THEN** `complete`, 15 kết quả và `unassessedCount` được lưu; **WHEN** thay bằng `scanComplete = false`, **THEN** `cancelled`, các kết quả đã có được giữ; **WHEN** `scan-finished` thứ hai cho G1, **THEN** thay hoàn toàn, không gộp.
3. **[Unit]** **GIVEN** mục `pending` đã lưu, **WHEN** hệ khởi động lại, **THEN** `interrupted`; **WHEN** sau đó `scan-finished` đầy đủ đến, **THEN** `complete`.
4. **[Unit]** **GIVEN** `game-ended` hoặc `scan-finished` thiếu `gameId`, hoặc `gameId` không khớp mục nào, **THEN** không mục nào đổi và có đúng 1 dòng log.
5. **[Unit]** **GIVEN** `scan-finished` có một kết quả với `ply` ngoài `moves` và một kết quả ở `ply` của bot, **THEN** hai kết quả đó bị bỏ kèm log, các kết quả còn lại được giữ.
6. **[Unit]** **GIVEN** kết quả quét có PV, `loss` và `S_before`, **THEN** mục lưu không có các trường đó (chỉ `ply`, `m`, `verdict`, `hidden`, `types`, `primary`, `themes`, `truncated`).

**Đếm lỗi (quy tắc 4, F1)**

7. **[Unit]** **GIVEN** người học cầm Trắng; `flagged` có (`ply` 6, `f3g5`, `retried = true`, `defend-piece`) và (`ply` 6, `f3h4`, `retried = false`, `defend-piece`); kết quả quét có (`ply` 6, `f3h4`, `defend-piece`) và (`ply` 12, `d1h5`, `themes = [defend-piece, capture]`), **THEN** `count(g, defend-piece) = 2`, `count(g, capture) = 1`, `count(g, checkmate-basic) = 0`.
8. **[Unit]** **GIVEN** 30 mục `flagged` với 30 nước khác nhau cùng ở `ply` 6, đều `defend-piece`, **THEN** `count(g, defend-piece) = 1`.
9. **[Unit]** **GIVEN** kết quả `unclassified` (`hidden`), kết quả `unassessed` và kết quả `ok`, **THEN** không cái nào được tính cho chủ đề nào.
10. **[Unit]** **GIVEN** (`ply` 4, `m`) có kết quả quét `ok` và mục `flagged` `mistake`, **THEN** không tính (kết quả quét thắng); **GIVEN** mục `flagged` với `retried = false` mà không có kết quả quét cùng (`ply`, `m`), **THEN** vẫn tính.

**Cửa sổ trước/sau (quy tắc 5, F2)**

11. **[Unit]** **GIVEN** `window_games = 5`, 7 ván đủ điều kiện trước `t` và 7 sau `t`, **THEN** cửa sổ trước là 5 ván gần `t` nhất (ván thứ 3–7 tính từ cũ), cửa sổ sau là 5 ván sớm nhất sau `t`; `B_p` và `A_p` là tổng `count` của từng cửa sổ.
12. **[Unit]** **GIVEN** một ván có `endedAt = t`, **THEN** nó thuộc cửa sổ sau.
13. **[Unit]** **GIVEN** 4 ván trước và 5 ván sau, **THEN** cặp `not-enough-data` (có số ván 4 và 5) và không có `B_p`, `A_p`; **GIVEN** chưa có `firstPracticedAt`, **THEN** cặp `not-learned`.
14. **[Unit]** **GIVEN** các ván: `scan.status` `pending`, `cancelled`, `interrupted`; `unassessedCount = 1`; người học đi 4 nước (`min_learner_moves = 5`); và một ván người học đi đúng 5 nước, quét đủ, `unassessedCount = 0`, **THEN** chỉ ván cuối vào cửa sổ.
15. **[Unit]** **GIVEN** cửa sổ sau đã đủ 5 ván, **WHEN** người học chơi thêm 3 ván, **THEN** `A_p` không đổi.
16. **[Unit]** **GIVEN** ván có `seq` lớn hơn nhưng `endedAt` nhỏ hơn ván liền trước, **THEN** mục đó có `clockAnomaly`, và cặp có ván đó trong cửa sổ có `clockSuspect`; vẫn tính.
17. **[Unit]** **GIVEN** `droppedGames > 0` và `t` sớm hơn ván cũ nhất còn lại, **THEN** cặp có `historyTruncated`; **GIVEN** Giáo trình không có bài cho chủ đề, **THEN** cặp `no-lesson`, loại khỏi `B`, `A` và có log.

**Mức giảm và kết luận (quy tắc 7, F3, F4)**

18. **[Unit]** **GIVEN** (`B`, `A`) = (40, 24), (10, 7), (0, 3), (10, 0), (10, 14), **THEN** `R` lần lượt 40%, đúng 30%, `no-baseline`, 100%, −40%.
19. **[Unit]** **GIVEN** hai cặp: (`B_p` 0, `A_p` 3) và (`B_p` 8, `A_p` 2), **THEN** gộp `B = 8`, `A = 5` (cặp có `B_p = 0` vẫn được gộp).
20. **[Unit]** **GIVEN** `min_learners = 5`, `continue_pct = 30`, `pivot_pct = 1`, **THEN** F4 trả: (6 thiết bị, 40, 24) `continue`; (6, 40, 30) `pivot`; (6, 40, 40) `cut`; (4, 40, 10) `insufficient-learners`; (6, 10, 7) `continue` (đúng 30%); (6, 100, 99) `pivot` (đúng 1%); (6, 200, 199) `cut` (0,5%); (5, 40, 24) `continue` (đủ đúng 5 thiết bị); (2, 0, 3) `no-baseline` (thắng `insufficient-learners`).
21. **[Unit]** **GIVEN** cấu hình `pivot_pct = continue_pct`, **THEN** nạp cấu hình bị từ chối (`pivot` sẽ không bao giờ xảy ra).
22. **[Unit]** **GIVEN** một nước khớp hai chủ đề, **THEN** cả hai cặp chủ đề đều đếm nó, và `B`, `A` gộp đếm nó hai lần.

**Sự kiện tương tác (quy tắc 6)**

23. **[Unit]** **GIVEN** G1, **WHEN** `lesson-link-opened` và `replay-opened` đến, **THEN** hai mục (kèm `at`) được thêm vào `engagement` của G1 và `B`, `A`, `R` không đổi; **GIVEN** `gameId` không tồn tại, **THEN** bỏ kèm log; **GIVEN** một phiên `coached-move` kết thúc, **THEN** `engagement` không có mục mới.

**Lưu trữ, giới hạn và xuất (quy tắc 8–10, Edge Cases)**

24. **[Unit]** **GIVEN** `max_games = 3` và 5 ván lần lượt kết thúc, **THEN** giữ 3 ván mới nhất, `droppedGames = 2`, và tệp xuất có `droppedGames = 2`.
25. **[Unit]** **GIVEN** một lần ghi thất bại rồi lần thay đổi kế tiếp ghi được, **THEN** cả hai thay đổi đã lưu; **GIVEN** Lưu trên máy không dùng được, **THEN** hệ chạy trong bộ nhớ, không ném lỗi, hệ này không hiện thông báo nào cho người học (dòng báo nhẹ ở Màn hình chính là của Lưu trên máy, quy tắc 10), và tệp xuất có cảnh báo "chưa lưu lâu dài".
26. **[Unit]** **GIVEN** một mục lưu thiếu trường, **THEN** mục đó bị bỏ kèm log, `corruptEntries = 1`, các mục khác nạp bình thường, không ném lỗi.
27. **[Unit]** **GIVEN** 3 ván, **WHEN** xuất, **THEN** ra đúng **một** tệp JSON có: phiên bản lược đồ, `exportedAt`, `deviceId` (cùng giá trị ở mọi lần xuất), `tabGuard` (`'on'` hoặc `'off'`), `warnings` (mảng; rỗng khi mọi ván đã lưu bền), các hằng số, `firstPracticedAt` và `passedAt` của bài ứng với cả ba chủ đề, danh sách ván (mọi trường quy tắc 2 và `pgn`), `droppedGames`, `corruptEntries`, các cặp, `B`, `A`, `R`; **không** có trường kết luận; và không có trường tên hay email nào. **GIVEN** một mục không có `pgn` (Đấu với AI không tạo được), **THEN** ván đó không có trường `pgn`, phần còn lại vẫn xuất.
28. **[Unit]** **GIVEN** không có ván nào, **THEN** tệp hợp lệ với danh sách ván rỗng và ba cặp `not-learned`; **GIVEN** một ván `pending`, **THEN** nó có trong tệp với `pending` và không vào cửa sổ; **GIVEN** hai lần xuất liên tiếp, **THEN** hai tệp chỉ khác `exportedAt` và không có dữ liệu nào bị xóa.
29. **[Unit]** **GIVEN** dữ liệu của hai thiết bị đã xuất, **WHEN** cộng `B` và `A` theo F3 rồi áp F4 bằng hàm thuần, **THEN** kết quả khớp bảng ở AC 20.

**Riêng tư và không hiện số (quy tắc 7, 10, 11)**

30. **[Unit]** **GIVEN** mọi thao tác của hệ, **THEN** màn hình dành cho người học không nhận chuỗi hay con số nào của chỉ số (chỉ thao tác xuất có khóa chữ riêng), mạng giả nhận 0 yêu cầu, Stockfish giả nhận 0 yêu cầu và Kiểm tra thành thạo giả nhận 0 lần ghi.

**Tích hợp và chất lượng**

31. **[Int]** **GIVEN** Đấu với AI, Phát hiện lỗi, Kiểm tra thành thạo và Giáo trình thật (Lưu trên máy giả), **WHEN** một người học kịch bản chơi 5 ván có thầy kèm, mỗi ván treo Mã đúng một lần (vị trí từ bộ test của Phát hiện lỗi), rồi hoàn thành luyện tập bài `defend-piece` bậc 1, rồi chơi 5 ván không mắc lỗi đó, **THEN** tệp xuất có cặp `defend-piece` với `B_p = 5`, `A_p = 0`; hai cặp kia `not-learned`; `B = 5`, `A = 0`, `R = 100%`.
32. **[Perf]** **GIVEN** 200 ván, mỗi ván 40 nửa nước của người học, trên PC, **WHEN** xuất, **THEN** tính chỉ số và tạo tệp hoàn tất ≤ 1000 ms. *(Spike 2026-12-18, `prototypes/export-spike/`: phát lại và tạo PGN lúc xuất tốn khoảng 1,45 s trên Chrome PC, nên `pgn` được tạo khi ván kết thúc và lưu trong mục; xuất chỉ còn `JSON.stringify`.)*
33. **[UI]** **GIVEN** thao tác "Xuất dữ liệu", **THEN** có ảnh chụp màn hình giữ lại trong `production/qa/evidence/` của: lối vào thao tác, cảnh báo "chưa được lưu lâu dài", và thông báo tải xuống lỗi.

**Không phải tiêu chí build:** ngưỡng "giảm ≥ 30% trên ≥ 5 học viên trong 4 tuần" là kết quả
của đợt thử nghiệm với CLB (F4 áp lên dữ liệu đã gộp), không phải tiêu chí kiểm thử của hệ
này.

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | **Không có nhóm đối chứng**: mức giảm lỗi có thể đến từ việc chơi thêm ván, không riêng từ bài học. Có cần nhóm đối chứng (ví dụ nhóm học bài sau) hay chấp nhận giới hạn này khi đọc kết quả | Đội sản phẩm + CLB (giao thức thử nghiệm) | Trước đợt thử nghiệm |
| 2 | **Giao thức nghiên cứu** (ngoài ứng dụng): học viên chơi ≥ 5 ván trước khi học để có đường cơ sở; ≥ 5 học viên trong 4 tuần; ai chạy và ai gộp dữ liệu | Producer + CLB | Trước đợt thử nghiệm |
| 3 | Máy dùng chung trộn dữ liệu nhiều học viên vào một hồ sơ (Kiểm tra thành thạo OQ 3); có cần hồ sơ học viên | GDD Lưu trên máy / Tài khoản | **Chuyển sang** `local-storage.md` OQ 1 |
| 4 | Chuẩn hóa theo số nước (lỗi trên 100 nước) thay cho số đếm thô, vì ván rất ngắn kéo cả `B` lẫn `A` xuống | Đội sản phẩm, sau khi có dữ liệu đầu | Sau đợt thử nghiệm đầu |
| 5 | Thêm `fen` (`P_before`) vào mục `flagged` của Đấu với AI: phân biệt hai vị trí cùng `ply`, và cho nhóm "tự sửa" (Phân tích sau ván OQ 4) | GDD Đấu với AI | Khi rà lại |
| 6 | Lưu trên máy: định dạng, hạn mức dung lượng trình duyệt (**NOT SOURCEABLE** trong `docs/engine-reference/web/`), tính đồng thời nhiều tab, thao tác xóa/đặt lại dữ liệu, thời gian lưu | GDD / ADR Lưu trên máy | *Một phần đã trả lời* ở `local-storage.md`: định dạng (quy tắc 2, 12), nhiều tab (quy tắc 8), không có nút xóa (quy tắc 11). Còn mở: hạn mức và thời gian lưu → `local-storage.md` OQ 4 |
| 7 | Dữ liệu ván của trẻ em ở CLB: có cần thông báo hoặc đồng ý trước khi xuất dữ liệu; ngoài phạm vi GDD này, không khẳng định yêu cầu pháp lý nào | Đội sản phẩm với CLB và người có thẩm quyền | Trước đợt thử nghiệm |
| 8 | Công cụ gộp nhiều thiết bị (áp F3–F4 ngoài ứng dụng): ai viết, đặt ở đâu | Producer | Trước đợt thử nghiệm |
| 9 | Bài dạy chủ đề `T` lấy ở bậc nhỏ nhất (MVP: bậc 1); khi giáo trình thêm bậc, cần ánh xạ rõ chủ đề → bài dùng làm mốc | GDD Giáo trình | Khi thêm bậc 2 |
| 10 | Dùng dữ liệu `unclassified` đã lưu để tìm loại lỗi mới (Phát hiện lỗi OQ 5): hệ không lưu `loss` hay FEN nên cần quét lại từ bản ghi | GDD Phát hiện lỗi | Vertical Slice |
| 11 | ~~**Đồng bộ GDD khác**: Đấu với AI thêm `gameId` vào `game-ended` và `scan-finished`; Phân tích sau ván phát `lesson-link-opened`, `replay-opened` kèm `gameId` và bỏ câu "không phụ thuộc Nhật ký lỗi"; Giáo trình liệt kê hệ này là hệ phụ thuộc; hàng #12 của systems-index thêm Giáo trình, Phân tích sau ván, Màn hình chính, i18n~~ | Lần rà lại các GDD đó | **Đã trả lời 2026-12-08:** `ai-opponent.md` quy tắc 11 (`gameId`); `post-game-analysis.md` quy tắc 13, Dependencies (hai sự kiện, hệ phụ thuộc mềm); `curriculum.md` Downstream; hàng #12 của systems-index đã có đủ (cross-review 2026-12-08, C-05, C-09) |

**Câu hỏi của hệ khác đã chốt ở GDD này (cần ghi lại ở đó):** Đấu với AI OQ 2 (bỏ trùng theo
(`ply`, `m`), kết quả quét thắng; mỗi điểm quyết định chỉ đếm một lần cho mỗi chủ đề) và OQ 3
(lưu bản ghi và kết quả tối giản, giữ `max_games` ván mới nhất; không khôi phục ván đang
chơi); Phát hiện lỗi OQ 7 (kết quả được lưu qua phiên ở dạng tối giản, không có PV); Xem hậu
quả OQ 13 (không đếm lần xem của `coached-move`; lần mở `post-game` đến qua Phân tích sau ván)
và OQ 15 (không lưu PV; xem lại ván cũ cần quét lại từ bản ghi); Phân tích sau ván OQ 1 (bản
ghi đủ để quét lại ở Vertical Slice) và OQ 8 (đo lượt bấm vào bài học bằng
`lesson-link-opened`).
