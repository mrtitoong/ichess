# Phân tích sau ván

> **Status**: Approved (review 2026-12-09, lần 2)
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-09
> **Last Verified**: 2026-12-09
> **Implements Pillar**: Pillar 2 — Mọi lỗi có đường về bài học; Pillar 1 — Hậu quả dạy tốt hơn lời nói (xem lại từng lỗi)

## Summary

Phân tích sau ván là màn hình người học mở sau khi một ván với AI kết thúc: các lỗi tìm thấy
trong ván hiện ra gom theo chủ đề, mỗi lỗi có thể xem lại hậu quả, và mỗi chủ đề dẫn thẳng
về bài học sửa lỗi đó (hoặc chỉ hiện tên bài nếu bài còn khóa). Nó biến "tôi vừa thua" thành
"tôi biết nên học gì tiếp", đúng Pillar 2, và chỉ đọc dữ liệu: không gọi engine, không lưu.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Đấu với AI, Phát hiện chủ đề lỗi, Giáo trình, Kiểm tra thành thạo, Luật cờ, Xem hậu quả & tua lại (mềm), Màn hình chính (mềm), i18n (mềm)`

## Overview

Phân tích sau ván là màn hình người học thấy khi một ván với AI đã kết thúc. Nó hiện **các
lỗi Phát hiện lỗi tìm thấy trong ván đó, gom theo chủ đề**, và với mỗi lỗi cho người học hai
lối đi: **xem lại hậu quả của đúng nước ấy** (một phiên `post-game` của Xem hậu quả) và **đi
tới bài học dạy chủ đề đó** (tra từ Giáo trình, theo bậc hiện tại của người học). Đây là chỗ
Pillar 2 "mọi lỗi có đường về bài học" thành hình: người học không chỉ biết mình sai, mà biết
bài nào sửa được nó.

Về dữ liệu, hệ này nhận bản ghi ván từ sự kiện `game-ended` và kết quả quét từ
`scan-finished` của Đấu với AI; chỉ giữ các lỗi **không ẩn** (lỗi `unclassified` thuộc về
Nhật ký lỗi, không hiện ở đây); tra bài qua Giáo trình; hỏi Kiểm tra thành thạo bài đó đã mở
khóa chưa (bài còn khóa chỉ hiện tên chủ đề, tên bài và vị trí trong lộ trình, không mở
được). Hệ **không gọi engine, không tự quyết một nước có sai hay không, và không lưu gì**:
lưu trữ và đo kiểm chứng là việc của Nhật ký lỗi.

Người học cảm nhận một lời nhận xét về chính ván của mình ("lỗi của tôi không bị bỏ sót, và
mỗi lỗi chỉ cho tôi đi đâu tiếp"), không phải một bảng điểm hay một bản án.

## Detailed Design

### Core Rules

1. **Nguồn dữ liệu và bộ nhớ.** Hệ nhận hai sự kiện của Đấu với AI cho mỗi ván: `game-ended`
   (bản ghi: `gameId`, `startFen`, `moves`, `learner`, `level`, `mode`, `result`, `flagged`) và
   `scan-finished` (`gameId`, kết quả quét, `scanComplete`). Hệ giữ `gameId` của bản ghi và
   chỉ nhận `scan-finished` có cùng `gameId` (cross-review 2026-12-08, C-05). Hệ giữ **một**
   phân tích trong bộ nhớ: của ván gần nhất. Sự kiện `game-ended` mới thay thế phân tích cũ. Hệ **không ghi gì xuống
   đĩa** (lưu trữ là việc của Nhật ký lỗi); phân tích mất khi đóng ứng dụng. Danh sách lỗi
   lấy từ kết quả quét của chuỗi nước đã đi, **cộng** các mục `flagged` có `retried = true`
   (lỗi người học đã thử lại trong ván có thầy kèm, không còn trong chuỗi cuối; quy tắc 12).
   Mục `flagged` có `retried = false` không dùng, vì nước đó nằm trong chuỗi cuối và kết quả
   quét đã có nó.
2. **Mở màn hình.** Chỉ khi người học bấm "Xem phân tích" ở màn kết quả ván, hoặc vào lại từ
   Màn hình chính (hỏi `hasAnalysis()` để hiện lối vào; `home-navigation.md` quy tắc 4).
   Chỉ mở được khi đã có `scan-finished` của ván đó (kể cả `scanComplete = false`). Hệ không
   tự mở, không bật lên giữa ván.
3. **Lỗi được liệt kê.** Từ kết quả quét, giữ mục có `verdict = mistake`, `hidden = false`
   và `primary` khác `unclassified`. Bỏ `ok`, `unassessed` và lỗi ẩn. Không hiện điểm đánh
   giá, `loss`, `S_before`, `S_after`, không có "độ chính xác" hay điểm cho cả ván (rủi ro
   "trẻ nhỏ thấy bị phạt" của concept).
4. **Gom theo chủ đề.** Mỗi lỗi thuộc chủ đề ứng với loại `primary` của nó. Một khối cho mỗi
   chủ đề, ghi số lỗi của khối. Thứ tự: khối nhiều lỗi hơn trước; bằng nhau thì khối có nửa
   nước đầu tiên nhỏ hơn trước. Trong khối, lỗi theo nửa nước tăng dần. **Không giới hạn số
   lỗi hiện**: mọi lỗi phải có đường về bài học (Pillar 2). Chủ đề của các loại khớp phụ
   (`types` ngoài `primary`) không tạo khối riêng.
5. **Mỗi dòng lỗi** hiện số nước (lấy từ bộ đếm nước đi trong `P_before`), nước ở dạng SAN
   (Luật cờ đổi từ UCI), tên loại lỗi bằng lời thường (khóa i18n theo `primary`), và nút
   "Xem hậu quả".
6. **Dẫn về bài học (mỗi khối một lần).** Hệ tra Giáo trình bằng (mã chủ đề `T`, bậc `L` lấy
   từ Kiểm tra thành thạo), rồi hỏi Kiểm tra thành thạo `getLessonState` của bài tìm được.
   Tra **mỗi lần màn hình hiện**, không lưu lại, vì người học có thể vừa đạt một bài. Kết
   quả:

   | Tra cứu | Hiện ở khối |
   |---|---|
   | Bài đã mở khóa (mở, sẵn sàng kiểm tra, hoặc đã đạt) | Tên chủ đề, tên bài và nút mở bài ("Học bài này"; bài đã đạt: "Ôn lại") |
   | Bài còn khóa | **Chỉ tên**: tên chủ đề, tên bài, vị trí trong lộ trình; không nút mở bài, không xem trước (Giáo trình Core Rule 5). Nếu `aboveLevel`: "Bạn sẽ học ở bậc N" |
   | "Không có bài" | Chỉ tên chủ đề, không nút |

   Nút mở bài gửi yêu cầu mở bài `lessonId` (nguồn `post-game-analysis`) cho điều hướng
   (Màn hình chính nhận, kiểm tra `canPractice` rồi mở phiên `practice`; `home-navigation.md` quy tắc 10). Màn hình chính trả `opened` hoặc `refused`; `refused` → hiện "Chưa mở được bài này", giữ danh sách (cross-review 2026-12-10, P4-13). Thoát khỏi phiên học về Màn hình chính (quy tắc 10 của Home);
   người học vào lại bằng liên kết "Xem lại ván vừa rồi" và màn hình dựng lại từ phân tích đang
   giữ trong bộ nhớ.
7. **Xem hậu quả.** Nút "Xem hậu quả" mở một phiên `post-game`: `fen` = `P_before`, `m`,
   `result` (nguyên kết quả quét của nước đó, gồm PV), `gameMode = none`,
   `allowRetry = false` (ván đã kết thúc, không có gì để thử lại). `P_before` do hệ dựng bằng
   cách phát lại `moves` từ `startFen` đến trước nửa nước đó trên một bản sao của Luật cờ.
   Trong lúc phiên chạy, danh sách bị khóa. Khi phiên kết thúc, hoặc yêu cầu bị từ chối (lỗi
   `invalid-request`): quay về danh sách, đứng lại ở dòng đó; nếu phiên kết thúc với
   `shown = false` (lý do `nothing-to-show` hoặc `unavailable`) hoặc yêu cầu bị từ chối thì hiện
   một dòng "Không xem lại được nước này" (cross-review 2026-12-10, P2B-02), và nút dẫn về bài học của khối **không bị ảnh hưởng**.
8. **Ghi chú trạng thái quét** (ở đầu danh sách, giọng trung tính, không đỏ):
   - `scanComplete = false` (người học hủy quét): "Mới phân tích x trong n nước của bạn",
     n = số nửa nước người học đã đi.
   - Có kết quả `unassessed`: "y nước chưa phân tích được"; các nước đó **không** được coi
     là lỗi hay là nước tốt.
9. **Không có lỗi để hiện** (không có lỗi nào từ quét và không có dòng "đã sửa", quy tắc 12). Hiện "Không tìm thấy lỗi nào thuộc các chủ đề đã dạy trong ván
   này", **không** nói "ván hoàn hảo" (Phát hiện lỗi chỉ biết ba mẫu và ẩn lỗi
   `unclassified`). Nếu có ghi chú ở quy tắc 8 thì hiện kèm. Người học chưa đi nước nào
   (n = 0): "Chưa có nước nào của bạn để phân tích".
10. **Hệ này không làm:** không gửi yêu cầu cho Stockfish; không gọi `scanGame` hay quét tiếp
    ván đã hủy (MVP: quét một lần, kết quả dở vẫn dùng được); không ghi Nhật ký lỗi (Đấu với
    AI đã giao bản ghi cho Nhật ký); không mở khóa bài.
11. **Văn bản.** Mọi chữ (tên khối, loại lỗi, ghi chú) qua khóa i18n; thiếu khóa thì ẩn chữ,
    không hiện khóa thô.

12. **Lỗi đã sửa** (cross-review 2026-12-08, D-01; Pillar 2). Mỗi mục `flagged` có
    `retried = true` mà `result` thỏa quy tắc 3 (`mistake`, không ẩn, `primary` khác
    `unclassified`) là một dòng **"đã sửa"**:
    - Thuộc khối chủ đề của `primary` như mọi lỗi (quy tắc 4) và được tính vào số lỗi của khối,
      nên khối đó có đường về bài học (quy tắc 6) kể cả khi mọi lỗi của khối đều đã sửa.
    - Dòng ghi số nước, nước ở dạng SAN, tên loại lỗi và nhãn "đã sửa" (i18n), giọng trung tính.
    - Có nút "Xem hậu quả" như quy tắc 7: `P_before` dựng bằng cách phát lại `moves[0..ply)`
      từ `startFen` ("Thử lại" lùi về đúng nửa nước `ply`, nên các nước trước đó trong chuỗi cuối
      không đổi), `result` lấy từ mục `flagged`.
    - **Một dòng cho mỗi nửa nước** (cross-review 2026-12-10, P3-06): các mục `retried = true` cùng `ply` gộp
      thành một dòng "đã sửa sau k lần thử" (k = số mục; k = 1 chỉ ghi "đã sửa"); nút Xem hậu
      quả dùng `result` của mục đầu tiên. Số lỗi của khối đếm theo nửa nước, không theo số lần
      thử. Nhật ký lỗi vẫn nhận đủ mọi mục (`mistake-log.md`).
    - Mục `retried = true` có `m` bằng `moves[ply]` (người học thử lại rồi đi lại đúng nước cũ)
      **không** thành dòng "đã sửa": nước đó nằm trong chuỗi cuối và đã hiện như một lỗi thường
      từ kết quả quét (cross-review 2026-12-10, P2B-01).
13. **Sự kiện tương tác cho Nhật ký lỗi** (cross-review 2026-12-08, C-05). Hệ phát, kèm `gameId`
    của phân tích đang giữ (quy tắc 1):
    - `lesson-link-opened` (`gameId`, `theme`, `lessonId`) khi yêu cầu mở bài của một khối được
      Màn hình chính trả `opened` (quy tắc 6); trả `refused` thì không phát (cross-review 2026-12-10, P4-13);
    - `replay-opened` (`gameId`, `ply`, `m`) khi một phiên "Xem hậu quả" `post-game` **kết thúc
      với `shown = true`** (người học đã thấy hậu quả; quy tắc 7, 12); phiên kết thúc với
      `shown = false` hoặc yêu cầu bị từ chối thì không phát (cross-review 2026-12-10, P2B-02).
    Hai sự kiện chỉ để Nhật ký lỗi ghi `engagement` (`mistake-log.md` quy tắc 6); hệ này không
    chờ phản hồi và không đổi hành vi nếu không ai nhận.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `none` | Chưa có ván nào trong bộ nhớ | `pending` khi `game-ended` đến |
| `pending` | Có bản ghi, quét chưa xong | `ready` khi `scan-finished` đến; `pending` mới (thay thế) khi `game-ended` khác đến |
| `ready` | Có đủ kết quả (hoặc dở), màn hình đóng | `viewing` khi mở (quy tắc 2); `pending` khi ván mới kết thúc |
| `viewing` | Đang hiện danh sách | `replaying` khi bấm "Xem hậu quả"; `ready` khi rời màn hình hoặc mở bài học; `pending` khi `game-ended` của ván khác đến (màn hình đóng; chỉ có thể khi sau này có ván online, Edge Cases) |
| `replaying` | Một phiên `post-game` đang chạy | `viewing` khi phiên kết thúc hoặc không mở được; `ready` nếu rời màn hình (phiên nhận `cancelled`); `pending` khi `game-ended` của ván khác đến (phiên nhận `cancelled`, màn hình đóng) |

### Interactions with Other Systems

| Hệ | Chiều | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Đấu với AI | vào | `game-ended` (bản ghi), `scan-finished` (kết quả quét, `scanComplete`). Không dùng `gameActive` ở MVP vì hệ không bắt đầu quét | Đấu với AI |
| Phát hiện chủ đề lỗi | vào (qua Đấu với AI) | Kết quả từng nước (`primary`, `themes`, `hidden`, `r`/`b` kèm PV, `unassessed`). Không gọi trực tiếp | Phát hiện lỗi |
| Giáo trình | ra | Tra (`T`, `L`) → bài + `aboveLevel`, hoặc "không có bài"; tên chủ đề, tên bài | Giáo trình |
| Kiểm tra thành thạo | ra | `getLessonState`, `L` | Kiểm tra thành thạo |
| Xem hậu quả & tua lại | ra / vào | Ra: yêu cầu `post-game`. Vào: sự kiện kết thúc, lỗi mở phiên | Xem hậu quả |
| Luật cờ | ra | Phát lại `moves` để dựng `P_before` và số nước; đổi UCI sang SAN | Luật cờ |
| Màn hình chính & điều hướng (`home-navigation.md`) | ra / vào | Ra: `hasAnalysis()`; yêu cầu mở bài `lessonId`. Vào: kết quả `opened` / `refused` | Hệ này |
| Nhật ký lỗi (`mistake-log.md`) | ra | `lesson-link-opened` (`gameId`, `theme`, `lessonId`), `replay-opened` (`gameId`, `ply`, `m`) (quy tắc 13; cross-review 2026-12-08, C-05) | Hệ này |
| i18n (`i18n.md`) | ra | Khóa chữ | i18n |

`hasAnalysis()`, yêu cầu mở bài và việc điều hướng trả về đã chốt ở `home-navigation.md` quy
tắc 4, 10 (Open Questions 6).

*`game-designer` và `ux-designer` không được tham vấn — Lean mode. Xem lại thủ công trước
khi vào production.*

## Edge Cases

**Dữ liệu vào**

- **If `scan-finished` đến mà chưa có bản ghi `game-ended` tương ứng**: bỏ qua và ghi log. Đấu
  với AI luôn phát `game-ended` trước (Đấu với AI Core Rule 11), nên đây chỉ là lỗi hợp đồng.
- **If `scan-finished` đến lần thứ hai cho cùng một ván** (xử lý phòng thủ: Đấu với AI phát
  đúng một lần, `ai-opponent.md` Core Rule 11): kết quả mới **thay** kết quả cũ, không gộp.
- **If ván là `aborted` (engine hỏng) và hầu hết kết quả là `unassessed`**: danh sách trống,
  hiện ghi chú "y nước chưa phân tích được" (quy tắc 8–9). Không coi đó là "không có lỗi".
- **If ván là `abandoned` hoặc `resign`**: phân tích dùng các nước đã đi. Không khác ván đã
  kết thúc bình thường.
- **If người học cầm Đen** (bot đi trước): nửa nước chỉ số chẵn là của bot; chỉ nửa nước của
  người học được kiểm tra, nên chỉ số của lỗi luôn lẻ. Số nước hiện lấy từ bộ đếm trong
  `P_before`, không đoán từ chỉ số.
- **If nước cuối cùng của người học kết thúc ván và vẫn bị gọi là lỗi** (ví dụ bỏ lỡ chiếu hết
  rồi làm hòa): liệt kê như mọi lỗi. `P_before` dựng bình thường.
- **If một kết quả quét có `m` khác nước thật ở nửa nước đó** (dữ liệu lệch): bỏ riêng mục đó,
  ghi log, vẫn hiện các lỗi còn lại.
- **If `truncated`**: kết quả hợp lệ, hiện như mọi lỗi, không đánh dấu riêng.

**Dựng và xem hậu quả**

- **If Luật cờ từ chối một nước khi phát lại để dựng `P_before`** (bản ghi hỏng): dòng đó hiện
  "Không dựng lại được vị trí này", nút "Xem hậu quả" bị tắt cho dòng đó. Nút dẫn về bài học
  của khối **vẫn dùng được**.
- **If phiên `post-game` kết thúc với `shown = false`, hoặc không mở được** (`unavailable`,
  `nothing-to-show`, `invalid-request`): về danh sách, hiện "Không xem lại được nước này"
  (quy tắc 7).
- **If người học bấm "Xem hậu quả" liên tiếp thật nhanh**: lần bấm đầu khóa danh sách; các lần
  sau bỏ qua.
- **If người học rời màn hình khi `replaying`**: phiên nhận `cancelled`; trạng thái về
  `ready`; phân tích vẫn nằm trong bộ nhớ.

**Dẫn về bài học**

- **If Giáo trình trả "không có bài" cho một chủ đề**: khối chỉ hiện tên chủ đề, không nút
  (quy tắc 6). Bảng loại lỗi → chủ đề đã được kiểm tra lúc build có bài ở bậc 1, nên chỉ xảy
  ra khi dữ liệu lệch.
- **If mã chủ đề không có trong danh mục của Giáo trình** (không có tên để hiện): các dòng
  lỗi vẫn hiện và vẫn xem hậu quả được; khối không có tiêu đề chủ đề và không có khu dẫn về
  bài. Không bịa tên.
- **If Kiểm tra thành thạo không trả lời được `getLessonState`** (lỗi nội bộ): coi bài là
  khóa: hiện tên, không nút mở. *(Chọn phía an toàn vì Kiểm tra thành thạo sở hữu việc khóa
  bài.)*
- **If bài còn khóa nhưng `aboveLevel = false`** (bài nằm ở bậc ≤ `L` mà vẫn chưa mở, vì mở
  khóa theo bài kế tiếp): hiện tên và vị trí trong lộ trình, **không** có dòng "Bạn sẽ học ở
  bậc N".
- **If bài mở được lúc vẽ nhưng bị từ chối lúc mở** (Màn hình chính trả `refused`, ví dụ vừa đổi phiên bản): hiện "Chưa mở
  được bài này", giữ danh sách.
- **If hai chủ đề trả về cùng một bài**: hai khối, mỗi khối một nút dẫn cùng bài.
- **If người học vừa đạt một bài rồi quay lại màn hình**: tra lại (quy tắc 6) nên nút đổi từ
  "Học bài này" sang "Ôn lại"; `L` mới có thể đổi bài được dẫn tới.

**Trạng thái và bộ nhớ**

- **If `game-ended` mới đến khi đang `viewing` hoặc `replaying`** (chỉ có thể khi sau này có
  ván online): phiên nhận `cancelled`, màn hình đóng, trạng thái `pending` cho ván mới.
- **If tải lại trang hoặc đóng ứng dụng**: phân tích mất; `hasAnalysis()` = false. Dữ liệu
  cho chỉ số kiểm chứng vẫn nằm ở Nhật ký lỗi vì Đấu với AI đã giao `game-ended` cho họ.
- **If cả hai khối có số lỗi bằng nhau**: khối có nửa nước đầu tiên nhỏ hơn trước. Hai khối
  không thể có cùng nửa nước đầu, nên thứ tự luôn xác định.
- **If rất nhiều lỗi** (vd. 20+ lỗi trong một ván): hiện hết, danh sách cuộn; không cắt
  (Pillar 2).
- **If người học muốn phân tích nốt phần chưa quét** (sau khi hủy): MVP không có (quy tắc
  10). Theo dõi ở Open Questions.
- **If người học muốn xem lại ván cũ**: MVP không có; chỉ ván gần nhất. Theo dõi ở Open
  Questions.

**Chiến lược lệch hướng:** phân tích không cho điểm, không mở khóa bài, không ảnh hưởng
thành thạo (quy tắc 10), nên không có gì để "chơi" ở đây.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Đấu với AI | **Cứng** | `game-ended` (bản ghi ván), `scan-finished` (kết quả quét, `scanComplete`). Không có chúng thì không có gì để phân tích | MVP |
| Phát hiện chủ đề lỗi | **Cứng** (qua Đấu với AI) | Cấu trúc kết quả một nước: `verdict`, `hidden`, `primary`, `themes`, `r`/`b` kèm PV. Không gọi trực tiếp | MVP |
| Giáo trình & dữ liệu bài học | **Cứng** | Tra (`T`, `L`) → bài + `aboveLevel`; tên chủ đề, tên bài, vị trí trong lộ trình | MVP |
| Kiểm tra thành thạo & mở khóa | **Cứng** | `getLessonState`, `L` | MVP |
| Luật cờ | **Cứng** | Phát lại `moves` để dựng `P_before` và số nước; đổi UCI sang SAN | MVP |
| Xem hậu quả & tua lại | **Mềm** | Phiên `post-game`, sự kiện kết thúc. Thiếu thì danh sách và liên kết bài vẫn chạy, chỉ không có nút "Xem hậu quả" | MVP |
| Màn hình chính & điều hướng (`home-navigation.md`) | **Mềm** | Điều hướng tới bài học; lối vào lại từ `hasAnalysis()`. Thiếu thì chỉ vào được từ màn kết quả ván | MVP |
| i18n | **Mềm** | Khóa chữ; thiếu khóa thì ẩn chữ, không hiện khóa thô | MVP |

**Không phụ thuộc:** Tích hợp Stockfish (hệ không gọi engine) và Lưu trên máy (không ghi,
không đọc).

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Màn hình chính & điều hướng (`home-navigation.md`) | Mềm | `hasAnalysis()` để hiện lối "xem lại ván vừa rồi" | MVP |
| Trình chạy bài học | Mềm | Nhận yêu cầu mở bài từ nguồn `post-game-analysis` (qua điều hướng) | MVP |
| Nhật ký lỗi (`mistake-log.md`) | Mềm | `lesson-link-opened`, `replay-opened` kèm `gameId` (quy tắc 13). Thiếu thì Nhật ký lỗi bỏ phần `engagement` (cross-review 2026-12-08, C-05) | MVP |

Quan hệ ngược đã ghi ở mọi hệ trên; Trình chạy bài học ghi rằng yêu cầu mở bài đi qua Màn
hình chính (`lesson-runner.md` Dependencies, "Không phụ thuộc trực tiếp").

## Visual/Audio Requirements

Màn hình này không vẽ bàn cờ: bàn cờ do phiên `post-game` của Xem hậu quả vẽ khi người học
bấm vào một lỗi. Hệ này chỉ quyết **bố cục chữ và trạng thái**.

| Thành phần | Phải thấy | Không được có |
|---|---|---|
| Đầu màn hình | Thông tin ván (màu, mức, kết quả theo chữ của Đấu với AI); ghi chú quét dở / chưa phân tích được (quy tắc 8) | Điểm, phần trăm chính xác, thanh đánh giá cho cả ván |
| Khối chủ đề | Tên chủ đề, số lỗi, khu dẫn về bài (một lần) | Số lỗi trình bày như điểm trừ |
| Dòng lỗi | Số nước, SAN, tên loại lỗi bằng lời thường, nút "Xem hậu quả" | `loss`, `S_before`, `S_after`, mũi tên hay ảnh bàn cờ thu nhỏ (MVP không có) |
| Bài còn khóa | Biểu tượng khóa **kèm chữ** (không chỉ màu), tên bài, vị trí trong lộ trình | Nút bấm giả như bấm được |
| Ghi chú, trạng thái trống, "Không xem lại được nước này" | Giọng trung tính, màu trung tính | **Màu đỏ**: đỏ dành cho đe dọa và hậu quả (Visual Anchor), và rủi ro "trẻ nhỏ thấy bị phạt" của concept |

Không có âm thanh riêng. Âm thanh trong phiên xem hậu quả do Xem hậu quả và Bàn cờ quyết; **không
có** âm báo khi mở màn hình (`feedback-audio.md` quy tắc 6).

*`art-director` không được tham vấn — Lean mode. Xem lại thủ công trước khi vào production.*

## Game Feel

Màn hình tĩnh, không có thao tác thời gian thực. Các mục tiêu cảm giác:

- **Không chờ:** danh sách hiện đủ ≤ 100 ms sau khi mở (AC 26, ước lượng); quét đã xong từ
  trước nên không có thanh tiến độ ở đây.
- **Một lời nhận xét, không một bản án:** chữ nói về ván ("tìm thấy 3 chủ đề cần xem"), không
  nói về người học; không điểm, không tổng kết thắng/thua của lỗi.
- **Nhịp một-lỗi-một-bước:** bấm vào một lỗi mở ngay phiên xem hậu quả (khung 0 ≤ 100 ms theo
  Xem hậu quả); xong thì về đúng dòng đó, **giữ vị trí cuộn**.
- **Một lối dẫn về bài, không dồn:** mỗi chủ đề chỉ một nút, nằm ở đầu khối; không nhắc lại ở
  từng dòng.
- **Quay lại từ bài học** đi qua Màn hình chính rồi liên kết "Xem lại ván vừa rồi" (hai chạm), vào đúng
  danh sách đã xem, với nút đã cập nhật theo bài vừa học.

## UI Requirements

Màn hình **Phân tích sau ván** gồm: đầu màn hình (thông tin ván, ghi chú), danh sách khối
chủ đề (tiêu đề, số lỗi, khu dẫn bài, các dòng lỗi), trạng thái trống (quy tắc 9) và nút quay
lại. Lối vào: nút "Xem phân tích" ở màn kết quả ván (Đấu với AI) và, nếu Màn hình chính chốt,
lối "xem lại ván vừa rồi".

- **Khóa i18n do hệ này sở hữu** (ví dụ): tên các loại lỗi theo `primary`, chữ nút ("Xem hậu
  quả", "Học bài này", "Ôn lại"), ghi chú quét dở và chưa phân tích được, thông báo trống,
  "Không dựng lại được vị trí này", "Không xem lại được nước này", "Chưa mở được bài này".
  Tên chủ đề và tên bài do Giáo trình sở hữu. Thiếu khóa thì ẩn chữ.
- **Tiếp cận:** chưa có `design/accessibility-requirements.md`; yêu cầu cho màn này (cỡ vùng
  chạm, đọc màn hình, phím tắt) chờ tệp đó.
- **Chưa quyết ở đây:** bố cục chi tiết, kiểu cuộn, hoạt ảnh vào/ra; thuộc UX spec.

**UX flag:** màn hình này có yêu cầu giao diện thật; chạy `/ux-design` cho nó trước khi viết
epic.

## Cross-References

| Tài liệu | Phần được dẫn | Dùng ở |
|---|---|---|
| `design/gdd/game-concept.md` | Pillar 1, 2; so sánh với phân tích ván của Lichess/Chess.com ("lỗi gắn chủ đề và dẫn về bài học, không chỉ điểm đánh giá"); MVP Definition (Phân tích sau ván dẫn lỗi về bài học) | Overview; Core Rules 3–6 |
| `design/gdd/systems-index.md` | Hàng #10 và mô tả hệ | Dependencies |
| `design/gdd/ai-opponent.md` | Core Rules 11–13 (`game-ended`, `scan-finished`, `scanComplete`); Interactions; Dependencies; Open Questions 2–4 | Core Rules 1–2; Dependencies |
| `design/gdd/mistake-detection.md` | Core Rules 7–8 (bảng loại → chủ đề, kết quả một nước, trường `null`), 12 (quét, `unassessedCount`); AC 12 (lỗi ẩn không vào Phân tích sau ván) | Core Rules 3–4, 8 |
| `design/gdd/consequence-replay.md` | Core Rules 1–2 (lược đồ yêu cầu `post-game`, thứ tự kiểm tra), sự kiện kết thúc; Open Questions 3, 15, 20 | Core Rule 7; Open Questions |
| `design/gdd/curriculum.md` | Core Rule 5 (tra chủ đề → bài, `aboveLevel`); Open Questions 10 | Core Rule 6; Open Questions |
| `design/gdd/mastery-check.md` | Core Rules 8–9 (`getLessonState`, `L`); bài khóa chỉ hiện tên | Core Rule 6 |
| `design/gdd/chess-rules.md` | Phát lại nước, đổi UCI sang SAN (Core Rules 4–5, 9) | Core Rules 5, 7 |
| `design/gdd/interactive-board.md` | Open Questions 11 (nút lật bàn) | Open Questions |

## Acceptance Criteria

Mục Formulas không được viết (hệ không định nghĩa quy tắc số học nào cần cân chỉnh), nên các
tiêu chí đến từ Core Rules và Edge Cases. Nhãn: **[Unit]** dùng Đấu với AI, Giáo trình, Kiểm
tra thành thạo, Xem hậu quả và Luật cờ giả; **[Int]** dùng hệ thật; **[Perf]** đo hiệu năng;
**[UI]** ảnh chụp màn hình giữ lại.

**Nhận dữ liệu và mở màn hình (quy tắc 1, 2, 10)**

1. **[Unit]** **GIVEN** trạng thái `none`, **WHEN** `game-ended` đến, **THEN** trạng thái `pending` và `hasAnalysis()` = false; **WHEN** `scan-finished` đến, **THEN** `ready`, `hasAnalysis()` = true, và màn hình **vẫn đóng** (không tự mở).
2. **[Unit]** **GIVEN** `ready` với ván A, **WHEN** `game-ended` của ván B đến, **THEN** phân tích A bị thay, trạng thái `pending`, `hasAnalysis()` = false.
3. **[Unit]** **GIVEN** `pending`, **THEN** không mở được màn hình; **GIVEN** `scan-finished` có `scanComplete = false`, **THEN** mở được.
4. **[Unit]** **GIVEN** mọi trạng thái, **THEN** kho lưu giả nhận 0 lần ghi, Stockfish giả nhận 0 yêu cầu và `scanGame` giả nhận 0 lời gọi.

**Chọn, gom và sắp xếp lỗi (quy tắc 3–5)**

5. **[Unit]** **GIVEN** kết quả quét gồm: 1 `ok`, 1 `unassessed`, 1 `mistake` có `hidden = true`, 1 `mistake` có `primary = unclassified`, 2 `mistake` hợp lệ, **THEN** danh sách có đúng 2 dòng, và dữ liệu đưa lên màn hình không chứa `loss`, `S_before`, `S_after`.
6. **[Unit]** **GIVEN** lỗi ở nửa nước 5 (`defend-piece`), 9 (`capture`), 13 (`capture`), 21 (`defend-piece`), 25 (`checkmate-basic`), **THEN** ba khối theo thứ tự `defend-piece` (2 lỗi, nửa nước đầu 5), `capture` (2 lỗi, đầu 9), `checkmate-basic` (1 lỗi); trong khối, lỗi theo nửa nước tăng dần. **GIVEN** một khối 3 lỗi bắt đầu ở nửa nước 40 và một khối 1 lỗi bắt đầu ở nửa nước 3, **THEN** khối 3 lỗi đứng trước.
7. **[Unit]** **GIVEN** 25 lỗi hợp lệ, **THEN** hiện đủ 25 dòng, không cắt.
8. **[Unit]** **GIVEN** một lỗi có `types = [hanging-piece, missed-capture]`, `primary = hanging-piece`, **THEN** nó chỉ nằm trong khối `defend-piece`, không có khối `capture` nào được tạo vì nó.
9. **[Unit]** **GIVEN** người học cầm Trắng, `moves` = [e2e4, e7e5, g1f3, b8c6, f1c4, g8f6, f3g5], lỗi ở nửa nước 6, **THEN** dòng hiện "Nước 4" và SAN `Ng5`. **GIVEN** người học cầm Đen và lỗi ở nửa nước 5 (`g8f6`), **THEN** "Nước 3" và `Nf6`.

**Dẫn về bài học (quy tắc 6)**

10. **[Unit]** **GIVEN** Giáo trình và Kiểm tra thành thạo giả, **THEN** mỗi trường hợp cho đúng kết quả: bài mở → nút "Học bài này"; bài đã đạt → nút "Ôn lại"; bài khóa với `aboveLevel = true` → tên chủ đề, tên bài, vị trí, dòng "Bạn sẽ học ở bậc N", không nút; bài khóa với `aboveLevel = false` → như trên nhưng **không** có dòng "bậc N"; "không có bài" → chỉ tên chủ đề; `getLessonState` lỗi → như bài khóa.
11. **[Unit]** **GIVEN** 3 lỗi cùng chủ đề, **THEN** Giáo trình giả nhận đúng 1 lần tra cho chủ đề đó mỗi lần màn hình hiện.
12. **[Unit]** **GIVEN** bài mở, **WHEN** bấm nút, **THEN** đúng một yêu cầu mở bài `lessonId` (nguồn `post-game-analysis`) được gửi và trạng thái là `ready`; **WHEN** quay lại với `getLessonState` đã đổi thành đã đạt, **THEN** danh sách giống cũ nhưng nút là "Ôn lại".

**Xem hậu quả (quy tắc 7)**

13. **[Unit]** **GIVEN** ván ở AC 9, **WHEN** bấm "Xem hậu quả" ở lỗi nửa nước 6, **THEN** yêu cầu gửi đi có `source = post-game`, `fen = r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4`, `m = f3g5`, `gameMode = none`, `allowRetry = false`, và `result` đúng kết quả quét của nước đó.
14. **[Unit]** **GIVEN** phiên đang chạy, **THEN** danh sách khóa và lần bấm thứ hai không tạo yêu cầu thứ hai; **WHEN** `dismissed` (`reason = learner`), **THEN** về `viewing`, đứng ở dòng đó; **WHEN** phiên không mở được hoặc kết thúc với `shown = false`, **THEN** về `viewing`, hiện "Không xem lại được nước này", nút bài học của khối vẫn bật.
15. **[Unit]** **GIVEN** `replaying`, **WHEN** rời màn hình, **THEN** phiên nhận `cancelled`, trạng thái `ready`, phân tích còn nguyên.

**Ghi chú và trường hợp trống (quy tắc 8, 9)**

16. **[Unit]** **GIVEN** `scanComplete = false`, người học đi 20 nước, có 8 kết quả, **THEN** ghi chú "Mới phân tích 8 trong 20 nước của bạn". **GIVEN** 3 kết quả `unassessed`, **THEN** "3 nước chưa phân tích được" và chúng không hiện như lỗi.
17. **[Unit]** **GIVEN** 0 lỗi, không `unassessed`, quét xong, **THEN** hiện "Không tìm thấy lỗi nào thuộc các chủ đề đã dạy trong ván này", và chữ này không chứa từ "hoàn hảo". **GIVEN** 0 lỗi và 5 `unassessed`, **THEN** hiện cả hai thông báo. **GIVEN** n = 0, **THEN** "Chưa có nước nào của bạn để phân tích".

**Dữ liệu lệch và trường hợp biên (Edge Cases)**

18. **[Unit]** **GIVEN** `moves` có một nước bất hợp lệ trước nửa nước của một lỗi, **THEN** dòng đó hiện "Không dựng lại được vị trí này", nút "Xem hậu quả" tắt, nút bài học của khối bật, không lỗi chương trình.
19. **[Unit]** **GIVEN** kết quả có `m` khác `moves[ply]`, **THEN** mục đó bị bỏ và ghi log, các lỗi còn lại vẫn hiện.
20. **[Unit]** **GIVEN** `scan-finished` thứ hai cho cùng ván với kết quả khác (xử lý phòng thủ, luồng thường chỉ có một), **THEN** kết quả mới thay hoàn toàn (không gộp); **GIVEN** `scan-finished` không có bản ghi tương ứng, **THEN** bỏ qua, ghi log, trạng thái không đổi.
21. **[Unit]** **GIVEN** ván `aborted`, 10 nước của người học đều `unassessed`, **THEN** không có khối nào, ghi chú "10 nước chưa phân tích được".
22. **[Unit]** **GIVEN** mã chủ đề không có trong danh mục của Giáo trình, **THEN** các dòng lỗi vẫn hiện và xem hậu quả được, khối không có tiêu đề chủ đề và không có khu dẫn bài.
23. **[Unit]** **GIVEN** thiếu một khóa i18n, **THEN** không có chuỗi khóa thô nào hiện trên màn hình (chữ bị ẩn).

**Tích hợp và chất lượng**

24. **[Int]** **GIVEN** Đấu với AI, Phát hiện lỗi, Giáo trình và Xem hậu quả thật, **WHEN** một ván có thầy kèm kết thúc sau khi người học treo Mã đúng một lần (vị trí từ bộ test của Phát hiện lỗi) và người học mới ở bậc 1, **THEN** `game-ended` rồi `scan-finished` đến, màn hình có một khối `defend-piece` với 1 lỗi và nút "Học bài này" (bài bậc 1), và "Xem hậu quả" mở phiên `post-game` thật hiện khung 0 mà không có yêu cầu nào đến engine.
25. **[Int]** **GIVEN** Kiểm tra thành thạo thật và người học đã đạt bài `defend-piece` bậc 1, **THEN** khối đó hiện "Ôn lại"; **GIVEN** người học mới ở bậc 1 và chủ đề chỉ có bài bậc 2, **THEN** khối hiện tên và dòng "Bạn sẽ học ở bậc 2", không nút.
26. **[Perf]** **GIVEN** 25 lỗi, 3 khối, ván 80 nửa nước, **WHEN** mở màn hình, **THEN** danh sách hiện đủ trong ≤ 100 ms (kể cả dựng `P_before` và SAN) *(ước lượng, chưa đo)*.
27. **[UI]** **GIVEN** các trạng thái: nhiều khối; khối bài mở; khối bài khóa; danh sách trống; ghi chú quét dở; dòng "Không xem lại được nước này", **THEN** có ảnh chụp màn hình giữ lại trong `production/qa/evidence/`, và ghi chú, thông báo trống không dùng màu đỏ (người duyệt xác nhận trên ảnh).
28. **[Unit]** **GIVEN** bản ghi có `flagged` = [{`ply` 3, `m` A, `retried` true, `result` `hanging-piece`}, {`ply` 7, `m` B, `retried` false, …}] và kết quả quét không có lỗi nào, **THEN** màn hình có một khối `defend-piece` với 1 dòng "đã sửa" (nửa nước 3), có dẫn về bài học, **không** hiện "Không tìm thấy lỗi nào…", và mục `retried = false` không tạo dòng. **WHEN** bấm "Xem hậu quả" ở dòng đó, **THEN** phiên `post-game` nhận `fen` = vị trí sau `moves[0..3)` và `result` của mục `flagged`. **GIVEN** ba mục `retried = true` cùng `ply` 5 (cross-review 2026-12-10, P3-06), **THEN** đúng một dòng "đã sửa sau 3 lần thử" ở nửa nước 5 và khối đếm nửa nước đó là 1 lỗi.
29. **[Unit]** (quy tắc 13) **GIVEN** phân tích của ván `gameId` G1 ở `viewing`, **WHEN** bấm nút mở bài của khối `defend-piece` (bài L1) và Màn hình chính trả `opened`, **THEN** phát đúng một `lesson-link-opened` {`gameId` G1, `theme` `defend-piece`, `lessonId` L1}; **WHEN** bấm "Xem hậu quả" ở lỗi nửa nước 6 (`f3g5`) và phiên kết thúc với `shown = true`, **THEN** phát đúng một `replay-opened` {`gameId` G1, `ply` 6, `m` `f3g5`}; **GIVEN** phiên kết thúc với `shown = false`, **THEN** không có `replay-opened` và hiện "Không xem lại được nước này"; **GIVEN** Màn hình chính trả `refused`, **THEN** không có `lesson-link-opened`, hiện "Chưa mở được bài này", danh sách giữ nguyên; **GIVEN** Xem hậu quả giả từ chối yêu cầu, **THEN** không có `replay-opened`. **GIVEN** `scan-finished` mang `gameId` khác G1, **THEN** bỏ qua, ghi log, trạng thái không đổi.
30. **[Unit]** (cross-review 2026-12-10, P2B-01) **GIVEN** `flagged` có mục {`ply` 6, `m` `f3g5`, `retried = true`} và `moves[6]` = `f3g5` (người học thử lại rồi đi lại đúng nước cũ), kết quả quét có nửa nước 6 là `mistake`, **THEN** nửa nước 6 hiện đúng một dòng lỗi thường và không có dòng "đã sửa" nào cho mục đó.

**Câu hỏi chơi thử, không phải tiêu chí:** gom theo chủ đề có đủ rõ cho trẻ nhỏ không; người
học có bấm vào bài học sau khi xem lỗi không (đo ở Nhật ký lỗi); số lỗi nhiều có làm trẻ nhỏ
thấy bị phạt không (Open Questions).

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | Xem lại **ván cũ** (không chỉ ván gần nhất): ai lưu bản ghi và kết quả quét kèm PV, lưu bao lâu; cần cả lối vào từ Nhật ký lỗi | GDD Nhật ký lỗi, Lưu trên máy | Vertical Slice (mở; xem `local-storage.md` OQ 8) |
| 2 | "Phân tích nốt" cho ván bị hủy quét giữa chừng: cần thêm lời gọi `scanGame` và dùng `gameActive` | Chơi thử MVP | Sau lần chơi thử đầu |
| 3 | Phát hiện lỗi cần ghi rõ phần tử của `themes` ứng với `primary` (hệ này lấy chủ đề của `primary`) | Lần rà lại Phát hiện lỗi | Khi rà lại |
| 4 | ~~Có cần nhóm "bạn đã tự sửa" cho các nước đã thử lại? Cần thêm `fen` (`P_before`) vào mục `flagged` của Đấu với AI~~ **Đã trả lời 2026-12-08 (cross-review D-01):** có, dạng dòng "đã sửa" trong khối chủ đề (quy tắc 12); không cần thêm `fen` vì `P_before` dựng lại từ `moves[0..ply)` | Chơi thử MVP | Sau lần chơi thử đầu |
| 5 | Ảnh bàn cờ thu nhỏ cho mỗi dòng lỗi (MVP không có) | UX spec, chơi thử | Vertical Slice |
| 6 | `hasAnalysis()` và yêu cầu mở bài `lessonId` là tạm: Màn hình chính và Trình chạy bài học phải chốt chữ ký và việc điều hướng trả về | GDD Màn hình chính; Trình chạy bài học | **Đã trả lời:** `home-navigation.md` quy tắc 4, 10 (lối vào lại, mở bài qua `canPractice`) |
| 7 | ~~Đồng bộ GDD khác: Luật cờ và Trình chạy bài học ghi quan hệ ngược về hệ này; Đấu với AI bỏ `gameActive` khỏi cột "cần gì" của hệ này ở MVP; hàng #10 của systems-index thêm Luật cờ và i18n~~ | Lần rà lại các GDD đó | **Đã trả lời 2026-12-08 (rà chéo):** Luật cờ và Trình chạy bài học đã ghi; `gameActive` là cờ nội bộ của Đấu với AI; hàng #10 đã có Luật cờ, i18n |
| 8 | Chơi thử: gom theo chủ đề có đủ rõ cho trẻ nhỏ; tỉ lệ bấm vào bài học sau khi xem lỗi (đo ở Nhật ký lỗi); số lỗi nhiều (20+) có làm trẻ thấy bị phạt, có nên thu gọn khối | Chơi thử MVP | Sau lần chơi thử đầu |
| 9 | Yêu cầu tiếp cận cho màn hình (cỡ vùng chạm, đọc màn hình, phím tắt) | `design/accessibility-requirements.md`, UX spec | Trước khi viết epic UI |

**Câu hỏi của hệ khác đã chốt ở GDD này (cần ghi lại ở đó):** Xem hậu quả OQ 3 (MVP chỉ xem
từng lỗi từ `P_before`, không duyệt cả ván), OQ 15 (ở MVP hệ này giữ kết quả quét kèm PV của
ván gần nhất trong bộ nhớ; ván cũ ở OQ 1) và OQ 20 (giữ `fen`, không truyền đối tượng `game`;
chấp nhận cho MVP); Giáo trình OQ 10 (không xem trước bài khóa ở MVP); Bàn cờ OQ 11 (hệ này
không hiện bàn cờ; hướng bàn do Xem hậu quả theo `fen`, không cần nút lật từ đây); Đấu với AI
OQ 4 (liên kết bài học chỉ ở đây; hệ này không gọi `scanGame` nên không cần `gameActive`).
