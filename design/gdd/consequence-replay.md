# Xem hậu quả & tua lại

> **Status**: Designed
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-03
> **Last Verified**: 2026-12-03
> **Implements Pillar**: Pillar 1 — Hậu quả dạy tốt hơn lời nói; Pillar 4 — Thói quen tư duy có tên

## Summary

Hệ này diễn ra lại **hậu quả** của một nước đi sai trên bản sao của bàn cờ: người học
thấy nước trừng phạt (hoặc cơ hội bị bỏ lỡ) diễn ra từng bước, tự chạy rồi tự điều
khiển được (tua lại, bước, phát lại, bỏ qua). Cuối phiên, hệ hiện một câu hỏi gợi mở
và tên thói quen cần rèn, nhưng câu hỏi và thói quen **không chứa đáp án**, và hệ không hiện điểm engine
(riêng kiểu bỏ lỡ cơ hội, phần diễn ra cho thấy nước đã bị bỏ lỡ *sau khi* người học
đã đi: Core Rules 3). Nó tồn
tại vì Pillar 1 ("hậu quả dạy tốt hơn lời giải thích") và Pillar 4 ("thói quen có tên,
không cho đáp án"). Hệ chỉ dùng trong chế độ học và có thầy kèm, không bao giờ trong
đấu thật (Pillar 5).

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Luật cờ, Tích hợp Stockfish, Phát hiện chủ đề lỗi, Giáo trình & dữ liệu bài học, Bàn cờ tương tác (chưa có GDD)`

## Overview

**Xem hậu quả & tua lại** cho người học *thấy* điều gì xảy ra sau một nước sai, trước
khi bất kỳ lời giải thích nào xuất hiện (Pillar 1). Khi một nước bị tính là sai, hệ
diễn ra nước trừng phạt của đối thủ trên chính bàn cờ, ở nhịp đủ chậm để nhìn thấy.
Sau đó hệ trao quyền điều khiển cho người học: tua lại về trước nước sai, bước tới
từng nửa nước, và xem ô nào gây ra hậu quả được tô sáng. Kèm theo là một câu hỏi gợi
mở (ví dụ "đối thủ muốn gì?") và tên thói quen tư duy liên quan (Pillar 4); hệ **nhắc
thói quen, không đưa đáp án trong câu hỏi**. (Ở kiểu bỏ lỡ cơ hội, phần diễn ra cho
người học thấy nước đã bị bỏ lỡ, nhưng chỉ *sau khi* họ đã đi: Core Rules 3.) Hệ chạy ở ba nơi: **bài tập trong bài học** (nước sai
ở một bài tập), **ván có thầy kèm** (ngay sau một nước bị Phát hiện chủ đề lỗi gọi là
lỗi), và **xem lại sau ván** (từng lỗi trong Phân tích sau ván). Ở **đấu thật** hệ
không bao giờ chạy trong ván, theo Pillar 5; người học chỉ xem lại sau khi ván kết
thúc. Hệ này **không quyết định một nước có phải lỗi hay không**: nó nhận kết quả từ
Phát hiện chủ đề lỗi (hoặc từ chấm bài tập của Giáo trình) rồi chỉ lo phần *trình bày
hậu quả*. Nước trừng phạt lấy từ lời giải do tác giả soạn nếu có, không thì từ phân
tích của Stockfish; trong ván có thầy kèm, kết quả của Phát hiện lỗi đã mang sẵn nước
đó nên hệ không hỏi engine lần nữa. Vì người học thường là người mới, kể cả trẻ nhỏ,
hậu quả phải được diễn ra với giọng điệu nhẹ nhàng, tránh cảm giác bị phạt. Khi hệ làm
đúng, người học có cảm giác tự mình nhìn ra vì sao nước đó hỏng, thay vì bị báo là
sai, và nhớ cách nhìn đó cho lần sau.

## Detailed Design

### Core Rules

1. **Một giao diện, ba nguồn.** Hệ gọi mở một **phiên xem hậu quả** bằng một yêu cầu
   gồm:
   - `source`: `exercise` (Trình chạy bài học), `coached-move` (Đấu với AI, ván có
     thầy kèm) hoặc `post-game` (Phân tích sau ván).
   - `fen` và `moves` của vị trí **trước** nước của người học (`P_before`), cùng nước
     của người học `m` (UCI).
   - `allowRetry` (đúng/sai): hệ gọi bật hay tắt nút "Thử lại". Vắng mặt được coi là
     sai.
   - `gameMode` (**bắt buộc**): `real-play` (đang đấu thật), `coached` (đang trong ván
     có thầy kèm) hoặc `none` (bài tập, hoặc xem lại sau khi ván đã kết thúc). Hệ gọi
     tự điền; Đấu với AI chịu trách nhiệm điền đúng (Open Questions 14).
   - Dữ liệu hậu quả đi kèm theo nguồn (quy tắc 3).
   - Hệ **không** tự phát hiện lỗi và **không** quyết một nước có sai hay không: nguồn
     `exercise` do chấm bài tập của Giáo trình quyết; hai nguồn còn lại do kết quả của
     Phát hiện chủ đề lỗi quyết.
2. **Điều kiện mở phiên.**
   - `coached-move` và `post-game` chỉ nhận kết quả có `verdict = mistake`,
     `hidden = false` và `primary` khác `unclassified`. Kết quả `ok`, `unassessed` hay
     `unclassified` không bao giờ được diễn ra (Phát hiện lỗi Core Rules 5, 9).
   - Yêu cầu có `gameMode = real-play`, **hoặc thiếu `gameMode`**, bị từ chối với lỗi
     `not-allowed-in-real-play` (Pillar 5, đóng theo kiểu *an toàn khi thiếu*: một hệ gọi
     quên điền thì không mở được phiên). Sau khi ván kết thúc, ván đó được xem lại như
     `post-game` với `gameMode = none`.
   - `source` và `gameMode` phải khớp: `coached-move` ⇒ `coached`; `exercise` và
     `post-game` ⇒ `none`. Cặp không khớp bị từ chối với `invalid-request`, để một hệ
     gọi điền sai không đi qua cổng Pillar 5 bằng một giá trị "hợp lệ" nhưng sai ngữ
     cảnh. (Đây vẫn là kiểm tra dựa trên lời khai của hệ gọi; Open Questions 14.)
   - Yêu cầu thiếu `fen` hoặc `m`, hoặc `m` không hợp lệ ở `fen`, bị từ chối với lỗi
     `invalid-request`. Hệ không đoán.
3. **Hai kiểu hậu quả.** "Dòng diễn ra" là chuỗi nước UCI hệ phát lên bản sao, bắt đầu
   từ `P_before`:

   | Trường hợp | Kiểu | Dòng diễn ra | Lấy từ |
   |---|---|---|---|
   | `hanging-piece` | `punishment` | `m`, `r`, nước đáp của người học trong PV | Phát hiện lỗi |
   | `missed-capture` | `missed-opportunity` | `b`, nước đáp của đối thủ trong PV | Phát hiện lỗi |
   | `missed-mate-in-1` | `missed-opportunity` | nước chiếu hết bị bỏ lỡ | Phát hiện lỗi |
   | `exercise` có `refutation` cho `m` | `punishment` | `m`, rồi dòng của tác giả | Giáo trình |
   | `exercise` không có `refutation` | `punishment` | `m`, `r` của Stockfish, rồi PV | Stockfish (quy tắc 9) |

   - Ở kiểu `missed-opportunity`, `m` **không được phát**; hệ chỉ đánh dấu nó là "nước
     bạn đã đi" (quy tắc 6) rồi diễn ra nước bị bỏ lỡ. Lý do: người học cần thấy cái
     mình *đã có thể* được, không cần xem lại nước của chính mình.
   - **Quyết định đã chốt (2026-12-03):** ở kiểu này phần diễn ra *chính là* nước tốt hơn,
     nên nó cho người học thấy đáp án, nhưng chỉ *sau khi* họ đã đi. Pillar 4 "không cho
     đáp án" áp cho **câu hỏi và tên thói quen** (quy tắc 7), không áp cho phần diễn ra
     của kiểu này. Hệ quả chấp nhận: "Thử lại" sau kiểu này không còn là một lần thử
     "mới" hoàn toàn; việc có tính nước thử lại vào kết quả hay không là của hệ gọi
     (Open Questions 14).
   - `missed-mate-in-1` có nhiều nước chiếu hết: hệ phát nước **đầu tiên theo thứ tự
     UCI** (xác định, không phụ thuộc cách sắp của Luật cờ) và tô sáng **tất cả** các
     nước chiếu hết.
   - Mỗi yêu cầu chỉ diễn ra **loại chính**. Các loại khớp khác không diễn ra ở MVP
     (Open Questions).
   - `refutation` có dòng rỗng được coi như **không có** `refutation` (đi đường
     Stockfish).
   - Độ dài tối đa của dòng theo Formulas F1.
4. **Luôn diễn ra trên bản sao.** Hệ dựng sẵn danh sách **khung hình**: khung 0 là
   `P_before`, khung i là vị trí sau i nửa nước của dòng diễn ra. Mỗi nước do Luật cờ
   áp dụng và kiểm tra trên bản sao. Ván gốc, bài tập và ván đang đấu **không bao giờ
   bị đổi**. Nước không hợp lệ trong dòng thì dòng bị cắt ngay trước nước đó; còn lại
   khung 0 thôi, hoặc kiểu `punishment` còn dưới 2 nửa nước (thiếu nước trừng phạt),
   thì không có gì để diễn ra (`nothing-to-show`). Trong phiên, bàn cờ ở **chế độ chỉ
   xem**: người học không kéo-thả hay đi quân. "Tua lại" chỉ là đổi chỉ số khung,
   không gọi engine hay tính lại luật.
5. **Tự diễn ra, rồi người học điều khiển.** Phiên bắt đầu ở khung 0, dừng một nhịp
   ngắn, rồi tự phát từng khung cách nhau `ply_delay_ms` (Formulas). "Tới khung
   cuối" nghĩa là nước cuối đã chuyển động xong, tức sau `T_auto` (Formulas F3).
   - **Mọi lúc** (từ khung 0, kể cả đang tự phát hay tạm dừng): **tua về khung 0**,
     **lùi / tiến một nửa nước**, **phát lại** từ khung 0, **bỏ qua** (nhảy tới khung
     cuối), **Phát** (đang tạm dừng thì phát tiếp từ khung hiện tại; đang tự phát thì
     tạm dừng) và **Xong** hoặc đóng (hai thao tác này gửi `dismissed` với lý do
     `learner`, Core Rules 8). **Phát** và **Xong** là hai điều khiển khác nhau: "phát
     tiếp" ở mọi chỗ trong tài liệu này nghĩa là **Phát**, không bao giờ là **Xong**.
   - **Chỉ từ khung cuối** (`finished`): **Thử lại** (và chỉ khi `allowRetry`). Câu hỏi
     và thói quen cũng chỉ hiện từ đó (quy tắc 7).
   - Bất kỳ thao tác điều khiển nào trong lúc đang tự phát (kể cả phần phát lại từ
     `finished`) đều **tạm dừng** phiên tại khung hiện tại rồi thực hiện thao tác đó.
     Tab bị ẩn cũng tạm dừng như vậy (Edge Cases).
   - `start_pause_ms` áp mỗi khi phát bắt đầu **từ khung 0** (lần mở phiên, "phát lại",
     hoặc "tua về khung 0" rồi phát), không áp khi bấm **Phát** để phát tiếp giữa chừng.
6. **Tô sáng nguyên nhân.** Mỗi khung mang tập tô sáng theo **vai trò ngữ nghĩa**,
   không mang mã màu (Bàn cờ quyết màu và hình dạng theo Visual Identity Anchor):

   | Kiểu | Ô được tô | Vai trò |
   |---|---|---|
   | `punishment` | ô đi và ô đến của `r` (quân ăn, quân bị ăn); với dòng tác giả: của nước trừng phạt đầu tiên | `threat` |
   | `missed-opportunity` | ô đi và ô đến của nước bị bỏ lỡ; với chiếu hết: của **mọi** nước chiếu hết bị bỏ lỡ | `safe` |
   | cả hai | ô đi và ô đến của `m` ("nước bạn đã đi") | trung tính |

   - Tô sáng của một nước hiện từ khung sau nước đó; khung 0 chỉ có dấu của `m`.
   - Tác giả có thể thêm chú thích theo vai trò `threat` / `safe` / `idea` của Giáo
     trình vào `refutation`. Chú thích của tác giả **được cộng thêm**, không thay tô
     sáng tự suy ra.
   - Cách gán vai trò ở bảng trên là **tạm** cho tới khi có GDD Bàn cờ.
7. **Câu hỏi gợi mở và thói quen có tên (Pillar 4).** Khi tới khung cuối lần đầu (mốc
   ở quy tắc 5), hệ hiện **một câu hỏi** và **một thói quen** theo bảng do hệ này sở hữu, nằm trong file
   dữ liệu và chỉ chứa khóa i18n:

   | Loại chính | Khóa câu hỏi | Khóa thói quen | Ý của câu hỏi (không phải chữ hiển thị) |
   |---|---|---|---|
   | `hanging-piece` | `replay.question.hanging-piece` | `habit.opponent-wants` ("Đối thủ muốn gì?") | hướng người học nhìn đối thủ định làm gì sau nước vừa đi |
   | `missed-capture` | `replay.question.missed-capture` | `habit.check-capture-threat` ("Chiếu – Bắt – Đe dọa") | hướng người học rà các quân đối thủ có thể ăn |
   | `missed-mate-in-1` | `replay.question.missed-mate` | `habit.check-capture-threat` | hướng người học rà các nước chiếu |

   - Câu hỏi và thói quen **không bao giờ chứa đáp án**. Câu hỏi chỉ là lời nhắc:
     **không có ô trả lời, không chấm điểm** (MVP). Câu hỏi đã hiện thì **giữ nguyên**
     tới hết phiên, kể cả khi người học tua hay phát lại.
   - Nguồn `exercise` dùng **khóa gợi ý thói quen của chính bài tập** (Giáo trình, quy
     tắc 6) thay cho bảng này; bài tập không có khóa nào thì **không hiện gì**.
   - Mọi khóa i18n phải tồn tại, kiểm tra lúc build.
8. **Kết thúc phiên: hệ chỉ báo, không lùi nước thật.** Hệ trả cho hệ gọi một sự kiện:
   - `retry-requested`: người học chọn "Thử lại", kèm `source`, `m`, `fen`, `moves`.
     Đưa người học về vị trí đó hay không là việc của hệ gọi (Trình chạy bài học với
     `exercise`; Đấu với AI với `coached-move`, Open Questions 6 của Phát hiện lỗi).
   - `dismissed`: phiên kết thúc mà không do hệ gọi hủy và không phải "Thử lại". Lý do
     (`reason`): `learner` (người học chọn "Xong" hoặc đóng), `nothing-to-show` (Core
     Rules 4, 10; không khung nào được phát) hoặc `unavailable` (engine hỏng, kết quả
     engine không dùng được, hoặc `incomplete-result`; Edge Cases).
   - `cancelled`: hệ gọi hủy (ván kết thúc, lùi nước, đổi màn hình; `reason = caller`),
     hoặc phiên bị thay bởi phiên mới (`reason = superseded`).
   - `retry-requested` có `reason = learner`.
   - **Mọi sự kiện kết thúc** kèm: `reason` (như trên) và `shown` (đúng nếu đã phát ít
     nhất một khung ngoài khung 0, sai nếu chưa), để hệ gọi biết người học đã thấy gì mà
     quyết định có hiện phản hồi sai bình thường của nó hay không. Kèm cả `themes` của
     kết quả (nếu có) để hệ gọi dẫn về bài học (Pillar 2). Hệ này **không** tự tra Giáo
     trình.
   - Yêu cầu bị **từ chối** ở Core Rules 2 (`not-a-mistake`, `not-allowed-in-real-play`,
     `invalid-request`) **không** tạo phiên và không có sự kiện kết thúc: đó là lỗi trả
     về ngay cho hệ gọi, trạng thái ở lại `idle`.
9. **Chỉ một đường dùng engine.** Chỉ nguồn `exercise` **không có `refutation`** cần
   engine: hệ gửi Stockfish một `analyse` k = 1 trên vị trí **sau** `m`, owner
   `consequence-replay`, kèm `moves`, độ sâu và giới hạn thời gian mặc định. Owner
   riêng để không hủy yêu cầu của Phát hiện lỗi và ngược lại (Stockfish Core Rule 8).
   - Hệ chờ ở `preparing`; hệ gọi hủy thì hệ hủy yêu cầu.
   - Chỉ dùng kết quả có điểm và độ sâu đạt ≥ `verdict_min_depth` (8, registry). Ngược
     lại coi như `unavailable`.
   - `coached-move` và `post-game` **không bao giờ gọi engine**: mọi dữ liệu đã nằm
     trong kết quả của Phát hiện lỗi.
10. **Hậu quả phải nhìn thấy được (chỉ với dòng do Stockfish chọn).** Với `exercise`
    không có `refutation`, nước tốt nhất của đối thủ có thể là nước êm (không bắt quân,
    không chiếu hết), khi đó không có gì để "cho thấy". Hệ chỉ diễn ra khi dòng thỏa
    `consequence_visible` (Formulas F2). Nếu không, phiên vào `nothing-to-show`: không
    diễn ra gì, Trình chạy bài học vẫn hiện phản hồi sai bình thường. Dòng của tác giả
    (`refutation`) **luôn** được diễn ra, không kiểm tra.
11. **Một phiên một lúc.** Yêu cầu mới khi đang có phiên kết thúc phiên cũ bằng
    `cancelled` (lý do `superseded`) rồi bắt đầu phiên mới.
12. **Không hiện điểm engine, không trừ điểm.** Hệ không hiển thị `cp`, `mate` hay
    `loss` cho người học và không tạo điểm phạt (concept: giọng nhẹ; tránh "nước tốt
    nhất không giải thích"). Điểm vẫn nằm trong dữ liệu của Phát hiện lỗi cho Nhật ký
    lỗi.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `idle` | Không có phiên | `preparing` khi nhận yêu cầu hợp lệ. Yêu cầu bị từ chối: ở lại `idle`, trả lỗi |
| `preparing` | Dựng khung hình; với `exercise` không có `refutation` thì chờ Stockfish | `autoplay` khi có ≥ 1 khung ngoài khung 0; `ended` (`dismissed`, lý do `nothing-to-show`) theo quy tắc 4, 10; `ended` (`dismissed`, lý do `unavailable`) khi engine hỏng hoặc kết quả không dùng được; `ended` (`dismissed`, lý do `learner`, `shown = false`) khi người học "Xong" / đóng trong lúc chờ (hủy yêu cầu engine); `ended` (`cancelled`) khi hệ gọi hủy |
| `autoplay` | Đang tự phát từng khung | `finished` khi tới khung cuối; `paused` khi người học chạm điều khiển hoặc tab bị ẩn; `ended` (`dismissed`, `learner`) khi "Xong" / đóng; `ended` (`cancelled`) |
| `paused` | Dừng tại một khung **trước khi** tới khung cuối lần đầu; người học tự bước | `autoplay` khi bấm **Phát** hoặc "phát lại" (từ khung 0, áp `start_pause_ms`); `finished` khi tới khung cuối bằng tay hoặc "bỏ qua"; `ended` (`dismissed`, `learner`) khi "Xong" / đóng; `ended` (`cancelled`) |
| `finished` | Đã tới khung cuối ít nhất một lần; câu hỏi và thói quen đã hiện. Người học tự do tua, bước, phát lại mà không đổi trạng thái; phần phát lại bị tạm dừng bởi thao tác điều khiển hoặc tab ẩn như `autoplay`, và vẫn ở `finished` | `ended` khi "Xong" (`dismissed`) / "Thử lại" (`retry-requested`) / đóng (`dismissed`), hoặc khi hệ gọi hủy (`cancelled`) |
| `ended` | Đã gửi đúng một sự kiện kết thúc cho hệ gọi (`dismissed`, `retry-requested` hoặc `cancelled`, kèm `reason` và `shown`; Core Rules 8) | `idle` |

*"Phát lại" từ `finished` chạy lại phần tự phát từ khung 0 ngay trong trạng thái
`finished` (câu hỏi vẫn hiện).*

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Luật cờ | ra và vào | Ra: FEN và nước để dựng khung trên bản sao. Vào: nước hợp lệ hay không, quân bị ăn, cờ chiếu/chiếu hết của từng nước | Luật cờ |
| Tích hợp Stockfish | ra và vào | Ra: `analyse` k = 1, owner `consequence-replay`, kèm `moves` (chỉ `exercise` không có `refutation`). Vào: `r`, PV, độ sâu đạt, `truncated` | Stockfish |
| Phát hiện chủ đề lỗi | vào | Kết quả của một nước: `primary`, `themes`, `r` kèm PV, `b` kèm PV, danh sách nước chiếu hết bị bỏ lỡ | Phát hiện chủ đề lỗi |
| Giáo trình | vào | `refutations`, chú thích theo vai trò, khóa gợi ý thói quen của bài tập | Giáo trình |
| Bàn cờ tương tác *(chưa có GDD)* | ra | Khung hình (FEN) và tập tô sáng theo vai trò ngữ nghĩa, dấu nước `m` | Bàn cờ |
| Trình chạy bài học *(chưa có GDD)* | vào và ra | Vào: yêu cầu `exercise`. Ra: `dismissed`, `retry-requested`, `cancelled` | Hệ này |
| Đấu với AI *(chưa có GDD)* | vào và ra | Vào: yêu cầu `coached-move` kèm `gameMode` (bắt buộc, Core Rules 1); khi nào mở phiên do Đấu với AI quyết. Ra: sự kiện kết thúc | Hệ này |
| Phân tích sau ván *(chưa có GDD)* | vào và ra | Vào: yêu cầu `post-game` cho từng lỗi. Ra: sự kiện kết thúc, kèm `themes` | Hệ này |
| i18n *(chưa có GDD)* | vào | Chữ cho khóa câu hỏi và thói quen | i18n |

*Giả định tạm cho các hệ chưa có GDD: Bàn cờ vẽ khung và tô sáng theo vai trò; các nút
điều khiển (quy tắc 5) thuộc UI Requirements của hệ này; hệ gọi quyết thời điểm mở
phiên.*

*`game-designer`, `ux-designer`, `ui-programmer`, `art-director`, `technical-artist`
không được tham vấn: Lean mode. Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Dòng diễn ra (`line`)

The replay_line formula is defined as:

```
candidate =
  hanging-piece         : [m, r]  ++ đầu(1, pv_after[1:])
  missed-capture        : [b]     ++ đầu(1, pv_before[1:])
  missed-mate-in-1      : [min_ascii(mates)]
  exercise + refutation : [m]     ++ author_line
  exercise + engine     : [m, pv[0]] ++ đầu(1, pv[1:])

line     = tiền_tố_hợp_lệ( đầu(replay_max_plies, candidate) )
line_len = |line|
```

`đầu(k, L)` lấy tối đa k phần tử đầu của L; `pv[1:]` là PV bỏ phần tử đầu (có thể
rỗng); `tiền_tố_hợp_lệ` là tiền tố dài nhất mà mỗi nước đều hợp lệ trên bản sao (Luật
cờ kiểm).

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `m` | UCI | — | calculated | Nước của người học |
| `r`, `pv_after` | UCI, danh sách | — | calculated (Phát hiện lỗi) | Nước trừng phạt và PV của `P_after`; `pv_after[0] = r` |
| `b`, `pv_before` | UCI, danh sách | — | calculated (Phát hiện lỗi) | Nước tốt nhất và PV của `P_before`; `pv_before[0] = b` |
| `mates` | danh sách UCI | ≥ 1 phần tử | calculated (Phát hiện lỗi) | Các nước chiếu hết bị bỏ lỡ; `min_ascii` chọn chuỗi UCI nhỏ nhất theo thứ tự từ điển ASCII |
| `author_line` | danh sách UCI | 0…n | data file (Giáo trình) | Dòng `refutation` của tác giả, bắt đầu từ vị trí sau `m`. **Rỗng = không có `refutation`** |
| `pv` | danh sách UCI | — | calculated (Stockfish) | PV của `analyse` trên vị trí sau `m`; `pv[0] = r` |
| `replay_max_plies` | int | 3 đến trần hiệu lực (**5** với giá trị mặc định, xem Hằng số) | data file | Trần số nửa nước được phát, đặt là **4** |

**Output Range:** `line_len` từ 1 đến `replay_max_plies`.
- `missed-mate-in-1`: luôn 1.
- `hanging-piece`: 2 hoặc 3.
- `missed-capture`: 1 hoặc 2.
- Dòng của tác giả: tới trần.
- Kiểu `punishment` mà `line_len < 2` (thiếu nước trừng phạt) thì **không diễn ra**,
  vào `nothing-to-show`: chỉ phát `m` thì không phải "hậu quả".

**Example:** `hanging-piece`, `pv_after = [h6g5, d1g4]` → `line = [m, h6g5, d1g4]`,
`line_len = 3`. Nếu `pv_after = [h6g5]` → `line_len = 2`. Dòng tác giả 5 nước,
`replay_max_plies = 4` → `[m]` cùng 3 nước đầu của tác giả.

**Rationale:** độ dài của `hanging-piece` và `missed-capture` trùng đúng chuỗi mà
Phát hiện lỗi dùng để đo Δquân (F4, F5 của GDD đó), nên hậu quả hiện ra chính là điều
đã khiến nước đó bị gọi là lỗi.

### F2. Hậu quả nhìn thấy được (`consequence_visible`)

Chỉ áp cho `exercise + engine` (Core Rules 10). Dòng của tác giả và kết quả của Phát
hiện lỗi đã được lọc ở nơi khác.

The consequence_visible formula is defined as:

`visible = mates(r) ∨ ( isCapture(r) ∧ Δmat([m, r, pv[1]]) ≤ −consequence_material_min )`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `mates(r)` | bool | true/false | calculated (Luật cờ) | `r` chiếu hết người học |
| `isCapture(r)` | bool | true/false | calculated (Luật cờ) | `r` bắt quân |
| `Δmat(seq)` | int | −39…39 | calculated | Thay đổi `material_balance` của người học sau chuỗi `seq`; dùng đúng F3 của `mistake-detection.md` (thiếu `pv[1]` thì đo ở nửa nước cuối có được) |
| `consequence_material_min` | int | 1–9 | data file | Đặt là **1** |

**Output Range:** true hoặc false.
**Examples:**
- `r = h6g5` ăn Mã, người học không ăn lại: `Δmat = −3 ≤ −1` → **true**.
- `m` ăn Mã đối thủ (+3), `r` ăn lại Mã (−3), người học không còn nước ăn:
  `Δmat = 0` → **false** (đổi quân ngang giá, không có gì để "cho thấy").
- `r` chiếu hết → **true**, không cần xét quân.

**Rationale:** khác `hang_material_min` = 3 của Phát hiện lỗi ở chỗ, ở đây việc "nước
này sai" đã do bài tập quyết, nên ngưỡng chỉ trả lời "có gì nhìn thấy được không". Mất
một Tốt ở bậc 1 vẫn là hậu quả đáng cho thấy, nên đặt 1 chứ không phải 3. Giới hạn: F2
không so với nước tốt nhất (không có phân tích `P_before`), nên không phân biệt được
quân *đã* bị treo từ trước (xem Edge Cases).

### F3. Thời gian tự diễn ra (`T_auto`)

The auto_play_time formula is defined as:

`T_auto = start_pause_ms + line_len × ply_delay_ms`

Ràng buộc build: `replay_max_plies × ply_delay_ms + start_pause_ms ≤ auto_play_max_ms`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `start_pause_ms` | int | 0–2000 | data file | Dừng ở khung 0 trước khi nước đầu tiên chuyển động, đặt **600** |
| `ply_delay_ms` | int | 400–2000 | data file | Khoảng cách giữa lúc bắt đầu hai khung liên tiếp (gồm cả chuyển động của quân), đặt **1000** |
| `line_len` | int | 1…`replay_max_plies` | calculated (F1) | Số nửa nước được phát |
| `auto_play_max_ms` | int | 3000–10000 | data file | Trần cho phần tự phát, đặt **6000** |

**Output Range:** thấp nhất 400 ms (`start_pause_ms` = 0, 1 nước, `ply_delay_ms` = 400);
cao nhất bị ràng buộc ≤ `auto_play_max_ms`.
**Example (giá trị mặc định):**

| Trường hợp | `line_len` | `T_auto` |
|---|---|---|
| `hanging-piece` đủ | 3 | 600 + 3000 = 3600 ms |
| `missed-capture` | 2 | 600 + 2000 = 2600 ms |
| `missed-mate-in-1` | 1 | 600 + 1000 = 1600 ms |
| Dòng tác giả chạm trần | 4 | 600 + 4000 = 4600 ms |

**Rationale:** concept yêu cầu nhịp "đủ chậm để thấy", và có rủi ro trẻ nhỏ thấy bị
phạt, nên không để phần tự phát quá dài; người học luôn có thể "bỏ qua". **Các con số
600, 1000, 6000 là ước lượng của tác giả, không có nguồn đo**, hiệu chỉnh khi chơi thử
với học viên nhỏ (Open Questions). `ply_delay_ms` còn phải ≥ thời lượng chuyển động quân
của Bàn cờ, chưa ràng buộc được vì chưa có GDD Bàn cờ.

### Hằng số và ràng buộc

| Tên | Giá trị | Khoảng an toàn | Source | Lý do |
|---|---|---|---|---|
| `replay_max_plies` | 4 | 3 đến `⌊(auto_play_max_ms − start_pause_ms) / ply_delay_ms⌋` (= **5** với mặc định: 5×1000+600 = 5600 ≤ 6000; 6 cho 6600 nên bị cổng build từ chối) | data file | F1: ≥ 3 để không cắt dòng 3 nửa nước của Phát hiện lỗi; trần trên phụ thuộc ba hằng số còn lại qua cổng `auto_play_max_ms` |
| `consequence_material_min` | 1 | 1–9 | data file | F2 |
| `start_pause_ms` | 600 | 0–2000 | data file | F3 |
| `ply_delay_ms` | 1000 | 400–2000 | data file | F3 |
| `auto_play_max_ms` | 6000 | 3000–10000 | data file | F3 |

**Các khoảng an toàn của bốn hằng số nhịp không độc lập**: cổng dưới đây quyết định
giá trị hợp lệ cuối cùng. Đổi một hằng số thì phải kiểm lại cả ba.

File dữ liệu bị từ chối lúc build nếu vi phạm một trong: `replay_max_plies ≥ 3`;
`consequence_material_min ≥ 1`;
`replay_max_plies × ply_delay_ms + start_pause_ms ≤ auto_play_max_ms`.

Ngưỡng `verdict_min_depth` (8) dùng ở Core Rules 9 không định nghĩa lại ở đây (registry,
Phát hiện lỗi). Không có vòng phản hồi dương: hệ chỉ đọc và hiển thị, không đổi độ khó
hay tiến độ.

**Các biên đã chạy:**

| Đầu vào gây vấn đề | Hậu quả | Cách chặn |
|---|---|---|
| `consequence_material_min = 0` | Đổi quân ngang giá (`Δmat = 0 ≤ 0`) cũng bị coi là "hậu quả" | Ràng buộc ≥ 1 |
| `replay_max_plies < 3` | Cắt nước đáp của người học, hoặc cả nước trừng phạt | Ràng buộc ≥ 3 |
| `ply_delay_ms` = 2000, `replay_max_plies` = 8 | `T_auto` tới 18 s | Cổng `auto_play_max_ms` lúc build |
| `author_line` rỗng | `line = [m]`, không có hậu quả | Rỗng được coi là không có `refutation`, đi đường Stockfish |
| `line_len < 2` ở kiểu `punishment` | Chỉ phát nước của chính người học | Vào `nothing-to-show` |

*`systems-designer` không được tham vấn dưới dạng agent: bước chuyên gia của Section D
được áp dụng bằng lens của vai này ở Lean mode.*

## Edge Cases

**Yêu cầu mở phiên**

- **If kết quả của Phát hiện lỗi có `verdict` khác `mistake`, hoặc `hidden = true`,
  hoặc `primary = unclassified`**: từ chối với lỗi `not-a-mistake`, không diễn ra gì
  (Core Rules 2).
- **If `m` không hợp lệ ở `fen`, hoặc thiếu `fen` hay `m`**: từ chối với lỗi
  `invalid-request`. Bài `select-square` không có nước đi nên cũng vào trường hợp này;
  hệ gọi không được mở phiên.
- **If nguồn là `coached-move` mà kết quả thiếu dữ liệu cần dùng** (`hanging-piece`
  không có `r`, `missed-capture` không có `b`, `missed-mate-in-1` có danh sách nước
  chiếu hết rỗng): kết thúc bằng `dismissed` (`reason = unavailable`, `shown = false`)
  và ghi log `incomplete-result`. Phát hiện
  lỗi đảm bảo các trường này khác `null` với từng loại, nên trường hợp này chỉ xảy ra
  khi có lỗi chương trình.
- **If yêu cầu có `gameMode = real-play` hoặc thiếu `gameMode`**: lỗi
  `not-allowed-in-real-play`, kể cả khi hệ gọi đã bỏ qua kiểm tra của nó (Core Rules 2).
- **If `source` và `gameMode` không khớp** (ví dụ `coached-move` với `none`, hoặc
  `exercise` với `coached`): `invalid-request`, không mở phiên (Core Rules 2).
- **If `exercise` không có `refutation` mà FEN là vị trí `free-move`** (không có Vua
  đối thủ, Luật cờ không cho gửi Stockfish, Stockfish Core Rule 3): phiên vào
  `nothing-to-show`, vì không có đối thủ để trừng phạt.

**Dòng diễn ra**

- **If một nước trong dòng không hợp lệ trên bản sao**: dòng bị cắt ngay trước nước đó
  (F1). Nếu kiểu `punishment` còn dưới 2 nửa nước thì `nothing-to-show`.
- **If một nửa nước trong dòng làm ván kết thúc** (chiếu hết, hết nước đi, hòa theo
  luật): nửa nước đó là **khung cuối**, dòng dừng ở đó dù PV còn dài.
- **If nước `r` chiếu hết người học ở nguồn `exercise`**: dòng gồm `m` và `r`,
  `consequence_visible` luôn đúng (F2).
- **If `m` làm hết nước đi của đối thủ** (bẫy hết nước đi): Stockfish trả `no-move`,
  nên không có nước trừng phạt; phiên vào `nothing-to-show`. Phản hồi cho bẫy này là
  việc của Trình chạy bài học (Giáo trình đã khuyên tác giả giải thích bẫy này).
- **If dòng có nước phong cấp**: phát đúng quân phong ghi trong UCI, không hỏi người
  học (hỏi chỉ khi người học tự đi nước).
- **If nước vừa là `hanging-piece` vừa là `missed-capture`**: chỉ diễn ra **loại
  chính** theo thứ tự của Phát hiện lỗi (Core Rules 3). Loại còn lại không diễn ra.
- **If kiểu `missed-mate-in-1` có nhiều nước chiếu hết**: phát nước có chuỗi UCI nhỏ
  nhất theo thứ tự ASCII, tô sáng tất cả (Core Rules 3, F1).

**Điều khiển của người học**

- **If người học chạm điều khiển đúng lúc nước cuối vừa tới**: thao tác được xử lý theo
  thứ tự nhận, không mất thao tác nào; khung cuối tới trước thì thao tác được áp trong
  trạng thái `finished`.
- **If tab bị ẩn khi đang `autoplay`**: chuyển sang `paused` tại khung hiện tại. Khi tab
  hiện lại, hệ **không tự phát tiếp** và không bỏ qua khung nào; người học bấm **Phát**
  để phát tiếp. Lý do: `requestAnimationFrame` dừng khi tab ẩn và khung đầu tiên sau đó có
  khoảng cách thời gian rất lớn (`docs/engine-reference/web/current-best-practices.md`,
  [S]); dừng hẳn tránh phải kẹp khoảng cách đó.
- **If người học tự bước tới khung cuối khi đang `paused`**: chuyển `finished` và hiện
  câu hỏi (Core Rules 7: "tới khung cuối lần đầu").
- **If người học đóng phiên trong `preparing`** (đang chờ Stockfish): hủy yêu cầu
  engine, gửi `dismissed` (`reason = learner`, `shown = false`).
- **If người học phát lại nhiều lần**: không giới hạn, không đổi gì, hệ không ghi nhận
  số lần xem.
- **If người học cố ý đi sai để xem hậu quả**: chấp nhận. Hệ không cho điểm hay tiến
  độ, nên không có gì khai thác được; Kiểm tra thành thạo quyết định nếu tính nước sai
  vào kết quả.

**Engine (chỉ `exercise` không có `refutation`)**

- **If Stockfish báo `engine-unavailable`, `illegal-engine-move` hay `invalid-fen`**:
  kết thúc bằng `dismissed` (`reason = unavailable`, `shown = false`); Trình chạy bài
  học thấy `shown = false` và hiện phản hồi sai bình thường. Hệ **không thử lại**
  (Stockfish Core Rule 9).
- **If kết quả `truncated` có điểm và độ sâu đạt ≥ `verdict_min_depth` (8)**: dùng bình
  thường. Độ sâu < 8 hoặc `score = null`: `unavailable` (Core Rules 9).
- **If engine đang nạp (`loading`) khi phiên cần Stockfish**: yêu cầu xếp hàng cho tới
  khi engine sẵn sàng hoặc thất bại theo Stockfish (tối đa 10 000 ms theo AC 2 của GDD
  đó). Hệ **không đặt timeout riêng**; người học có thể đóng bất kỳ lúc nào. Chờ lâu
  mà không có gì hiện là trải nghiệm tệ, nên giao diện phải có trạng thái chờ (UI
  Requirements).
- **If dòng của Stockfish bắt một quân vốn đã bị treo từ trước `m`** (không do `m` gây
  ra): F2 vẫn đúng và hậu quả vẫn diễn ra, có thể làm người học hiểu sai nhân quả.
  Chấp nhận ở MVP; giảm bằng cách tác giả soạn `refutation` cho các nước sai hay gặp
  (Open Questions).

**Hệ gọi và ván đang chơi**

- **If hệ gọi hủy** (ván kết thúc, lùi nước, đổi màn hình): dừng ngay tại khung hiện
  tại, hủy yêu cầu engine nếu có, gửi `cancelled` (Core Rules 8).
- **If `coached-move` được mở khi bot đã đi hoặc đang nghĩ**: hệ chạy trên bản sao từ
  `P_before`, không phụ thuộc bàn cờ trực tiếp, và **không điều khiển bot hay đồng
  hồ**. Đấu với AI quyết có tạm dừng bot và đồng hồ trong lúc xem hay không (Open
  Questions).
- **If `post-game` có nhiều lỗi trong một ván**: mỗi lỗi một phiên riêng; mở phiên mới
  thay phiên cũ (Core Rules 11). Hệ không tự đi qua danh sách lỗi.

**Nội dung và hiển thị**

- **If khóa i18n của câu hỏi hay thói quen thiếu lúc chạy** (qua được kiểm tra lúc
  build): **không hiện khóa thô**; ẩn câu hỏi và thói quen, ghi log
  `missing-i18n-key`. Phiên vẫn chạy bình thường.
- **If người dùng bật giảm chuyển động của hệ điều hành**: **NOT SOURCEABLE** — hành vi
  theo `prefers-reduced-motion` không có trong `docs/engine-reference/web/`; hệ chưa
  quy định cách xử lý. Ghi vào Open Questions, không đoán.

*`systems-designer` và `ux-designer` không được tham vấn: Lean mode. Xem lại thủ công
trước khi vào production.*

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Luật cờ | **Cứng** | Bản sao ván; áp nước và kiểm tra nước (cả nước trong PV và dòng tác giả); quân bị ăn; cờ chiếu/chiếu hết của từng nước; kết thúc ván; `material_balance` qua Giáo trình để tính `Δmat` | MVP |
| Bàn cờ tương tác *(chưa có GDD)* | **Cứng** | Vẽ khung hình, dấu nước `m`, tô sáng theo vai trò ngữ nghĩa; không có bàn cờ thì không có gì để diễn ra | MVP |
| Phát hiện chủ đề lỗi | **Cứng** cho `coached-move` và `post-game`; không cần cho `exercise` | Kết quả một nước: `primary`, `themes`, `r` kèm PV, `b` kèm PV, danh sách nước chiếu hết bị bỏ lỡ (do hệ gọi chuyển vào). Hệ này không gọi Phát hiện lỗi trực tiếp | MVP |
| Giáo trình & dữ liệu bài học | **Mềm** | `refutations`, chú thích theo vai trò, khóa gợi ý thói quen của bài tập; thiếu `refutation` thì dùng Stockfish, thiếu khóa gợi ý thì không hiện thói quen | MVP |
| Tích hợp Stockfish | **Mềm** | `analyse` k = 1, owner `consequence-replay`, kèm `moves`; chỉ cho `exercise` không có `refutation`. Thiếu engine: nguồn đó vào `unavailable`, hai nguồn còn lại không bị ảnh hưởng | MVP |
| i18n *(chưa có GDD)* | **Mềm** | Chữ cho khóa câu hỏi và thói quen; thiếu khóa lúc chạy thì ẩn câu hỏi, phiên vẫn chạy (Edge Cases) | MVP |

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Trình chạy bài học | **Cứng** | Phiên `exercise`: diễn ra hậu quả khi nước sai; sự kiện `dismissed`, `retry-requested`, `cancelled` | MVP |
| Đấu với AI | **Cứng** (chế độ có thầy kèm) | Phiên `coached-move`: diễn ra hậu quả ngay sau nước bị gọi là lỗi; sự kiện kết thúc | MVP |
| Phân tích sau ván | **Mềm** | Phiên `post-game` cho từng lỗi; vẫn chạy được (danh sách lỗi và liên kết về bài) nếu không có xem hậu quả | MVP |

**Không phụ thuộc trực tiếp:** Âm thanh phản hồi (tiếng đi quân và bắt quân đến từ Bàn
cờ khi phát từng khung); Nhật ký lỗi (hệ này không ghi nhận số lần xem).

**Đã đồng bộ hai chiều (2026-12-03):** `systems-index.md` (#6, #10), `stockfish-integration.md`, `chess-rules.md`, `mistake-detection.md` và `curriculum.md` đã khớp với các dòng ở trên.

## Visual/Audio Requirements

*Chưa có art bible (`design/art/art-bible.md` không tồn tại). Phần này soạn từ Visual
Identity Anchor trong concept (đề xuất, AD-CONCEPT-VISUAL đã bỏ qua ở Lean) và các
Pillar; rà lại khi có art bible.*

Hệ này **không tự vẽ quân, bàn hay hiệu ứng**. Nó quyết *khi nào* và *vai trò ngữ
nghĩa* của từng thứ hiện ra; Bàn cờ vẽ. Nó dùng cùng dữ liệu tô sáng mà Phát hiện lỗi
cung cấp (`mistake-detection.md`, mục Visual/Audio) rồi gán vai trò (Core Rules 6).

**1. Phản hồi hình ảnh cho từng sự kiện:**

| Sự kiện | Hệ yêu cầu Bàn cờ hiện | Vai trò |
|---|---|---|
| Mở phiên, khung 0 | `P_before` và dấu trung tính trên ô đi và ô đến của `m` ("nước bạn đã đi") | trung tính |
| Mỗi nửa nước được phát | Chuyển động quân y như nước thường; **không có hiệu ứng riêng** cho "nước phạt" | — |
| Nước trừng phạt `r` (`punishment`) | Tô sáng ô đi và ô đến của `r`; quân bị ăn rời bàn theo cách bắt quân thường | `threat` |
| Nước bị bỏ lỡ (`b`, hoặc mọi nước chiếu hết bị bỏ lỡ cùng lúc) | Tô sáng ô đi và ô đến | `safe` |
| Khung cuối có chiếu hết | Dấu chiếu hết dùng chung với Bàn cờ (cờ do Luật cờ cung cấp) | — |
| `finished`: hiện câu hỏi và thói quen | Hộp chữ gọn cạnh bàn, **không che bàn cờ** | — |
| `paused` | Khung hiện tại giữ nguyên, có dấu hiệu dừng rõ ràng | — |
| Bước tay một nửa nước | Cùng chuyển động như khi tự phát *(đề xuất, quyết ở GDD Bàn cờ)* | — |
| "Tua về khung 0" | Đổi khung tức thì, không phát ngược *(đề xuất, quyết ở GDD Bàn cờ)* | — |

**2. Ràng buộc về chuyển động và phong cách:**

- **Giọng nhẹ, không "phạt".** Vì rủi ro trẻ nhỏ thấy bị phạt (concept): không rung màn
  hình, không nhấp nháy, không biểu tượng ✗ hay chữ "SAI" lớn, không đổi cả bàn sang
  đỏ. Màu chỉ nằm ở lớp tô sáng.
- **Màu mang nghĩa, luôn kèm hình dạng.** `threat` đỏ, `safe` xanh lá, `idea` xanh dương
  (chỉ dành cho chú thích của tác giả). Hình dạng khác nhau cho từng vai trò để người
  mù màu phân biệt được (AC 43). Hình dạng cụ thể do Bàn cờ quyết.
- **Nhịp theo F3.** Khoảng cách giữa hai khung là `ply_delay_ms`; thời lượng chuyển động
  của một nước ở Bàn cờ **phải ≤ `ply_delay_ms`**, nếu không các khung chồng lên nhau
  (ràng buộc cho GDD Bàn cờ).
- **Giảm chuyển động:** **NOT SOURCEABLE** — `prefers-reduced-motion` không có trong
  `docs/engine-reference/web/`; chưa quy định (Open Questions).

**3. Nguyên tắc của Visual Identity Anchor được áp dụng:**

- **"Rõ trước đẹp sau":** hiệu ứng nào làm khó đọc vị trí quân thì bỏ. Vì thế hộp câu
  hỏi không che bàn.
- **"Màu là ngữ nghĩa":** một màu không mang nghĩa thì trung tính. Vì thế dấu `m` không
  có màu.
- **"Chuyển động kể chuyện":** nước trừng phạt và tua lại có nhịp đủ chậm để thấy;
  animation không giúp hiểu thì nhanh hoặc bỏ.

**Âm thanh:** hệ không phát âm thanh riêng. Tiếng đi quân, bắt quân và chiếu do Bàn cờ
và Âm thanh phản hồi phát theo cờ của từng nước khi từng khung được phát. **Không có âm
báo sai hay thua.**

*Hệ không cần tài sản hình ảnh mới ngoài các dấu tô sáng và dấu `m`, nên chưa có gì cho
`/asset-spec`. `art-director` không được tham vấn dưới dạng agent: bước chuyên gia áp
bằng lens ở Lean mode (phản hồi hình ảnh là trung tâm của hệ này). Xem lại thủ công khi
có art bible.*

## Game Feel

**Cảm giác mong muốn:** "à, ra vậy". Tò mò chứ không bị phạt (Pillar 1; rủi ro trẻ nhỏ
thấy bị phạt trong concept). Trong phiên, người học **không đi quân**: họ chỉ xem và
điều khiển nhịp xem. Vì vậy cảm giác đến từ **nhịp** và **độ phản hồi của các nút điều
khiển**, không có "trọng lượng" hay độ nảy của quân.

| Thành phần | Mục tiêu | Nguồn / trạng thái |
|---|---|---|
| Độ trễ từ lúc mở phiên đến khi hiện khung 0 | ≤ 100 ms với `coached-move`, `post-game` và `exercise` có `refutation`. Với `exercise` dùng Stockfish: tối đa 1600 ms, thường 100–200 ms (độ sâu 14 trên PC, theo `stockfish-integration.md`) | AC 45. **Ước lượng**, chưa đo |
| Dừng mở đầu | `start_pause_ms` = 600 ms ở khung 0, để người học nhận ra vị trí *trước* khi quân chuyển động | F3 |
| Nhịp mỗi nửa nước | `ply_delay_ms` = 1000 ms | F3; "đủ chậm để thấy" kiểm bằng AC 44 |
| Tổng phần tự phát | ≤ `auto_play_max_ms` = 6000 ms; mặc định dài nhất 4600 ms | F3 |
| Phản hồi của thao tác điều khiển (tạm dừng, bước, tua, bỏ qua, phát lại) | ≤ 100 ms | **Ước lượng**, chưa đo, đo ở [Perf] cùng AC 45 |
| Quyền kiểm soát | Người học luôn dừng hoặc bỏ qua được, kể cả khi đang tự phát; không có khóa nút nào trong lúc tự phát | Core Rules 5 |

**Nguyên tắc cảm giác:**

- **Không giống một đoạn phim không bỏ qua được.** Nút "bỏ qua" có ngay từ khung 0. Hậu
  quả đến *sau* nước đi của người học và chỉ đến một lần mỗi phiên, không lặp lại tự
  động.
- **Chờ engine không làm "đứng hình".** Ở bài tập dùng Stockfish, Trình chạy bài học đã
  hiện phản hồi "chưa đúng" từ trước, nên khoảng chờ không phải màn hình trống. Cách
  hiện trạng thái chờ nằm ở UI Requirements.
- **Phiên dài gấp đôi thì hỏng nhịp.** Dòng của tác giả bị chặn bởi `replay_max_plies`
  và cổng `auto_play_max_ms` ở build, để không ai phải xem một chuỗi quá dài.

*`game-designer`, `ux-designer`, `gameplay-programmer` không được tham vấn: Lean mode.
Xem lại thủ công trước khi vào production.*

## UI Requirements

Hệ này có giao diện riêng: một **thanh điều khiển**, một **hộp câu hỏi** và một **trạng
thái chờ**. Đây là *một thành phần dùng chung* cho ba hệ gọi (Trình chạy bài học, Đấu
với AI, Phân tích sau ván); bàn cờ vẫn do Bàn cờ vẽ.

1. **Thanh điều khiển.** Các thao tác ở Core Rules 5, mỗi thao tác có **nhãn chữ kèm
   biểu tượng**, không chỉ biểu tượng:
   - tua về khung 0, lùi một nửa nước, phát / tạm dừng, tiến một nửa nước, bỏ qua (tới
     khung cuối);
   - nút **Phát** là chính điều khiển "phát / tạm dừng" ở dòng trên (phát tiếp khi đang
     tạm dừng, tạm dừng khi đang phát);
   - hai nút hành động: **Xong** (khóa `replay.control.done`; có ở mọi trạng thái đang
     chạy, gửi `dismissed` với `reason = learner`) và **Thử lại** (chỉ từ `finished`, và chỉ khi `allowRetry`; Core Rules 5).
2. **Chỉ báo vị trí:** "Nước *k*/*n*" (khung hiện tại trên tổng số khung ngoài khung 0),
   để người học biết mình đang ở đâu trong chuỗi, cùng tinh thần "Bài 3/7" của Giáo
   trình (Pillar 3).
3. **Hộp câu hỏi và thói quen**, chỉ hiện từ `finished`:
   - Tên thói quen nổi bật, câu hỏi bên dưới.
   - **Không có ô nhập, không có nút chấm điểm** (Core Rules 7).
   - Đặt cạnh bàn, **không che bàn cờ** (Visual/Audio).
4. **Trạng thái chờ (`preparing`)**, chỉ khi bài tập cần Stockfish:
   - Nếu chưa có khung 0 sau **300 ms** thì hiện chỉ báo chờ kèm nút đóng (đóng →
     `dismissed`, Edge Cases). *300 ms là ước lượng, chưa đo*; dưới ngưỡng đó không hiện
     gì để tránh chớp.
   - Chờ có thể kéo dài tới 10 s khi engine đang nạp (Edge Cases), nên chỉ báo phải có
     nút đóng.
5. **Khi `nothing-to-show` hoặc `unavailable`:** hệ **không hiện thông báo lỗi kỹ
   thuật**. Nó gửi `dismissed` kèm `reason` và `shown = false` (Core Rules 8); hệ gọi
   hiện phản hồi sai bình thường của mình.
6. **Chữ hiển thị là khóa i18n**, không nằm trong hệ này: nhãn nút (`replay.control.*`),
   chỉ báo vị trí (`replay.progress`), cùng khóa câu hỏi và thói quen. Chừa chỗ cho chữ
   dài hơn khi dịch.
7. **Khả năng tiếp cận:** mọi thao tác dùng được bằng cả bàn phím và cảm ứng; không có
   thông tin nào chỉ nằm ở màu (vai trò tô sáng kèm hình dạng, Visual/Audio). Phím cụ
   thể và kích thước vùng chạm do UX spec quy định; **chưa có nguồn** cho kích thước
   vùng chạm trong `docs/engine-reference/web/` và chưa có
   `design/accessibility-requirements.md`.

*`ux-designer` và `ui-programmer` không được tham vấn: Lean mode. Xem lại thủ công
trước khi vào production.*

## Cross-References

| Tài liệu | Phần được dẫn | Dùng ở |
|---|---|---|
| `design/gdd/game-concept.md` | Pillar 1, 4, 5; Visual Identity Anchor ("Rõ trước đẹp sau", "Màu là ngữ nghĩa", "Chuyển động kể chuyện", triết lý màu); Core Mechanics 1; Design Risks (trẻ nhỏ thấy bị phạt) | Overview; Core Rules 2, 7, 12; Visual/Audio; AC 42–44 |
| `design/gdd/systems-index.md` | Dòng #6 (mô tả, phụ thuộc), dòng #10; High-Risk Systems (Xem hậu quả: trẻ nhỏ thấy bị phạt) | Dependencies; Game Feel; AC 44 |
| `design/gdd/chess-rules.md` | Core Rules 2–5 (áp nước, truy vấn, bản sao, kết thúc ván); Core Rules 10–12 (`free-move`, FEN không có Vua đối thủ) | Core Rules 4; Edge Cases; AC 13, 37 |
| `design/gdd/stockfish-integration.md` | Core Rules 2, 4, 5 (hợp đồng, `analyse`, ngân sách tìm, `truncated`); 8 (hàng đợi và owner); 9 (kiểm tra lại nước trả về); 10 (`no-move`); AC 2 (hết thời gian nạp 10 000 ms); Core Rule 3 (không gửi FEN `free-move`) | Core Rules 9; Edge Cases; AC 31, 34, 35, 37 |
| `design/gdd/mistake-detection.md` | Core Rules 4–8 (loại lỗi, `primary`, `unclassified`, bảng chủ đề, kết quả một nước và các trường `null`, `hidden`); Core Rule 11 (đấu thật); F3 (`Δmat`); mục Visual/Audio (dữ liệu tô sáng); Open Questions 6 (lùi nước thật) | Core Rules 1–3, 6, 8; F1, F2; AC 1, 5–9, 40 |
| `design/gdd/curriculum.md` | Core Rules 6–7 (khóa gợi ý thói quen, `refutations` của bài `find-move`); mục Visual/Audio (vai trò `threat`/`safe`/`idea`); Edge Cases "Trong lúc làm bài tập" (nước sai, bẫy hết nước đi); Formula 1 `material_balance`; Open Questions 5 (định dạng dữ liệu) | Core Rules 3, 6, 7; F1, F2; Edge Cases; AC 10, 23, 26 |
| `design/registry/entities.yaml` | `verdict_min_depth` (8), `hang_material_min` (3, dẫn để đối chiếu với `consequence_material_min`), `material_balance` | Core Rules 9; F2; Hằng số |
| `docs/engine-reference/web/current-best-practices.md` | "Time and the hidden tab": `requestAnimationFrame` dừng khi tab ẩn, khung đầu tiên sau đó có khoảng cách thời gian lớn | Edge Cases (tab bị ẩn); AC 20 |

## Acceptance Criteria

Nhãn: **[Unit]** dùng engine và dữ liệu giả, tái lập được; **[Int]** dùng Stockfish
19.0.1 thật; **[Build]** kiểm tra lúc build; **[Visual]** ảnh chụp giữ lại trong
`production/qa/evidence/`; **[Playtest]**; **[Perf]**. Mọi vị trí dưới đây đã chạy trên
chess.js 1.4.0.

| Tên | FEN | Dùng cho |
|---|---|---|
| V1 treo Mã | `4k3/8/7p/8/8/5N2/8/4K3 w - - 0 1` | `m = f3g5`, `r = h6g5`; khung: f1 `4k3/8/7p/6N1/8/8/8/4K3 b - - 1 1`, f2 `4k3/8/8/6p1/8/8/8/4K3 w - - 0 2`, f3 `4k3/8/8/6p1/8/8/3K4/8 b - - 1 2` (sau `e1d2`); `Δmat = −3` |
| V2 hai nước chiếu hết | `7k/8/6K1/8/8/8/8/R2R4 w - - 0 1` | chiếu hết ngay: `a1a8`, `d1d8`; f1 sau `a1a8` là `R6k/8/6K1/8/8/8/8/3R4 b - - 1 1` |
| V3 đổi ngang | `4k3/8/3p4/4n3/8/5N2/8/4K3 w - - 0 1` | `m = f3e5`, `r = d6e5`, `Δmat = 0` |
| V4 bị chiếu hết | `4r1k1/8/8/8/8/8/5PPP/R5K1 w - - 0 1` | `m = a1a2`, `r = e8e1#`; f2 `6k1/8/8/8/8/8/R4PPP/4r1K1 w - - 2 2` |
| V5 hết nước đi | `7k/8/6K1/8/8/8/8/5Q2 w - - 0 1` | `m = f1f7` làm Đen hết nước đi |
| V6 ăn Mã miễn phí | `4k3/8/8/4n3/8/5N2/8/4K3 w - - 0 1` | `b = f3e5`, đáp `e8d8`; f1 `4k3/8/8/4N3/8/8/8/4K3 b - - 0 1`, f2 `3k4/8/8/4N3/8/8/8/4K3 w - - 1 2` |

**Mở phiên (Core Rules 1, 2)**

1. **[Unit]** **GIVEN** kết quả `coached-move` có (a) `verdict = ok`, (b) `unassessed`, (c) `mistake` với `hidden = true`, **WHEN** mở phiên, **THEN** cả ba lần đều lỗi `not-a-mistake`, trạng thái ở lại `idle`, không có khung nào, engine giả nhận 0 yêu cầu.
2. **[Unit]** **GIVEN** yêu cầu có `gameMode = real-play`, hoặc thiếu `gameMode`, **WHEN** mở phiên với nguồn bất kỳ, **THEN** cả hai lần đều lỗi `not-allowed-in-real-play` và engine giả nhận 0 yêu cầu; **GIVEN** ván đó đã kết thúc, **WHEN** mở `post-game` hợp lệ với `gameMode = none`, **THEN** được nhận.
3. **[Unit]** **GIVEN** V1, **WHEN** mở phiên với `m = e8e1` (không hợp lệ), hoặc thiếu `fen`, hoặc bài `select-square` (không có `m`), **THEN** cả ba lần đều `invalid-request`.
4. **[Unit]** **GIVEN** yêu cầu hợp lệ không có `allowRetry`, **WHEN** phiên tới `finished`, **THEN** không có thao tác "Thử lại".
5. **[Unit]** **GIVEN** kết quả `hanging-piece` thiếu `r`, **WHEN** mở phiên, **THEN** gửi `dismissed` với `reason = unavailable`, `shown = false`, và ghi log `incomplete-result`.

**Dòng diễn ra (Core Rules 3, 4; F1)**

6. **[Unit]** **GIVEN** V1, `m = f3g5`, kết quả `hanging-piece` với `pv_after = [h6g5, e1d2]`, **WHEN** mở phiên, **THEN** có đúng 4 khung với FEN f0 (V1), f1, f2, f3 như bảng; `line_len = 3`; kiểu `punishment`.
7. **[Unit]** **GIVEN** như AC 6 nhưng `pv_after = [h6g5]`, **THEN** `line_len = 2` và có 3 khung (f0, f1, f2).
8. **[Unit]** **GIVEN** V6, `m = e1d2`, kết quả `missed-capture` với `b = f3e5`, `pv_before = [f3e5, e8d8]`, **WHEN** mở phiên, **THEN** `line_len = 2`, khung là V6, f1, f2; `m` chỉ được đánh dấu ở khung 0 và **không có khung nào** là vị trí sau `e1d2`.
9. **[Unit]** **GIVEN** V2, `m = d1d2`, `mates = [d1d8, a1a8]` (thứ tự xáo), **WHEN** mở phiên, **THEN** `line = [a1a8]` (nhỏ nhất theo ASCII), 2 khung (f0 và f1 như bảng), f1 đánh dấu chiếu hết; tô sáng có đủ 4 ô a1, a8, d1, d8 vai trò `safe`.
10. **[Unit]** **GIVEN** `exercise` V1, `m = f3g5`, `author_line = [h6g5]`, **WHEN** mở phiên, **THEN** engine giả nhận 0 yêu cầu và `line = [f3g5, h6g5]`; **GIVEN** `author_line = []`, **THEN** có đúng 1 yêu cầu `analyse` (rỗng = không có `refutation`).
11. **[Unit]** **GIVEN** dòng tác giả 5 nước hợp lệ, **WHEN** `replay_max_plies = 4`, **THEN** `line_len = 4` (`m` + 3 nước); **WHEN** `replay_max_plies = 3`, **THEN** `line_len = 3`.
12. **[Unit]** **GIVEN** V1 và dòng `[f3g5, h6g5, e8e1]`, **THEN** dòng bị cắt còn `[f3g5, h6g5]`; **GIVEN** kiểu `punishment` mà nước thứ hai không hợp lệ, **THEN** phiên vào `nothing-to-show` và gửi `dismissed` với `reason = nothing-to-show`, `shown = false`.
13. **[Unit]** **GIVEN** V4, `m = a1a2`, `pv = [e8e1, g1h1]`, **WHEN** mở phiên, **THEN** `line = [a1a2, e8e1]`, khung cuối có FEN f2 của V4 và được đánh dấu chiếu hết.
14. **[Unit]** **GIVEN** một ván hoặc bài tập đang chơi có FEN, lịch sử và bên đi, **WHEN** phiên chạy tới `ended`, **THEN** cả ba **y nguyên** như trước phiên.
15. **[Unit]** **GIVEN** phiên đang ở khung 3, **WHEN** "tua về khung 0", **THEN** hiện FEN khung 0 và engine giả nhận 0 yêu cầu mới.

**Tự phát và điều khiển (Core Rule 5; F3; Edge Cases)**

16. **[Unit]** (đồng hồ giả) **GIVEN** hằng số mặc định và V1 (`line_len = 3`), **THEN** khung 1, 2, 3 bắt đầu ở 600, 1600, 2600 ms và trạng thái `finished` vào lúc 3600 ms (= `T_auto`); **GIVEN** `start_pause_ms = 0`, `ply_delay_ms = 400` và V2 (`line_len = 1`), **THEN** `finished` ở 400 ms.
17. **[Unit]** **GIVEN** đang `autoplay` ở khung 1, **WHEN** người học chạm bất kỳ thao tác điều khiển nào, **THEN** phiên `paused` tại khung hiện tại, thao tác được thực hiện, không khung nào tự phát tiếp.
18. **[Unit]** **GIVEN** `paused` ở khung 1 của V1, **WHEN** người học bước tới khung 3 bằng tay, **THEN** `finished` và câu hỏi hiện; **GIVEN** đang `autoplay`, **WHEN** "bỏ qua", **THEN** hiện ngay khung cuối và `finished`.
19. **[Unit]** **GIVEN** `finished` có câu hỏi, **WHEN** "phát lại", **THEN** chạy lại từ khung 0, trạng thái vẫn `finished` và câu hỏi hiện suốt.
20. **[Unit]** (đồng hồ giả) **GIVEN** đang `autoplay` ở khung 2, **WHEN** tab bị ẩn rồi hiện lại sau 60 000 ms, **THEN** phiên ở `paused` đúng khung 2, không tự phát, không bỏ khung nào; **WHEN** người học bấm **Phát**, **THEN** khung 3 hiện sau `ply_delay_ms` và không có sự kiện kết thúc nào được gửi.

**Tô sáng (Core Rule 6)**

21. **[Unit]** **GIVEN** phiên V1 (`punishment`), **THEN** khung 1 chỉ có dấu trung tính của `m` (ô f3, g5); khung 2 có ô h6, g5 vai trò `threat`.
22. **[Unit]** **GIVEN** phiên V6 (`missed-capture`), **THEN** khung 0 có dấu trung tính của `m` (ô e1, d2); khung 1 có ô f3, e5 vai trò `safe`.
23. **[Unit]** **GIVEN** `refutation` có chú thích `idea` ở ô e5, **THEN** khung tương ứng có cả tô sáng `threat` tự suy ra lẫn chú thích `idea` của tác giả (cộng thêm, không thay).
24. **[Unit]** **GIVEN** mọi tô sáng trong AC 21–23, **THEN** dữ liệu chỉ có tên vai trò, không có trường nào chứa mã màu.

**Câu hỏi, thói quen, sự kiện (Core Rules 7, 8)**

25. **[Unit]** **GIVEN** `coached-move` loại chính `hanging-piece` / `missed-capture` / `missed-mate-in-1`, **WHEN** tới `finished` lần đầu, **THEN** hiện lần lượt (`replay.question.hanging-piece`, `habit.opponent-wants`), (`replay.question.missed-capture`, `habit.check-capture-threat`), (`replay.question.missed-mate`, `habit.check-capture-threat`); trong `autoplay` và `paused` chưa hiện gì.
26. **[Unit]** **GIVEN** `exercise` có khóa gợi ý thói quen `k1`, **THEN** hiện `k1` thay cho bảng; **GIVEN** bài không có khóa nào, **THEN** không hiện câu hỏi hay thói quen và phiên vẫn chạy đủ.
27. **[Build]** **GIVEN** bảng câu hỏi/thói quen trỏ tới khóa i18n không tồn tại, **WHEN** chạy build, **THEN** build thất bại và báo khóa đó. **[Unit]** **GIVEN** khóa thiếu lúc chạy, **THEN** không hiện khóa thô, ẩn câu hỏi và thói quen, ghi log `missing-i18n-key`, phiên vẫn chạy.
28. **[Unit]** **GIVEN** `allowRetry = true` và `finished`, **WHEN** "Thử lại", **THEN** gửi `retry-requested` (`reason = learner`, `shown = true`) kèm `source`, `m`, `fen`, `moves`, ván và bài tập không bị đổi; **WHEN** "Xong", **THEN** gửi `dismissed` (`reason = learner`, `shown = true`) kèm `themes` (nếu có); **WHEN** hệ gọi hủy, **THEN** dừng tại khung hiện tại và gửi `cancelled` (`reason = caller`); mỗi lần chỉ gửi đúng một sự kiện, và sau đó hệ về `idle`.
29. **[Unit]** **GIVEN** phiên mở từ kết quả có `S_before`, `S_after`, `loss`, **WHEN** tạo dữ liệu cho Bàn cờ và giao diện, **THEN** không có trường điểm engine (`cp`, `mate`, `loss`) nào trong đó.

**Engine, `consequence_visible`, độ bền (Core Rules 9–11; F2; Edge Cases)**

30. **[Unit]** **GIVEN** nguồn `coached-move` hoặc `post-game`, **WHEN** phiên chạy qua mọi trạng thái, **THEN** engine giả nhận 0 yêu cầu.
31. **[Unit]** **GIVEN** `exercise` V1 không có `refutation`, **WHEN** mở phiên, **THEN** có đúng 1 yêu cầu `analyse`: k = 1, owner `consequence-replay`, vị trí sau `f3g5` kèm `moves`.
32. **[Unit]** **GIVEN** engine giả trả `r = h6g5`, `pv[1] = e1d2` ở V1, **THEN** `visible = true`, phiên `autoplay`; **GIVEN** V3 với `r = d6e5` (`Δmat = 0`), **THEN** `visible = false`, phiên `nothing-to-show`, gửi `dismissed` (`reason = nothing-to-show`, `shown = false`), không phát khung nào; **GIVEN** V4 với `r = e8e1#` (`Δmat = 0`), **THEN** `visible = true`.
33. **[Unit]** **GIVEN** `consequence_material_min = 1`, **WHEN** `Δmat = −1`, **THEN** `visible = true`; **WHEN** `Δmat = 0`, **THEN** `false`. **[Build]** **GIVEN** `consequence_material_min = 0`, **THEN** build thất bại.
34. **[Unit]** **GIVEN** engine trả `engine-unavailable`, **THEN** gửi `dismissed` (`reason = unavailable`, `shown = false`), không phát khung nào, engine giả vẫn chỉ nhận 1 yêu cầu (không thử lại); **GIVEN** kết quả `truncated` có điểm ở độ sâu 8, **THEN** dùng bình thường; ở độ sâu 7 hoặc `score = null`, **THEN** `dismissed` với `reason = unavailable`.
35. **[Unit]** **GIVEN** engine giả đang `loading` và phiên `exercise` đang `preparing`, **WHEN** người học đóng ở 2000 ms, **THEN** yêu cầu engine bị hủy và gửi `dismissed` (`reason = learner`, `shown = false`).
36. **[Unit]** **GIVEN** phiên đang chạy ở khung 2, **WHEN** có yêu cầu hợp lệ mới, **THEN** phiên cũ kết thúc `cancelled` (lý do `superseded`) trước khi khung đầu tiên của phiên mới hiện.
37. **[Unit]** **GIVEN** V5, `exercise` không có `refutation`, `m = f1f7`, engine giả trả `no-move` (hết nước đi), **THEN** `nothing-to-show` và `dismissed` (`reason = nothing-to-show`). **GIVEN** FEN `free-move` `8/8/8/8/8/8/1r6/K7 w - - 0 1` (không có Vua đối thủ) với `m = a1b2` và không có `refutation`, **THEN** `nothing-to-show` và engine giả nhận 0 yêu cầu.

**Ràng buộc dữ liệu (F3, Hằng số)**

38. **[Build]** **GIVEN** `replay_max_plies = 2`, **THEN** build thất bại (< 3); **GIVEN** `replay_max_plies = 8`, `ply_delay_ms = 2000`, `start_pause_ms = 2000` (18 000 > 6000), **THEN** thất bại và báo ba hằng số; **GIVEN** giá trị mặc định (4 × 1000 + 600 = 4600 ≤ 6000), **THEN** build qua; **GIVEN** mặc định nhưng `replay_max_plies = 5` (5600 ≤ 6000), **THEN** build qua; **GIVEN** `replay_max_plies = 6` (6600 > 6000), **THEN** build thất bại.

**Tích hợp, hình ảnh và chất lượng**

39. **[Int]** **GIVEN** Stockfish 19.0.1 thật và `exercise` V1 không có `refutation`, **WHEN** mở phiên với `m = f3g5`, **THEN** `line[1] = h6g5`, `line_len ≥ 2`, `visible = true`.
40. **[Int]** **GIVEN** kết quả thật của Phát hiện chủ đề lỗi cho một nước `hanging-piece`, **WHEN** mở phiên `coached-move`, **THEN** 0 yêu cầu engine mới, `line[1]` bằng `r` của kết quả, `line_len` là 2 hoặc 3.
41. **[Int]** **GIVEN** cùng một yêu cầu, **WHEN** mở hai lần, **THEN** dãy FEN của khung giống hệt nhau và mỗi FEN bằng FEN do Luật cờ tạo khi áp dòng lên ván mới.
42. **[Visual]** **GIVEN** từng loại trong ba kiểu (`hanging-piece`, `missed-capture`, `missed-mate-in-1`), **WHEN** chụp khung 0, khung sau nước đầu tiên và khung cuối, **THEN** ảnh giữ lại trong `production/qa/evidence/` cho thấy: dấu "nước bạn đã đi", tô sáng đúng vai trò, câu hỏi hiện ở khung cuối **không có ô trả lời**, và **không có số điểm engine**. Cần chủ dự án ký duyệt.
43. **[Visual]** **GIVEN** bộ lọc mô phỏng mù màu đỏ-xanh, **THEN** ô `threat` và ô `safe` vẫn phân biệt được bằng hình dạng (Visual Identity Anchor), ảnh giữ lại ở cùng thư mục.
44. **[Playtest]** **GIVEN** ≥ 5 học viên thuộc nhóm nhỏ tuổi nhất của CLB đã xem mỗi kiểu hậu quả một lần, **THEN** ≥ 4 trong 5 người nói được bằng lời của mình điều gì đã xảy ra, và người quan sát ghi lại phản ứng cảm xúc (rủi ro "cảm giác bị phạt" của concept). *(4/5 là ước lượng, hiệu chỉnh sau lần chơi thử đầu.)*
45. **[Perf]** **GIVEN** PC, **WHEN** đo từ lúc mở phiên đến khi khung 0 hiện, **THEN** với `coached-move`, `post-game` và `exercise` có `refutation`: ≤ 100 ms; với `exercise` dùng Stockfish: tối đa 1600 ms (giới hạn 1500 ms của engine cộng 100 ms) *(100 ms là ước lượng, chưa đo)*.

**Thoát sớm và phát lại (Core Rule 5; States and Transitions)**

46. **[Unit]** **GIVEN** phiên đang `autoplay` hoặc `paused`, **WHEN** người học chọn "Xong" hoặc đóng, **THEN** gửi `dismissed` (`reason = learner`) ngay, phiên về `idle`, không có câu hỏi nào hiện, và "Thử lại" không có sẵn trước `finished`; `shown = true` nếu đã phát ít nhất một khung ngoài khung 0, ngược lại `false`. **GIVEN** `paused` ở khung 1, **WHEN** bấm "phát lại", **THEN** phiên về `autoplay` từ khung 0 sau `start_pause_ms`.
47. **[Unit]** (đồng hồ giả) **GIVEN** `finished`, **WHEN** "phát lại" rồi người học chạm một điều khiển (hoặc tab bị ẩn) ở khung 2, **THEN** phần phát lại tạm dừng ở khung 2, trạng thái vẫn `finished`, câu hỏi vẫn hiện; **WHEN** "tua về khung 0" rồi phát, **THEN** khung 1 bắt đầu sau `start_pause_ms` tính từ lúc phát; **WHEN** tiếp tục phát giữa chừng ở khung 2, **THEN** khung 3 hiện sau `ply_delay_ms`, không có `start_pause_ms`.

48. **[Unit]** **GIVEN** các cặp `(source, gameMode)` = (`coached-move`, `none`), (`exercise`, `coached`), (`post-game`, `coached`), **WHEN** mở phiên với dữ liệu hợp lệ, **THEN** cả ba lần đều `invalid-request`, trạng thái ở lại `idle`, engine giả nhận 0 yêu cầu; **GIVEN** (`coached-move`, `coached`), (`exercise`, `none`), (`post-game`, `none`), **THEN** cả ba được nhận.

**Không tự động hóa được** (đã chuyển sang [Playtest] hoặc Open Questions): "nhịp đủ chậm
để thấy" (AC 44); quân đã bị treo từ trước `m` ở bài tập; tạm dừng bot và đồng hồ trong
ván có thầy kèm (thuộc GDD Đấu với AI); `prefers-reduced-motion` (NOT SOURCEABLE).

*`qa-lead` không được tham vấn dưới dạng agent: bước chuyên gia của Section H được áp
dụng bằng lens của vai này ở Lean mode.*

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | Có nên diễn ra cả các loại lỗi khớp khác (`types`), hay chỉ loại chính như hiện nay (Core Rules 3) | Chơi thử MVP | Sau lần chơi thử đầu |
| 2 | Người học có cần trả lời câu hỏi gợi mở (có ô trả lời, có chấm) hay chỉ là lời nhắc như MVP (Core Rules 7) | Chủ dự án, dựa trên chơi thử | Vertical Slice |
| 3 | Xem lại các nước **trước** `P_before` (duyệt cả ván) thuộc hệ nào: hệ này chỉ có khung từ `P_before` | GDD Phân tích sau ván | Khi viết GDD đó |
| 4 | Trong ván có thầy kèm, ai hiện liên kết "học bài về chủ đề này" (Pillar 2): Đấu với AI hay hệ này; hệ này hiện chỉ trả `themes` (Core Rules 8) | GDD Đấu với AI | Khi viết GDD đó |
| 5 | Định dạng dữ liệu `refutation`: bản nháp giả định là dòng nước UCI từ vị trí sau `m`, kèm chú thích theo vai trò (Core Rules 3, F1) | ADR dữ liệu Giáo trình (Open Questions 5 của Giáo trình) | Trước khi code Giáo trình |
| 6 | Hiệu chỉnh nhịp (`start_pause_ms` 600, `ply_delay_ms` 1000, `auto_play_max_ms` 6000, `replay_max_plies` 4) với học viên nhỏ tuổi; ngưỡng 4/5 ở AC 44 | Chơi thử MVP | Khi chơi thử MVP |
| 7 | ~~Chuyển động quân ≤ `ply_delay_ms`; hình dạng của từng vai trò; "tua về khung 0" đổi tức thì hay phát ngược~~ **Đã giải quyết 2026-12-04** (`interactive-board.md`): trượt ≤ `ply_delay_ms` (F2, `view` = 600 ms), hình dạng từng vai trò (Visual/Audio §2), "tua về khung 0" đặt vị trí tức thì (Core Rule 10), bước tay dùng cùng chuyển động. **Còn lại:** cách gán vai trò `threat`/`safe` (bảng ở Core Rules 6) thuộc hệ này, bàn chỉ vẽ vai trò được gửi | Hệ này (gán vai trò) | Khi rà lại sau GDD Bàn cờ |
| 8 | Trong ván có thầy kèm: có tạm dừng bot và đồng hồ khi đang xem hậu quả không; có giới hạn số lần mở phiên mỗi ván để không gián đoạn khi mắc nhiều lỗi liên tiếp không (gắn với Open Questions 6 của Phát hiện lỗi) | GDD Đấu với AI | Khi viết GDD đó |
| 9 | Giảm chuyển động (`prefers-reduced-motion`): **NOT SOURCEABLE** trong `docs/engine-reference/web/`; cần nguồn và chính sách (ví dụ không tự phát, người học bước từng nửa nước) | UX spec (`/ux-design`) | Trước khi khóa MVP |
| 10 | Bài tập có quân đã bị treo từ trước `m` làm dòng Stockfish diễn ra sai nhân quả (Edge Cases): kiểm khi soạn bài, hay thêm phân tích `P_before` (thêm một yêu cầu engine) | Giáo trình / Công cụ soạn bài | Trước khi soạn nội dung MVP |
| 11 | Phím tắt và kích thước vùng chạm: **chưa có nguồn** trong `docs/engine-reference/web/`, chưa có `design/accessibility-requirements.md` | UX spec (`/ux-design`) | Trước khi viết epic UI |
| 12 | Đo thật các ước lượng: độ trễ mở phiên ≤ 100 ms, phản hồi điều khiển ≤ 100 ms, ngưỡng chờ 300 ms (AC 45, UI Requirements) trên máy tính bảng của CLB | Chủ dự án, đo trên máy thật | Trước khi khóa MVP |
| 13 | Hệ có ghi nhận số lần xem hoặc phát lại cho Nhật ký lỗi không (hiện: không, Edge Cases) | GDD Nhật ký lỗi | Khi viết GDD đó |
| 14 | Đấu với AI phải điền `gameMode` đúng (`real-play` / `coached` / `none`) cho mọi yêu cầu; và có tính nước thử lại sau kiểu bỏ lỡ cơ hội (đã thấy đáp án, Core Rules 3) vào kết quả hay không | GDD Đấu với AI, Trình chạy bài học | Khi viết các GDD đó |

*`producer` không được tham vấn: Lean mode.*
