# Đấu với AI

> **Status**: Approved (review 2026-12-09, lần 3)
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-09
> **Implements Pillar**: Pillar 5 — Đấu thật là đấu thật; Pillar 1 — Hậu quả dạy tốt hơn lời nói (ván có thầy kèm); Pillar 2 — Mọi lỗi có đường về bài học

## Summary

Đấu với AI là nơi người học chơi một ván trọn vẹn với bot Stockfish, tự chọn màu và mức, theo hai
chế độ: **có thầy kèm** (mỗi nước của người học được kiểm tra; lỗi chắc chắn mở "xem hậu quả" và cho
thử lại) hoặc **đấu thật** (không trợ giúp, Pillar 5). Hết ván, hệ này giao bản ghi cho Phân tích sau
ván và Nhật ký lỗi rồi quét lại cả ván để mọi lỗi có đường về bài học (Pillar 2). Nó là nơi kiến thức
học được gặp thực tế.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Luật cờ, Tích hợp Stockfish, Bàn cờ tương tác, Phát hiện chủ đề lỗi, Xem hậu quả & tua lại, i18n (mềm)`

## Overview

**Đấu với AI** là chế độ để người học chơi một ván cờ trọn vẹn với bot chạy bằng
Stockfish đã giảm sức, ở một trong hai chế độ. Trong ván **có thầy kèm**, sau mỗi
nước của người học hệ hỏi Phát hiện chủ đề lỗi; khi nước đó là một lỗi chắc chắn, Xem
hậu quả diễn ra nước trừng phạt trên bàn, gọi tên lỗi và chỉ đường về bài học (Pillar 1,
2). Trong ván **đấu thật**, người học không có trợ giúp nào: không gợi ý, không lùi
nước, không phát hiện lỗi và không thấy điểm đánh giá trong ván; mọi phân tích chỉ
chạy sau khi ván kết thúc (Pillar 5). Về mặt dữ liệu, hệ này là **bộ điều khiển phiên
ván**: nó tạo ván trên Luật cờ, quyết lượt đi của người học và của bot (qua Bàn cờ),
xin nước của bot từ Stockfish theo tên mức sức mạnh, nhận sự kiện kết thúc ván từ phía
người chơi (như xin thua), rồi giao kết quả ván cho Phân tích sau ván. Ở chế độ có
thầy kèm nó còn gọi Phát hiện lỗi sau từng nước và mở Xem hậu quả khi có lỗi. Nó
**không** tự biết luật cờ, không tự phát hiện lỗi và không tự diễn hậu quả: mỗi việc
đó thuộc một hệ khác. Với người học, chế độ có thầy kèm cho cảm giác có một người
thầy ngồi cạnh, chỉ lên tiếng khi chắc chắn; đấu thật là một ván thật, công bằng,
không ai nhắc, và người học tự chuyển sang nó khi đủ tự tin. Không có hệ này, bài học
không có nơi để đem ra áp dụng và vòng "đấu → lỗi → bài học" của Pillar 2 không khép
lại.

## Detailed Design

### Core Rules

1. **Một ván tại một thời điểm; ba lựa chọn khóa lúc bắt đầu.** Người học chọn **chế độ**
   (`coached` có thầy kèm, hoặc `real-play` đấu thật), **màu** (Trắng hoặc Đen) và **mức
   của bot**, rồi không đổi được trong ván. Màn thiết lập có thể nhận **chế độ chọn sẵn** từ
   Màn hình chính (`home-navigation.md` quy tắc 5); người học vẫn đổi được chế độ, màu và mức
   trước khi bấm Bắt đầu.
   - Mức là một tên trong bảng mức của Tích hợp Stockfish (MVP: `beginner-1`…
     `beginner-4`), chọn tự do. Hệ không giới hạn theo tiến độ giáo trình, không đọc
     Kiểm tra thành thạo, và không giữ bản sao danh sách tên.
   - Vị trí đầu là vị trí chuẩn, chế độ hòa `auto` (Luật cờ Core Rule 6).
   - MVP **không có đồng hồ**, nên `timeout` không bao giờ xảy ra.
2. **Cổng engine.** Khi Stockfish ở `failed`, nút Bắt đầu bị khóa (lời giải thích do
   giao diện và i18n). Ở `loading` vẫn bắt đầu được, yêu cầu xếp hàng.
3. **Tạo ván và lượt.** Luật cờ tạo ván; Bàn cờ mở chế độ `play` với `orientation` = màu
   người học và `showLegalMoves` bật ở cả hai chế độ (luật cờ, không phải lời khuyên).
   `movableSide` = màu người học khi đến lượt người học, và `none` khi đến lượt bot. Nước
   của người học do Bàn áp rồi phát `move-played`; hệ này lắng nghe, không tự áp. Trắng
   đi trước, nên người học cầm Đen thì bot đi trước.
4. **Bot đi.**
   - Hệ gửi `play` với tên mức, cặp (FEN gốc, `moves`) lấy từ Luật cờ (Core Rule 9),
     owner `ai-opponent`, nguồn ngẫu nhiên truyền vào. Kết quả đi qua
     `applyExternalMove(uci)`.
   - **Nhịp giả vờ nghĩ:** nước của bot chỉ được áp khi đã qua `bot_min_think_ms` (F1) kể
     từ **lúc người học đi** (thời gian kiểm tra lỗi tính vào). Đầu ván khi bot cầm Trắng:
     tính từ lúc ván bắt đầu. Sau khi xem hậu quả kết thúc bằng `dismissed`: tính lại từ
     lúc đó.
5. **Có thầy kèm: kiểm tra từng nước, bot chờ.**
   - Mỗi lượt của người học (kể cả lượt đầu và sau `takeBack`) hệ gọi
     `beginTurn(P_before, moves)`.
   - Người học đi thì hệ gọi `submitMove(m)` và **chưa** gửi `play` cho bot.
   - Kết quả "phải diễn lại" khi `verdict = mistake`, `hidden = false` và `primary` khác
     `unclassified`. Mọi kết quả khác (`ok`, `unassessed`, lỗi ẩn) thì bot được thả ngay
     và không ai thấy gì.
   - Nước của người học làm ván kết thúc (chiếu hết, hòa): **không** mở xem hậu quả trong
     ván; lỗi (nếu có) hiện ở phân tích sau ván vì nước đó nằm trong chuỗi cuối.
6. **Xem hậu quả khi có lỗi.**
   - Hệ mở phiên `coached-move`: `fen` = `P_before`, `m`, `allowRetry = true`,
     `gameMode = coached` (hệ này tự điền từ chế độ của ván, không lấy từ nơi khác),
     `result` = kết quả Phát hiện lỗi.
   - Trong lúc phiên mở: `movableSide = none`, không có yêu cầu `play` nào đang chạy,
     không có nút Xin thua.
   - Phiên kết thúc bằng `retry-requested` (quy tắc 7), `dismissed` (hệ ghi một mục
     `flagged` với `retried = false`, mở lại bàn như dưới đây, rồi thả bot), hoặc `cancelled`
     (chỉ khi rời ván, quy tắc 10; màn ván đóng nên không mở lại bàn).
   - **Mở lại bàn sau phiên:** Xem hậu quả đóng phiên `view` của Bàn khi phiên kết thúc
     (`consequence-replay.md` quy tắc 8). Sau `retry-requested` và `dismissed`, hệ này mở một
     **phiên bàn `play` mới** (`orientation`, `movableSide`, `showLegalMoves` như quy tắc 3)
     rồi gọi `setGame(game, instant)`, trước khi gọi `beginTurn` hoặc `applyExternalMove`.
     Nhánh Xem hậu quả từ chối yêu cầu không cần bước này vì chưa có phiên nào mở
     (cross-review 2026-12-08, C-03).
   - **Xem hậu quả từ chối yêu cầu** (`invalid-request`, `not-a-mistake`,
     `not-allowed-in-real-play`; không có phiên, không có sự kiện kết thúc,
     `consequence-replay.md` Core Rules 2, 8): hệ xử lý **như `dismissed`**: ghi log, ghi mục
     `flagged` với `retried = false`, đặt lại `t_ref` và thả bot (cross-review 2026-12-08,
     C-02).
   - **Giới hạn số lần dừng** (cross-review 2026-12-10, P3-01). Mỗi ván `coached` mở tối đa
     `coach_max_stops_per_game` phiên Xem hậu quả; mỗi phiên đã mở tính một lần, kể cả khi thử
     lại rồi lại sai. Đủ số đó thì hệ thôi gọi `beginTurn` / `submitMove` cho phần còn lại của
     ván (bot đi như `real-play`; `mode` và nhãn chế độ giữ nguyên) và hiện một lần dòng trung
     tính `game.coach.limit` ("Các lỗi còn lại sẽ được xem lại sau ván."). Các lỗi còn lại đến
     Phân tích sau ván qua lần quét.
7. **Thử lại.** Khi nhận `retry-requested`:
   - (a) Ghi mục `flagged` với `retried = true` **trước**, vì Phát hiện lỗi bỏ kết quả của
     nước bị lùi.
   - (b) Gọi `takeBack(toPly)` với `toPly` = số nửa nước đứng trước `m`.
   - (c) Luật cờ lùi nước `m` trên ván; hệ mở một phiên bàn `play` mới (quy tắc 6, "Mở lại
     bàn sau phiên") rồi Bàn nhận `setGame(game, instant)` (cross-review 2026-12-08, C-03).
   - (d) Gọi lại `beginTurn` cho vị trí đó; trạng thái về `learner-turn`.
   - Nước thay thế được kiểm tra như nước bình thường; nếu lại là lỗi thì thêm một mục
     `flagged` mới. Số lần thử lại không giới hạn.
   - Mục `flagged` = `{ ply, m, result (kết quả đầy đủ của Phát hiện lỗi), retried }`.
   - **Ngoài "Thử lại", không có lùi nước ở bất kỳ chế độ nào.**
8. **Đấu thật: không trợ giúp.** Trong ván `real-play` hệ **không** gọi `beginTurn`,
   `submitMove`, `endGame` hay `takeBack`; không mở phiên Xem hậu quả; không gửi `analyse`
   hoặc `evaluate`; không gửi chú thích hay điểm lên Bàn; không có "Thử lại" hay lùi nước.
   Lưu lượng tới engine chỉ gồm yêu cầu `play` của owner `ai-opponent`. Xin thua vẫn có.
9. **Xin thua.** Có ở `learner-turn`, `checking` và `bot-thinking` (cả hai chế độ), không
   có khi `replaying`. Luật cờ ghi `resign` (người học thua); hệ hủy `play` đang chờ và
   (coached) gọi `endGame('resign')`.
10. **Rời ván.** Rời trong ứng dụng (quay lại, đổi màn hình) khi ván còn chạy (`learner-turn`,
    `checking`, `replaying`, `bot-thinking`) **cần xác nhận**; rời khi `scanning` **không** hỏi
    và **không hủy quét**: quét chạy tiếp ở nền cho tới khi xong; chỉ nút Hủy quét, đóng hoặc
    tải lại tab dừng nó (quy tắc 11; cross-review 2026-12-10, P4-04). Khi đã xác nhận: hủy `play`, hủy phiên Xem hậu quả nếu đang mở,
    (coached) `endGame('abandoned')`; ván kết thúc với lý do `abandoned`, bản ghi được
    giữ và quét. Đóng tab hoặc tải lại: ván mất, không có bản ghi, không khôi phục ở MVP.
11. **Kết thúc ván.** Nguồn: kết quả của Luật cờ sau một nước, xin thua, rời ván, hoặc
    engine hỏng (quy tắc 12). Khi ván kết thúc, hệ làm theo thứ tự:
    - Hủy mọi yêu cầu `play` và kiểm tra đang chờ. **Ngoại lệ:** ván kết thúc bởi nước của
      người học (chiếu hết, hòa) ở coached: hệ **chờ** kết quả `submitMove` của nước đó (không
      hủy, không gọi `endGame`), rồi mới lập bản ghi, phát `game-ended` và gọi `scanGame`, để
      lần quét dùng lại kết quả đó (`mistake-detection.md` States, AC 37; cross-review
      2026-12-08, C-04).
    - Lập **bản ghi ván**: `gameId` (chuỗi không trong suốt, cấp lúc ván được tạo, **duy nhất
      qua các lần mở ứng dụng** vì Nhật ký lỗi lưu lâu dài và bỏ trùng theo nó; cách sinh là việc
      của kiến trúc), `startFen`, `moves` (chuỗi cuối, không gồm nước đã lùi),
      `learner`, `level`, `mode`, `result` (thắng/thua/hòa kèm lý do, gồm `resign`, hoặc `abandoned` /
      `aborted`), `flagged` (rỗng ở `real-play`), `pgn`.
    - **`pgn`** do Luật cờ tạo từ chính ván đang có (`rules.pgn`), ngay trước khi phát
      `game-ended`: header Event `ichess`, Date (UTC, `YYYY.MM.DD`), White và Black là `learner`
      hoặc `engine-<level>` theo màu của người học; không có tên, email hay định danh nào. Kết quả
      lấy từ ván; ván `abandoned` / `aborted` chưa kết thúc theo luật nên Result là `*`. Luật cờ
      trả lỗi thì bản ghi không có trường `pgn` và ghi một dòng log. Lý do tạo ở đây chứ không
      phải lúc xuất: phát lại 200 ván khi xuất tốn khoảng 1,45 s trên PC (vượt Nhật ký lỗi AC 32;
      spike `prototypes/export-spike/`, ADR-0012, 2026-12-18).
    - **Ngay khi bản ghi được lập** (trước khi quét), phát `game-ended` kèm bản ghi (có `gameId`) cho
      Phân tích sau ván, Nhật ký lỗi và Màn hình chính (`home-navigation.md` quy tắc 3, Edge
      Cases), để bản ghi lưu được kể cả khi lần quét không bao giờ xong (đóng tab giữa chừng)
      (cross-review 2026-12-08, C-06).
    - Gọi `scanGame({ startFen, moves, learner, result })` ở **cả hai chế độ**, kể cả
      `abandoned` và `aborted`; trạng thái `scanning` hiện tiến độ i/n.
    - Khi quét xong hoặc bị hủy, phát `scan-finished` kèm `gameId`, kết quả quét và cờ
      `scanComplete` cho ba hệ trên. Một ván phát `scan-finished` **đúng một lần**; ván mới
      mang `gameId` mới.
    - Hủy quét gọi `cancelScan()` của Phát hiện lỗi; hệ đó trả các kết quả đã có, hệ này
      đặt `scanComplete = false`.
    - **Ván mới chỉ bắt đầu được khi không còn lần quét đang chạy** (xong hoặc đã hủy). Vào màn
      thiết lập ván khi lần quét của ván trước còn chạy ở nền: nút Bắt đầu khóa, hiện tiến độ
      i/n và nút Hủy quét; mở khi quét xong (hai lần quét cùng owner sẽ hủy lẫn nhau, và Phân
      tích sau ván chỉ giữ một ván; cross-review 2026-12-10, P4-04).
12. **Engine hỏng giữa ván.** `play` trả `engine-unavailable` hoặc `unknown-level`: ván kết
    thúc với lý do `aborted`, báo cho người học bằng i18n (không hiện mã lỗi), bản ghi giữ
    và quét như quy tắc 11 (Phát hiện lỗi tự xử lý engine hỏng: chỉ nhận
    `missed-mate-in-1`, còn lại `unassessed`). `play` trả `no-move`: Luật cờ lẽ ra đã kết
    thúc ván; nếu vẫn xảy ra, dùng kết quả của Luật cờ. Ở coached hệ gọi `endGame('aborted')`
    để Phát hiện lỗi hủy yêu cầu đang chờ.
13. **Hệ này không lưu gì.** Bản ghi ván và kết quả quét được giao qua `game-ended` và
    `scan-finished`; lưu bao lâu, ở đâu là việc của Phân tích sau ván, Nhật ký lỗi và Lưu
    trên máy.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `setup` | Người học chọn chế độ, màu, mức | `learner-turn` khi bấm Bắt đầu (cầm Trắng); `bot-thinking` (cầm Đen) |
| `learner-turn` | `movableSide` = màu người học; coached đã gọi `beginTurn` | `checking` (coached) hoặc `bot-thinking` (real-play) khi người học đi; `finished` khi nước kết thúc ván, xin thua hoặc rời ván |
| `checking` | Coached: chờ `submitMove`, bot bị giữ | `replaying` nếu lỗi phải diễn lại; `bot-thinking` nếu không; `finished` khi nước đó kết thúc ván, xin thua hoặc rời ván |
| `replaying` | Xem hậu quả đang mở, bot bị giữ | `learner-turn` (sau `retry-requested`); `bot-thinking` (sau `dismissed`, hoặc khi Xem hậu quả từ chối yêu cầu); `finished` khi rời ván |
| `bot-thinking` | `play` đang chạy hoặc đang chờ `bot_min_think_ms` | `learner-turn` khi nước của bot đã áp; `finished` khi nước của bot kết thúc ván, xin thua, rời ván, hoặc engine hỏng |
| `finished` | Ván đã có kết quả; bản ghi đã lập | `scanning` |
| `scanning` | `scanGame` đang chạy, hiện tiến độ i/n; Xem phân tích và Ván mới bị khóa. Rời màn: quét chạy tiếp ở nền (quy tắc 10) | `setup` khi quét xong hoặc bị hủy và người học bấm Ván mới |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Luật cờ | ra và vào | Ra: tạo ván (chế độ hòa `auto`), lùi nước (chỉ sau "Thử lại"), sự kiện `resign`. Vào: kết quả ván, cặp (FEN gốc, `moves`) | Luật cờ |
| Tích hợp Stockfish | ra và vào | Ra: `play` (tên mức, `moves`, owner `ai-opponent`), danh sách tên mức, trạng thái engine. Vào: nước của bot, `engine-unavailable`, `unknown-level`, `no-move` | Stockfish |
| Bàn cờ tương tác | ra và vào | Ra: mở `play`, `orientation`, `showLegalMoves`, `movableSide`, `applyExternalMove`, `setGame`. Vào: `move-played`, kết thúc ván | Bàn cờ |
| Phát hiện chủ đề lỗi | ra và vào | Ra: `beginTurn`, `submitMove`, `endGame(reason)` với `resign` / `abandoned` / `bot-move` / `aborted`, `takeBack(toPly)`, `scanGame`. Vào: kết quả từng nước, tiến độ quét, kết quả quét | Phát hiện lỗi |
| Xem hậu quả & tua lại | ra và vào | Ra: phiên `coached-move`. Vào: `retry-requested`, `dismissed`, `cancelled` | Xem hậu quả |
| Phân tích sau ván (`post-game-analysis.md`) | ra | `game-ended` kèm bản ghi ván (có `gameId`); `scan-finished` kèm `gameId`, kết quả quét và `scanComplete` | Hệ này |
| Nhật ký lỗi (`mistake-log.md`) | ra | Như trên, gồm `flagged` (kể cả mục đã thử lại) | Hệ này |
| Bàn cờ tương tác (âm thanh) | ra | `move-landed` (kèm cờ kết thúc ván) cho Âm thanh phản hồi; hệ này không phát tiếng (`feedback-audio.md` quy tắc 6) | Bàn cờ |
| Màn hình chính (`home-navigation.md`) | vào | Lối vào "Đấu với AI"; mở màn thiết lập kèm chế độ chọn sẵn (`coached` hoặc không); trạng thái engine để khóa nút | Màn hình chính |
| Màn hình chính (`home-navigation.md`) | ra | `game-ended` và `scan-finished` (kèm `gameId`), như hai hàng Phân tích sau ván và Nhật ký lỗi (`home-navigation.md` quy tắc 3, Edge Cases; cross-review 2026-12-08, C-06) | Hệ này |

*Hai hệ nhận đã có GDD và khớp hợp đồng này: Phân tích sau ván nhận `game-ended` và
`scan-finished` và không bắt đầu quét (`post-game-analysis.md` Dependencies); Nhật ký lỗi bỏ
trùng theo `gameId` (`mistake-log.md` quy tắc 1).*

*`game-designer`, `ai-programmer`, `systems-designer` không được tham vấn — Lean mode.
Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Nhịp giả vờ nghĩ của bot (`bot_wait_ms`)

The bot_wait formula is defined as:

`bot_wait_ms = max(0, bot_min_think_ms − max(0, t_ready − t_ref))`

Nước của bot được áp lên bàn tại `t_ready + bot_wait_ms`.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `bot_min_think_ms` | int | 0–3000 (an toàn 300–2000) | data file | Thời gian tối thiểu từ mốc `t_ref` đến lúc bot đi. Đặt **800** |
| `t_ref` | ms | — | calculated | Mốc bắt đầu: lúc người học đi nước; lúc ván bắt đầu (bot cầm Trắng); hoặc lúc `dismissed` (Core Rule 4) |
| `t_ready` | ms | ≥ `t_ref` | calculated | Lúc bot được phép đi **và** có nước: ở coached là khi kiểm tra xong, `play` trả nước và không có lỗi phải diễn lại; ở real-play là khi `play` trả nước |
| `bot_wait_ms` | int | 0…`bot_min_think_ms` | calculated | Thời gian chờ thêm |

**Output Range:** từ 0 đến `bot_min_think_ms`. Nếu engine hoặc kiểm tra lâu hơn
`bot_min_think_ms` thì không chờ thêm (0).

**Thời gian từ lúc người học đi đến lúc bot đi:** `T = max(bot_min_think_ms, T_check + T_play)`,
với `T_check` = 0 ở real-play.
- Điển hình: coached `T_check` ≈ 500 ms, `T_play` nhỏ → T ≈ 800 ms. Real-play: T = 800 ms.
- Xấu nhất: coached `T_check` ≤ 3050 ms (2 × `analysis_time_cap_ms` + 50 ms phần luật, khi
  người học đi trước khi phân tích trước xong) và `T_play` ≤ `play_time_cap_ms` (1500) →
  T ≤ 4550 ms. Real-play: T ≤ 1500 ms (tối thiểu 800).

**Example:** coached, người học đi lúc 0 ms, kiểm tra xong lúc 500 ms, `play` trả nước lúc
650 ms → `t_ready` = 650, `bot_wait_ms` = 150, bot đi lúc 800 ms. Real-play, `play` trả lúc
90 ms → chờ 710 ms, bot đi lúc 800 ms. Máy yếu: kiểm tra và `play` xong lúc 4550 ms →
`bot_wait_ms` = 0.

**Biên:** `bot_min_think_ms` = 0 → không chờ giả (dùng cho test). 3000 → mỗi ván 40 nước
bot thêm khoảng 2 phút chờ chết. Thời gian trôi âm không xảy ra, nhưng phép tính kẹp ≥ 0.

**Lý do chọn 800:** đủ để người học thấy bot "nghĩ" mà không mất nhịp; 40 nước bot cộng
khoảng 32 s chờ mỗi ván; 1500 (bằng giới hạn engine) gấp đôi con số đó; dưới 300 ms cảm
giác bot đi ngay lập tức. Con số **tạm, hiệu chỉnh khi chơi thử**.

### F2. Số nửa nước giữ lại khi thử lại (`toPly`)

The takeback_ply formula is defined as:

`toPly = len(gameMoves) − 1`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `gameMoves` | danh sách UCI | độ dài ≥ 1 | calculated | Mọi nước của ván từ vị trí đầu (khác `moves` của Stockfish, vốn chỉ tính từ lần bắt quân hoặc đi Tốt gần nhất), `m` là nước cuối |
| `toPly` | int | 0…`len(gameMoves) − 1` | calculated | Số nửa nước còn lại sau khi lùi `m`; truyền cho `takeBack(toPly)` |

**Output Range:** 0 trở lên. `toPly` = 0 khi người học cầm Trắng và nước bị gọi là lỗi là
nước đầu tiên.
**Example:** người học cầm Đen, `gameMoves` = [e2e4, a7a6] và `a7a6` bị gọi là lỗi →
`toPly` = 1.
**Biên:** `gameMoves` rỗng không xảy ra, vì "Thử lại" chỉ có sau một lỗi vừa được gọi. Số
nước `n` của lần quét do Phát hiện lỗi tính (Core Rule 12 của hệ đó), không lặp lại ở đây.

### Hằng số

| Tên | Giá trị | Khoảng an toàn | Source | Lý do |
|---|---|---|---|---|
| `bot_min_think_ms` | 800 | 300–2000 (0 chỉ để test) | data file | F1 |
| `coach_max_stops_per_game` | 3 | 1–10 | data file | Quy tắc 6; giá trị tạm, hiệu chỉnh khi chơi thử với trẻ nhỏ (concept: rủi ro "trẻ thấy bị phạt"; cross-review 2026-12-10, P3-01) |

Giá trị dùng chung đọc từ registry, không định nghĩa lại: `analysis_time_cap_ms` 1500,
`play_time_cap_ms` 1500.

Không có vòng phản hồi dương (MVP không có điểm số, Elo hay phần thưởng).

## Edge Cases

**Bắt đầu ván**

- **If Stockfish đang `loading` khi bấm Bắt đầu**: ván vẫn bắt đầu, yêu cầu xếp hàng. Nếu
  hết giờ nạp (`failed`), yêu cầu `play` đầu tiên trả `engine-unavailable` và ván
  `aborted` (quy tắc 12). Bot cầm Trắng thì ván kết thúc với 0 nước.
- **If người học cầm Đen**: bot đi trước (quy tắc 3); `beginTurn` chỉ được gọi sau khi nước
  của bot đã áp lên bàn.
- **If tên mức đã chọn không còn trong bảng của Stockfish** (`unknown-level`): ván
  `aborted` (quy tắc 12). Danh sách chọn lấy từ chính bảng đó, nên chỉ xảy ra khi dữ liệu
  lệch nhau.

**Lượt của bot**

- **If người học thử đi khi `bot-thinking` hoặc `checking`**: Bàn đang `movableSide = none`
  nên bỏ qua, không xếp hàng.
- **If nước của bot kết thúc ván** (chiếu hết, hòa): `finished`; coached gọi
  `endGame('bot-move')`; không mở xem hậu quả.
- **If kết quả `play` đến muộn sau khi người học xin thua hoặc rời ván**: bỏ. Yêu cầu đã bị
  hủy (Stockfish Core Rule 8) và `applyExternalMove` không được gọi.
- **If Bàn từ chối `applyExternalMove`** (UCI không hợp lệ): không xảy ra vì Stockfish đã
  kiểm tra lại nước. Nếu vẫn xảy ra, coi như engine hỏng: `aborted`, ghi log.
- **If hẹn giờ `bot_wait_ms` chạy muộn** (tab ở nền, máy chậm): bot chỉ đi muộn hơn. Không
  luật nào phụ thuộc thời gian chính xác vì MVP không có đồng hồ. Cách trình duyệt hãm hẹn
  giờ ở tab nền: **NOT SOURCEABLE** trong `docs/engine-reference/web/`.

**Ván có thầy kèm**

- **If kiểm tra trả `unassessed`, hoặc lỗi ẩn / `unclassified`**: bot được thả, không ai
  thấy gì. Lỗi `unclassified` vẫn nằm trong kết quả quét cho Nhật ký.
- **If `P_before` chỉ có một nước hợp lệ**: Phát hiện lỗi trả `ok` mà không gọi engine; bot
  đi sau tối thiểu `bot_min_think_ms`.
- **If người học thử lại rồi đi lại đúng nước cũ**: kết quả y hệt (cùng FEN, cùng tham số),
  lại mở phiên và lại thêm một mục `flagged`. Mỗi lần là một mục.
- **If nước thay thế cũng là lỗi**: thêm một mục `flagged` mới; vòng lặp tiếp tục đến khi
  nước không bị gọi là lỗi hoặc người học chọn Tiếp (`dismissed`).
- **If người học thử lại để dò từng nước cho tới khi không bị gọi lỗi**: chấp nhận ở MVP.
  Mọi lần thử đều được ghi, nên chỉ số kiểm chứng vẫn thấy. Theo dõi ở Open Questions.
- **If bài `play-to-goal` chạy trong lúc lần quét ở nền chưa xong**: hai owner dùng chung hàng
  đợi FIFO của Stockfish, nên nước của bot trong bài tập có thể chậm thêm tới
  `analysis_time_cap_ms` (1500 ms). Chấp nhận (cross-review 2026-12-10, P4-04).
- **If người học rời ván khi `replaying`**: phiên nhận `cancelled` và **không** ghi mục
  `flagged` cho nước đó, vì nước đó nằm trong chuỗi cuối và kết quả quét sẽ có nó.
- **If một mục `flagged` có `retried = false`**: nó trùng với kết quả quét cùng (`ply`,
  `m`). Nhật ký bỏ trùng theo (`ply`, `m`), ưu tiên kết quả quét. Mục `retried = true`
  thường không trùng vì nước đó không còn trong chuỗi cuối; ngoại lệ: người học thử lại rồi đi
  lại đúng nước cũ (`m` = `moves[ply]`), khi đó mục trùng kết quả quét và được bỏ trùng như
  mục `retried = false` (cross-review 2026-12-10, P2B-01).
- **If nước thay thế sau khi thử lại kết thúc ván**: như mọi nước (quy tắc 5), không mở xem
  hậu quả trong ván.

**Xin thua, rời ván, kết thúc ván**

- **If người học xin thua khi `checking`**: hủy kiểm tra (`endGame('resign')`). Nước vừa đi
  vẫn nằm trong chuỗi cuối và được quét.
- **If xin thua hoặc rời ván trước khi người học đi nước nào** (bot cầm Trắng đã đi 1
  nước): `moves` có 1 nước, `n` = 0; quét xong ngay với `scanComplete = true`; `game-ended`
  và `scan-finished` vẫn phát. Hai hệ nhận tự quyết bỏ qua ván không có nước nào của người
  học. Giao diện không chia cho 0 khi `n` = 0.
- **If xin thua và một nước kết thúc ván đến cùng lúc**: sự kiện đến trước thắng; sự kiện
  đến sau bị Luật cờ từ chối `event-not-allowed` (Luật cờ Core Rule 7) và bỏ qua.
- **If `retry-requested` và `cancelled` đến cùng lúc**: sự kiện đến trước thắng.
- **If rời ván khi `scanning`**: hủy quét, phát `scan-finished` với `scanComplete = false`
  và các kết quả đã có. Bản ghi đã được giao từ `game-ended`.
- **If đóng tab hoặc tải lại giữa ván**: ván mất (quy tắc 10). Giữa `scanning`: `game-ended`
  đã phát nên Nhật ký có thể đã lưu bản ghi; kết quả quét chưa xong bị mất.
- **If ván rất dài**: không giới hạn số nước. Chế độ hòa `auto` chặn bằng luật 50 nước;
  thời gian quét theo Phát hiện lỗi (khoảng 3 phút cho 60 nước người học trên máy yếu), có
  tiến độ i/n và có thể hủy.

**Đấu thật (Pillar 5)**

- **If một hệ gọi nhầm mở phiên Xem hậu quả hoặc gửi nước vào Phát hiện lỗi khi ván
  `real-play` đang chạy**: hai hệ đó từ chối (`not-allowed-in-real-play`). Hệ này không bao
  giờ gọi (quy tắc 8).
- **If người học rời ván đấu thật để tránh thua**: ván vẫn là `abandoned` và vẫn được quét.
  MVP không có Elo nên không có lợi gì từ việc đó; xem lại khi có Elo (Alpha).

**Dùng chung hàng đợi engine**

- **If một lần quét chạy trong lúc có ván có thầy kèm đang chạy**: không xảy ra ở MVP, vì
  Phân tích sau ván không bắt đầu quét (`post-game-analysis.md` Core Rule 10) và ván mới chỉ
  bắt đầu khi không còn quét (quy tắc 11). Nếu vẫn xảy ra, hai owner (`:live`, `:scan`) không
  hủy nhau, nhưng kiểm tra của ván có thầy kèm có thể chờ tới `analysis_time_cap_ms` (Phát
  hiện lỗi, Edge Cases). `gameActive` (true từ `learner-turn` đến `bot-thinking`) là cờ nội bộ.
- **If người học bấm Ván mới khi `scanning`**: nút bị khóa tới khi quét xong hoặc người học
  hủy quét (quy tắc 11).

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Luật cờ | **Cứng** | Tạo ván (chế độ hòa `auto`); kết quả ván; cặp (FEN gốc, `moves`); lùi nước (chỉ sau "Thử lại"); sự kiện `resign` | MVP |
| Tích hợp Stockfish | **Cứng** | `play` theo tên mức, kèm `moves`, owner `ai-opponent`; danh sách tên mức; trạng thái engine. Thiếu engine thì không bắt đầu được ván (quy tắc 2) | MVP |
| Bàn cờ tương tác | **Cứng** | Chế độ `play`: `orientation`, `showLegalMoves`, `movableSide`, `applyExternalMove`, `setGame`; `move-played`, kết thúc ván | MVP |
| Phát hiện chủ đề lỗi | **Cứng** (chế độ có thầy kèm); **mềm** (đấu thật: chỉ quét sau ván) | `beginTurn`, `submitMove`, `endGame`, `takeBack`, `scanGame`; kết quả từng nước, tiến độ quét, kết quả quét | MVP |
| Xem hậu quả & tua lại | **Cứng** (chế độ có thầy kèm) | Phiên `coached-move`; sự kiện `retry-requested`, `dismissed`, `cancelled`. Đấu thật không cần | MVP |
| Âm thanh phản hồi | **Mềm** | Không gọi trực tiếp; tiếng nước đi lấy từ `move-landed` của Bàn, không có âm báo kết thúc ván (`feedback-audio.md` quy tắc 6). Thiếu thì ván vẫn chạy, chỉ không có tiếng | MVP |
| i18n | **Mềm** | Khóa chữ cho chế độ, mức, nút, kết quả ván, thông báo engine hỏng; thiếu khóa thì ẩn chữ, không hiện khóa thô | MVP |

**Không phụ thuộc:** Giáo trình và Kiểm tra thành thạo. Mức của bot chọn tự do (quy tắc 1);
đường từ lỗi về bài học nằm ở Phân tích sau ván.

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Phân tích sau ván (`post-game-analysis.md`) | **Cứng** | `game-ended` (bản ghi ván, gồm `gameId`, `flagged`); `scan-finished` (`gameId`, kết quả quét, `scanComplete`) | MVP |
| Nhật ký lỗi & đo kiểm chứng (`mistake-log.md`) | **Cứng** | Như trên; dữ liệu cho chỉ số kiểm chứng của MVP | MVP |
| Màn hình chính & điều hướng (`home-navigation.md`) | **Cứng** | Lối vào "Đấu với AI" (kèm chế độ chọn sẵn); trạng thái engine để khóa nút; điều hướng sau màn kết quả; `game-ended` và `scan-finished` (quy tắc 11; cross-review 2026-12-08, C-06) | MVP |
| *(VS)* Giải đấu | Cứng | Ván với bot cho vòng đấu có bot | VS |
| *(Alpha)* Elo | Cứng | Kết quả ván (người thắng/hòa, mức của bot) | Alpha |
| *(Alpha)* Đấu online | Mềm | Dùng chung khung ván, nước đối thủ từ mạng thay cho bot | Alpha |

Quan hệ ngược đã có ở `post-game-analysis.md` và `mistake-log.md`. `gameActive` còn là cờ
nội bộ ở MVP (Phân tích sau ván không dùng nó).

## Visual/Audio Requirements

Hệ này không tự vẽ bàn cờ, quân hay hậu quả: Bàn cờ và Xem hậu quả vẽ. Hệ này chỉ quyết
**chữ và trạng thái** trên màn ván.

| Trạng thái / sự kiện | Phải thấy | Không được có |
|---|---|---|
| Suốt ván | Nhãn chế độ ("Có thầy kèm" hoặc "Đấu thật") để người học luôn biết mình có được giúp hay không; nút Xin thua | Điểm đánh giá, thanh lợi thế, biểu tượng gợi ý ở **mọi** chế độ (Pillar 5 cấm ở đấu thật; ở coached thầy chỉ lên tiếng qua Xem hậu quả) |
| `bot-thinking` | Chỉ báo "đối thủ đang nghĩ" suốt lúc chờ | Con số, thanh hay hiệu ứng gợi ý độ mạnh của nước sắp đi |
| `scanning` | Thanh tiến độ i/n và nút Hủy quét; ẩn khi `n` = 0 | — |
| Kết thúc ván | Chữ kết quả theo lý do (thắng, thua, hòa, bỏ dở, gián đoạn) | Pháo hoa, điểm thưởng, chuỗi ngày (anti-pillar). Chữ thua, bỏ dở và gián đoạn **không dùng màu đỏ**: đỏ dành cho đe dọa và hậu quả (Visual Anchor), và rủi ro "trẻ nhỏ thấy bị phạt" của concept |

Không có âm thanh riêng: âm thanh nước đi lấy từ `move-landed` của Bàn (kèm cờ kết thúc
ván); **không có** âm báo kết thúc ván dù thắng, thua hay hòa (`feedback-audio.md` quy tắc 6).

*`art-director` không được tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## Game Feel

- **Nhịp bot:** từ lúc người học đi đến lúc bot đi: điển hình 800 ms, xấu nhất 4550 ms ở
  coached và 1500 ms ở real-play (F1). Mỗi ván 40 nước bot cộng khoảng 32 s chờ. Con số
  800 ms là ước lượng, hiệu chỉnh khi chơi thử.
- **Lòng tin:** ở coached, người học phải cảm thấy "thầy chỉ lên tiếng khi chắc chắn" (Phát
  hiện lỗi). Bot chờ kết quả kiểm tra nên không có cảnh bot đã đi rồi mới có phiên xem hậu
  quả.
- **Thử lại:** nước bị lùi đặt tức thì (`instant`), người học đi lại ngay; không hiệu ứng
  quân bay ngược.
- **Đấu thật:** không ai nhắc, không ai ngắt. Không có cửa sổ nào bật lên giữa ván ngoài hộp
  xác nhận xin thua hoặc rời ván.
- **Sau ván:** kết quả hiện ngay; quét chạy phía sau với tiến độ, người học có thể hủy.

## UI Requirements

Bàn cờ là thành phần dùng chung; hệ này sở hữu các màn sau:

- **Thiết lập ván:** chọn chế độ (mỗi chế độ một dòng giải thích), màu, mức (tên hiển thị lấy
  từ i18n, không hiện `beginner-1`), nút Bắt đầu. Khi Stockfish `failed`: nút khóa kèm lời
  giải thích.
- **Màn ván:** Bàn cờ, nhãn chế độ, chỉ báo "đối thủ đang nghĩ", nút Xin thua.
- **Kết quả ván:** chữ kết quả, tiến độ quét i/n, nút Hủy quét, nút Xem phân tích (mở Phân
  tích sau ván), nút Ván mới. **Cả Xem phân tích và Ván mới khóa trong lúc quét**; mở khi quét
  xong hoặc người học bấm Hủy quét (cross-review 2026-12-08, S-07). Rời màn khi đang quét không
  hỏi và quét chạy tiếp ở nền (quy tắc 10; cross-review 2026-12-10, P4-04).
- **Hộp xác nhận:** rời ván (quy tắc 10) và **xin thua** *(tạm: một lần chạm xác nhận để chống
  chạm nhầm trên màn hình cảm ứng; chưa có trong Core Rules, cần chốt ở UX spec)*.
- **Khóa i18n do hệ này sở hữu** (ví dụ): tên chế độ và mô tả, tên mức, chỉ báo "đang nghĩ",
  chữ kết quả theo lý do dưới tiền tố `game.result.<reason>` (gồm cả `abandoned` và
  `aborted`; `result.reason.*` của i18n chỉ dành cho mã của Luật cờ; cross-review 2026-12-08,
  C-10), thông báo engine hỏng, tiến độ quét. Thiếu khóa thì ẩn chữ, không hiện khóa thô.
- **Tiếp cận:** chưa có `design/accessibility-requirements.md`; yêu cầu cho màn này chờ tệp
  đó.

## Cross-References

| Tài liệu | Phần được dẫn | Dùng ở |
|---|---|---|
| `design/gdd/game-concept.md` | Pillar 1, 2, 5; Key Dynamics (chuyển từ có thầy kèm sang đấu thật); MVP Definition (AI có thầy kèm, ghi lỗi theo ván); rủi ro "trẻ nhỏ thấy bị phạt" | Overview; Core Rules 5–8; Visual/Audio |
| `design/gdd/systems-index.md` | Hàng #9 và mô tả hai chế độ | Dependencies |
| `design/gdd/stockfish-integration.md` | Core Rules 2, 4, 8, 10, 11 (`play`, owner, hàng đợi, `no-move`, `unknown-level`); Formulas (bảng mức, `play_time_cap_ms`); Interactions row Đấu với AI; Open Questions 9 | Core Rules 2, 4, 12; F1; Dependencies |
| `design/gdd/chess-rules.md` | Core Rules 1, 4–7, 9 (tạo ván, lùi nước, kết thúc ván, chế độ hòa `auto`, `resign`, `event-not-allowed`, xuất cặp FEN và `moves`) | Core Rules 1, 3, 4, 7, 9–11 |
| `design/gdd/interactive-board.md` | Core Rules 3, 9, 10, 14, 15 (`play`, `move-played`, `applyExternalMove`, `setGame`, hết ván, không biết engine) | Core Rules 3, 4, 7, 8; Interactions |
| `design/gdd/mistake-detection.md` | Core Rules 8, 10–12 (kết quả một nước, lời gọi trong ván, đấu thật, quét); Edge Cases "Vòng đời"; Open Questions 6, 10 | Core Rules 5–8, 11, 12; AC 7–15, 20 |
| `design/gdd/post-game-analysis.md` | Dependencies (nhận `game-ended`, `scan-finished`; không bắt đầu quét), Core Rule 10 | Core Rule 11; Interactions; OQ 4 |
| `design/gdd/mistake-log.md` | Core Rules 1, 8 (`gameId`, bỏ trùng, lưu bản ghi) | Core Rule 11; OQ 2, 3 |
| `design/gdd/home-navigation.md` | Quy tắc 5 (chế độ chọn sẵn), lối vào Đấu với AI | Core Rule 1; Interactions |
| `design/gdd/feedback-audio.md` | Quy tắc 6 (không âm báo kết thúc ván); `move-landed` | Visual/Audio |
| `design/gdd/local-storage.md` | Quy tắc 13 (không khôi phục ván dở) | Core Rules 10, 13; OQ 3 |
| `design/gdd/consequence-replay.md` | Core Rules 1–2 (`coached-move`, `gameMode`, thứ tự kiểm tra); Open Questions 4, 8, 14, 15 | Core Rules 6, 7, 14; AC 9 |

## Acceptance Criteria

Nhãn: **[Unit]** dùng engine, Bàn, Luật cờ và Phát hiện lỗi giả; **[Int]** dùng Stockfish
19.0.1 thật; **[Perf]** đo hiệu năng; **[UI]** ảnh chụp màn hình giữ lại.

**Thiết lập và lượt (quy tắc 1–3)**

1. **[Unit]** **GIVEN** bảng mức của Stockfish giả chỉ có `beginner-1`…`beginner-4`, **WHEN** mở màn hình thiết lập, **THEN** danh sách mức có đúng 4 tên theo thứ tự của bảng, không tên nào bị khóa theo tiến độ, và Kiểm tra thành thạo giả nhận 0 lời gọi.
2. **[Unit]** **GIVEN** ván đã bắt đầu với (`coached`, Đen, `beginner-2`), **WHEN** chơi hết ván, **THEN** mọi yêu cầu `play` mang `level = beginner-2` và Phát hiện lỗi giả luôn nhận chế độ `coached`; không có thao tác nào trong giao diện đổi ba giá trị đó.
3. **[Unit]** **GIVEN** Stockfish `failed`, **THEN** nút Bắt đầu bị khóa; **GIVEN** `loading`, **THEN** Bắt đầu được và yêu cầu `play` đầu tiên xếp hàng.
4. **[Unit]** **GIVEN** người học cầm Trắng, **WHEN** ván bắt đầu, **THEN** `orientation` = w, `movableSide` = w, `showLegalMoves` = bật, chế độ hòa `auto`. **GIVEN** cầm Đen, **THEN** `movableSide` = none, một yêu cầu `play` (owner `ai-opponent`) được gửi ngay, và `beginTurn` chưa được gọi cho đến khi nước của bot đã áp.

34. **[Unit]** **GIVEN** màn thiết lập được mở từ Màn hình chính kèm chế độ chọn sẵn `coached`, **THEN** chế độ `coached` đang được chọn và màu, mức chưa bị khóa; **WHEN** người học đổi sang `real-play`, đổi màu và đổi mức rồi bấm Bắt đầu, **THEN** ván dùng đúng ba giá trị vừa chọn. **GIVEN** màn thiết lập mở không kèm chế độ chọn sẵn, **THEN** chưa có chế độ nào được chọn *(số 34 đặt ở đây cho cùng nhóm với quy tắc 1; đánh số theo thứ tự thêm vào)*.

**Bot (quy tắc 4, F1)**

5. **[Unit]** **GIVEN** ván có `moves` = [e2e4, e7e5, g1f3], **WHEN** đến lượt bot, **THEN** có đúng một yêu cầu `play` mang tên mức, cặp (FEN gốc, `moves` tính từ lần bắt quân hoặc đi Tốt gần nhất) lấy từ Luật cờ, owner `ai-opponent`, nguồn ngẫu nhiên truyền vào; nước trả về đến Bàn qua `applyExternalMove` và hệ này không tự áp lên ván.
6. **[Unit]** **GIVEN** đồng hồ giả và `bot_min_think_ms` = 800, **WHEN** (a) `play` sẵn sàng lúc 90 ms ở real-play, **THEN** bot đi lúc 800 ms; (b) kiểm tra xong lúc 500 ms và `play` trả lúc 650 ms ở coached, **THEN** bot đi lúc 800 ms; (c) mọi thứ xong lúc 4550 ms, **THEN** bot đi lúc 4550 ms (chờ 0); (d) `bot_min_think_ms` = 0, **THEN** bot đi ngay khi sẵn sàng; (e) `dismissed` lúc 10 000 ms và `play` trả lúc 10 100 ms, **THEN** bot đi lúc 10 800 ms; (f) bot cầm Trắng, **THEN** `t_ref` là lúc ván bắt đầu.

**Có thầy kèm (quy tắc 5–7, F2)**

7. **[Unit]** **GIVEN** ván `coached`, **WHEN** đến lượt người học, **THEN** `beginTurn(P_before, moves)` được gọi đúng một lần trước khi người học đi. **GIVEN** `real-play`, **THEN** 0 lần.
8. **[Unit]** **GIVEN** `coached` và Phát hiện lỗi giả chưa trả kết quả, **WHEN** người học đi, **THEN** chưa có yêu cầu `play` nào được gửi; **WHEN** kết quả `ok` đến, **THEN** `play` được gửi.
9. **[Unit]** **GIVEN** kết quả `mistake` với `hidden = false` và `primary = hanging-piece`, **THEN** hệ mở một phiên `coached-move` với `fen` = `P_before`, `m`, `allowRetry = true`, `gameMode = coached`, `result` đúng kết quả đó; trong lúc phiên mở `movableSide` = none, không có yêu cầu `play` nào đang chạy và không có nút Xin thua.
10. **[Unit]** **GIVEN** kết quả `unassessed`, hoặc `mistake` có `hidden = true`, hoặc `primary = unclassified`, **THEN** không mở phiên và bot được thả.
11. **[Unit]** **GIVEN** nước của người học làm hòa (hết nước đi) và `submitMove` trả `mistake` do bỏ lỡ chiếu hết 1 nước, **THEN** không mở phiên, ván `finished`, và bản ghi chứa nước đó.
12. **[Unit]** **GIVEN** người học cầm Đen, `gameMoves` = [e2e4, a7a6] và `a7a6` bị gọi là lỗi, **WHEN** `retry-requested`, **THEN** theo thứ tự: mục `flagged` {`ply` 1, `m` a7a6, `retried` true} được ghi; `takeBack(1)` được gọi; Luật cờ lùi nước; Bàn nhận `setGame(game, instant)`; `beginTurn` được gọi lại; trạng thái `learner-turn`. **GIVEN** người học cầm Trắng và nước đầu tiên bị gọi là lỗi, **THEN** `takeBack(0)`.
13. **[Unit]** **GIVEN** `dismissed`, **THEN** mục `flagged` với `retried = false` được ghi, `m` vẫn nằm trong `moves`, Bàn nhận một phiên `play` mới rồi `setGame(game, instant)` **trước** khi bot được thả, bot được thả và `t_ref` được đặt lại.
14. **[Unit]** **GIVEN** 3 lỗi liên tiếp trong một ván, **THEN** mở đủ 3 phiên, không có giới hạn; **GIVEN** một ván coached không có lỗi nào, **THEN** Luật cờ giả nhận 0 lời gọi lùi nước.

**Đấu thật (quy tắc 8)**

15. **[Unit]** **GIVEN** một ván `real-play` trọn vẹn với engine giả ghi lại mọi yêu cầu, **THEN** engine giả chỉ nhận yêu cầu `play` của owner `ai-opponent` (không có `analyse` hay `evaluate`); Phát hiện lỗi giả nhận 0 lời gọi `beginTurn`, `submitMove`, `endGame`, `takeBack` trước khi ván kết thúc; Xem hậu quả giả nhận 0 yêu cầu; Bàn nhận 0 chú thích; không có nút Thử lại.
16. **[UI]** **GIVEN** ván `real-play` đang chạy, **THEN** ảnh chụp màn hình giữ lại cho thấy không có điểm đánh giá, gợi ý hay dấu lỗi nào.

**Xin thua, rời ván, kết thúc ván (quy tắc 9–11)**

17. **[Unit]** **GIVEN** `learner-turn`, `checking` hoặc `bot-thinking`, **WHEN** xin thua, **THEN** *(đã qua bước xác nhận nếu UX spec có, OQ 7)* Luật cờ nhận `resign` (người học thua), `play` đang chờ bị hủy, và ở coached Phát hiện lỗi nhận `endGame('resign')`. **GIVEN** `replaying`, **THEN** không có nút Xin thua. **GIVEN** xin thua khi `checking`, **THEN** nước vừa đi nằm trong `moves` của bản ghi.
18. **[Unit]** **GIVEN** đang `replaying`, **WHEN** người học rời ván và xác nhận, **THEN** phiên nhận `cancelled`, Phát hiện lỗi nhận `endGame('abandoned')`, kết quả là `abandoned`, `scanGame` được gọi, và không có mục `flagged` cho nước đó. **GIVEN** `scanning`, **THEN** rời ván không hỏi xác nhận, quét chạy tiếp ở nền và `scan-finished` vẫn được phát đúng một lần khi quét xong; vào màn thiết lập ván lúc đó thì nút Bắt đầu khóa cho tới khi quét xong hoặc bị hủy.
19. **[Unit]** **GIVEN** nước của bot chiếu hết người học ở coached, **THEN** Phát hiện lỗi nhận `endGame('bot-move')`, không mở phiên, ván `finished`.
20. **[Unit]** **GIVEN** ván kết thúc, **THEN** `game-ended` được phát **đúng một lần** và **trước** lời gọi `scanGame`, với bản ghi gồm `gameId` (khác nhau giữa hai ván liên tiếp), `startFen`, `moves` (chuỗi cuối, không có nước đã lùi), `learner`, `level`, `mode`, `result`, `flagged` (rỗng ở `real-play`), `pgn` (header không có tên hay email; ván bỏ dở có Result `*`; Luật cờ giả trả lỗi thì không có `pgn`); `scan-finished` được phát đúng một lần sau khi quét xong, kèm cùng `gameId` và `scanComplete`.
21. **[Unit]** **GIVEN** quét bị hủy ở nước 5/20, **THEN** `scan-finished` có `scanComplete = false` và các kết quả đã có; nút Ván mới bị khóa trong lúc quét và mở khi quét xong hoặc bị hủy.
22. **[Unit]** **GIVEN** bot cầm Trắng đã đi 1 nước và người học xin thua ngay, **THEN** `n` = 0, quét xong ngay với `scanComplete = true`, cả hai sự kiện vẫn phát, và giao diện không báo lỗi chia cho 0 (thanh tiến độ ẩn).

**Engine hỏng và sự kiện chen nhau (quy tắc 12, Edge Cases)**

23. **[Unit]** **GIVEN** `play` trả `engine-unavailable` (và riêng một lần trả `unknown-level`), **THEN** kết quả `aborted`, bản ghi được giữ và `scanGame` được gọi, ở coached có `endGame('aborted')`, người học thấy thông báo i18n và không thấy mã lỗi.
24. **[Unit]** **GIVEN** `play` trả `no-move` và Luật cờ đã có kết quả, **THEN** ván kết thúc theo kết quả của Luật cờ.
25. **[Unit]** **GIVEN** kết quả `play` đến sau khi người học đã xin thua, **THEN** `applyExternalMove` nhận 0 lời gọi. **GIVEN** xin thua và một nước kết thúc ván đến cùng lúc, **THEN** sự kiện đến trước thắng và sự kiện sau bị Luật cờ từ chối `event-not-allowed`.
26. **[Unit]** **GIVEN** các trạng thái của ván, **THEN** `gameActive` = true từ `learner-turn` đến `bot-thinking` và false ở `setup`, `finished`, `scanning`.
27. **[Unit]** **GIVEN** bất kỳ ván nào, **THEN** hệ này ghi 0 lần vào kho lưu trữ giả (quy tắc 13).

**Tích hợp và chất lượng**

28. **[Int]** **GIVEN** Stockfish 19.0.1 thật, Luật cờ thật và Phát hiện lỗi thật, **WHEN** người học (kịch bản) treo Mã ở vị trí lấy từ bộ test của Phát hiện lỗi trong ván `coached` ở `beginner-1`, **THEN** phiên `coached-move` mở với `primary = hanging-piece`, bot chưa đi cho tới khi phiên kết thúc, sau `dismissed` bot đi, và bản ghi trong `game-ended` có đúng một mục `flagged`.
29. **[Perf]** **GIVEN** `coached`, Stockfish thật, trên PC, **WHEN** đo từ lúc người học đi đến lúc bot đi (F1), **THEN** trung vị ≤ 1000 ms và lớn nhất ≤ 4600 ms *(ước lượng, hiệu chỉnh sau khi đo; 4600 = giới hạn xấu nhất 4550 ms của F1 cộng sai số)*.
31. **[Unit]** **GIVEN** `replaying` sắp mở và Xem hậu quả giả trả `invalid-request`, **THEN** không có phiên, Bàn không nhận phiên `play` mới hay `setGame` (chưa có phiên `view` nào để đóng), log có 1 dòng, mục `flagged` {`retried` false} được ghi, `t_ref` đặt lại và một yêu cầu `play` được gửi (trạng thái `bot-thinking`).
32. **[Unit]** **GIVEN** coached và nước của người học chiếu hết bot trong khi kết quả `submitMove` chưa về, **THEN** chưa có `game-ended` hay `scanGame` và `endGame` không được gọi; **WHEN** kết quả về, **THEN** `game-ended` rồi `scanGame` được gọi theo thứ tự đó.
33. **[Unit]** **GIVEN** `scanning`, **THEN** nút Xem phân tích và Ván mới bị khóa; **WHEN** quét xong hoặc bấm Hủy quét, **THEN** cả hai mở.
30. **[UI]** **GIVEN** mỗi trạng thái `setup`, `learner-turn` (coached), `replaying`, `bot-thinking`, `scanning`, màn kết quả ván, **THEN** có ảnh chụp màn hình giữ lại trong `production/qa/evidence/`.
35. **[Unit]** (cross-review 2026-12-10, P3-01) **GIVEN** ván `coached`, `coach_max_stops_per_game` = 3 và đã mở 3 phiên Xem hậu quả, **WHEN** đến lượt người học kế tiếp, **THEN** không có lời gọi `beginTurn` / `submitMove` nào cho tới hết ván, dòng `game.coach.limit` hiện đúng một lần, bot đi theo F1 như `real-play`, và bản ghi ván vẫn có `mode = coached`. **GIVEN** nước sai thứ 4 sau đó, **THEN** không mở phiên; nước đó có trong kết quả quét.

**Câu hỏi chơi thử, không phải tiêu chí:** nhịp 800 ms có tự nhiên không; thời gian quét sau
ván có làm người học bực không; số lần xem hậu quả liên tiếp có làm trẻ nhỏ thấy bị phạt
không (Open Questions).

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | Vòng dò nước bằng "Thử lại" (Edge Cases): có cần giới hạn số lần mỗi vị trí không | Chơi thử MVP | Sau lần chơi thử đầu |
| 2 | Nhật ký lỗi đếm một lần mỗi (ván, nửa nước) hay mỗi lần thử; bỏ trùng `flagged` với kết quả quét theo (`ply`, `m`) | GDD Nhật ký lỗi | **Đã trả lời:** `mistake-log.md` (kết quả quét thắng; `flagged` `retried = true` vẫn tính) |
| 3 | Lưu bản ghi `game-ended` ở đâu và bao lâu (kể cả kết quả quét dở); có khôi phục ván đang chơi sau khi tải lại không (MVP: không) | GDD Nhật ký lỗi, Lưu trên máy | **Đã trả lời:** Nhật ký lỗi lưu bản ghi (`mistake-log.md` quy tắc 8); MVP không khôi phục ván dở (`local-storage.md` quy tắc 13) |
| 4 | Phân tích sau ván không gọi `scanGame` khi `gameActive` = true; chỗ hiện liên kết "học bài về chủ đề này" (Xem hậu quả OQ 4) | GDD Phân tích sau ván | **Đã trả lời:** `post-game-analysis.md` không bắt đầu quét; liên kết bài nằm ở màn phân tích |
| 5 | ~~Cập nhật `mistake-detection.md`: lý do của `endGame` thêm `abandoned` và `aborted`; xác nhận chữ ký các lời gọi (OQ 10 của hệ đó)~~ | Lần rà lại Phát hiện lỗi | **Đã trả lời 2026-12-08:** `mistake-detection.md` Core Rule 10 liệt kê `resign` / `abandoned` / `bot-move` / `aborted` và có `cancelScan()` (Core Rule 12); chữ ký kiểu dữ liệu cụ thể còn ở OQ 10 của hệ đó |
| 6 | Chơi thử: nhịp 800 ms có tự nhiên không; thời gian quét sau ván; số lần xem hậu quả liên tiếp với trẻ nhỏ (giới hạn `coach_max_stops_per_game`, quy tắc 6) | Chơi thử MVP | Sau lần chơi thử đầu |
| 7 | Xin thua có cần xác nhận không (hiện là tạm); xác nhận rời ván | UX spec (`/ux-design`) | Trước khi viết epic UI |
| 8 | Hẹn giờ ở tab nền và hành vi trình duyệt: **NOT SOURCEABLE** trong `docs/engine-reference/web/`; cần nguồn nếu sau này thêm đồng hồ | ADR / cài đặt | Trước khi thêm đồng hồ |
| 9 | Đồng hồ, đề nghị hòa, chế độ hòa `fide` (Alpha): MVP không có | GDD Giải đấu, Elo | Vertical Slice / Alpha |
| 10 | Bỏ ván đấu thật để tránh thua khi có Elo | GDD Elo | Alpha |
| 11 | Gợi ý mức bot theo tiến độ giáo trình (đọc `L` của Kiểm tra thành thạo) thay vì chọn tự do | Chơi thử, Vertical Slice | Vertical Slice |
| 12 | Màn thiết lập phải nhận **chế độ chọn sẵn** từ Màn hình chính (`home-navigation.md` quy tắc 5); người học vẫn đổi được | Lần rà lại hệ này | **Đã trả lời:** Core Rule 1 |
| 13 | ~~Thêm lý do `abandoned`, `aborted` (bỏ "hết giờ") vào `endGame` của `mistake-detection.md` Core Rule 10 và chốt chữ ký bốn lời gọi~~ | Lần rà lại Phát hiện lỗi | **Đã trả lời 2026-12-08** (trùng OQ 5) |
| 14 | ~~`takeBack` và `beginTurn` ai bắt đầu phân tích trước cho vị trí mới~~ | Phát hiện lỗi + hệ này | **Đã trả lời 2026-12-08 (cross-review C-01):** `takeBack` chỉ đặt lại, `beginTurn` (quy tắc 7(d)) bắt đầu phân tích; `mistake-detection.md` Core Rule 10, Vòng đời, AC 38 đã sửa |

**Câu hỏi của hệ khác đã chốt ở GDD này (cần ghi lại ở đó):** Stockfish OQ 9 (`play` chỉ gửi
sau khi kiểm tra xong nên không tranh hàng đợi); Phát hiện lỗi OQ 6 (chỉ lùi nước qua "Thử
lại", bot chờ kết quả kiểm tra) và OQ 10 (chữ ký các lời gọi); Xem hậu quả OQ 4 (liên kết bài
học chỉ ở Phân tích sau ván), OQ 8 (bot đã chờ nên không cần tạm dừng; không giới hạn số
phiên) và OQ 14 (hệ này điền `gameMode`; thử lại vẫn được ghi là lỗi).
