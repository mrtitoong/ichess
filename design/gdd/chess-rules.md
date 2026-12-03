# Luật cờ

> **Status**: In Review (revised after /design-review 2026-12-02; awaiting re-review)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 5 — Đấu thật là đấu thật (nền cho Pillar 1, 2)

## Summary

Luật cờ là lớp luật FIDE nằm dưới mọi hệ khác, bọc thư viện chess.js. Nó kiểm tra
nước đi, nhận biết chiếu hết và mọi kiểu hòa, phân xử kết quả ván, đọc và ghi
FEN/PGN, và dùng UCI làm ký pháp chung giữa các hệ. Nó cũng có chế độ `free-move`
cho bài tập của Giáo trình. Người học không thấy hệ này, nhưng nếu nó sai thì phát
hiện lỗi, xem hậu quả và ván đấu thật đều sai theo.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `None` (thư viện ngoài: chess.js 1.4.0)

## Overview

**Luật cờ** là lớp luật nằm dưới mọi hệ khác. Nó giữ trạng thái một ván cờ và trả
lời những câu hỏi sau: nước này có hợp lệ không, bên nào đang đi, có đang bị chiếu
không, ván đã kết thúc chưa và kết thúc theo kiểu nào (chiếu hết, hết nước đi, hòa
vì không đủ quân, lặp 3 lần, luật 50 nước). Nó cũng đọc và ghi vị trí dưới dạng
FEN, ván cờ dưới dạng PGN. Các hệ khác (Bàn cờ, Giáo trình, Phát hiện lỗi, Đấu với
AI, Kho bài tập, Đấu online) chỉ làm việc với nó qua FEN và nước đi chuẩn. Không hệ
nào được tự suy luận luật cờ. Hệ này không tự viết phần sinh nước đi mà bọc một thư
viện có sẵn, theo luật FIDE. Ngoài ra nó có thêm một **chế độ bài tập** cho dạng
`free-move` của Giáo trình: cho phép vị trí không có Vua đối thủ và cho người học đi
liên tiếp. Người học không bao giờ thấy trực tiếp hệ này. Họ chỉ thấy hệ quả của
nó: không đi được nước sai luật, và chiếu hết hay hòa luôn được xử đúng. Nếu hệ này
sai thì phát hiện lỗi, xem hậu quả và ván đấu thật (Pillar 5) đều sai theo.

## Detailed Design

### Core Rules

**Ván cờ (chế độ chuẩn)**

1. **Tạo ván.** Một ván gồm: vị trí hiện tại, lịch sử nước đi và **chế độ hòa**
   (`auto` hoặc `fide`). Bên gọi chọn chế độ hòa lúc tạo ván (xem quy tắc 6). Ván
   bắt đầu từ vị trí chuẩn hoặc từ một FEN hợp lệ. FEN hợp lệ phải thỏa: mỗi bên
   đúng 1 Vua; bên không đến lượt không đang bị chiếu; không có Tốt ở hàng 1 hoặc
   hàng 8; quyền nhập thành và ô bắt tốt qua đường khớp với vị trí. FEN sai thì bị
   từ chối kèm lý do, và không tạo ván.
2. **Đi nước.** Hệ nhận nước đi ở dạng UCI. Nước hợp lệ thì được áp dụng, và hệ trả
   về: UCI, SAN, quân bị bắt (nếu có), có chiếu không, có phải nhập thành hay phong
   cấp không. Bàn cờ và Âm thanh dùng các cờ này. Nước không hợp lệ thì bị từ chối
   và **trạng thái không đổi**. Áp dụng đủ mọi luật đi quân của FIDE: nhập thành,
   bắt tốt qua đường, phong cấp thành Hậu, Xe, Tượng hoặc Mã. Nước phong cấp mà
   **không ghi quân phong** là không hợp lệ: Bàn cờ phải hỏi người chơi trước khi
   gửi, không có mặc định ngầm.
3. **Truy vấn** (không làm đổi trạng thái): các nước hợp lệ (cả bàn, hoặc từ một
   ô); bên đến lượt; có đang bị chiếu không; quân trên một ô; một ô có bị bên X tấn
   công không, và những quân nào đang tấn công nó (hiện chưa hệ nào cần; Bàn cờ hoặc
   Xem hậu quả có thể dùng để tô sáng. Phát hiện lỗi không dùng, xem
   `mistake-detection.md` Dependencies).
4. **Bản sao và lùi nước.** Có thể tạo bản sao độc lập của ván để thử nước mà không
   ảnh hưởng ván gốc (Phát hiện lỗi, Xem hậu quả). Lùi nước gỡ nước cuối cùng; lùi
   nhiều lần thì về được bất kỳ nửa nước nào trong lịch sử. Luật cờ cho phép lùi ở
   mọi chế độ. **Chế độ chơi quyết định có cho người chơi lùi hay không** (đấu thật
   thì không, theo Pillar 5).
5. **Kết thúc ván do bàn cờ.** Hệ kiểm tra sau mỗi nước, theo thứ tự sau, dừng ở
   điều kiện đầu tiên khớp:
   1. Chiếu hết: bên vừa đi thắng.
   2. Hết nước đi (bên đến lượt không bị chiếu và không có nước hợp lệ): hòa.
   3. Không đủ quân để chiếu hết: hòa (phạm vi xem Edge Cases).
   4. Lặp vị trí và luật nước đi, theo chế độ hòa (quy tắc 6).
6. **Chế độ hòa.**
   - **`auto`**: vị trí lặp lại 3 lần, hoặc đã 50 nước (100 nửa nước) không có bắt
     quân và không có nước Tốt, thì **tự động hòa**.
   - **`fide`**: lặp 3 lần hoặc 50 nước thì **bên đến lượt có quyền yêu cầu hòa**.
     Hệ báo cờ `drawClaimable`, và hòa chỉ xảy ra khi bên đó yêu cầu. Lặp 5 lần
     hoặc 75 nước (150 nửa nước) thì **tự động hòa**.
   - **Mặc định đã chốt:** mọi ván ở MVP (đấu với AI có thầy kèm hay không) dùng
     `auto`. Từ Alpha, đấu thật, giải đấu và đấu online dùng `fide`. Việc chọn chế
     độ hòa ghi trong GDD của từng chế độ chơi. Luật cờ chỉ thực thi.
7. **Kết quả ván.** Kết quả gồm: người thắng (hoặc hòa) và lý do. Danh sách lý do:
   - **Thắng/thua:** `checkmate`, `resign`, `timeout`.
   - **Hòa:** `stalemate`, `insufficient-material`, `threefold`, `fifty-move`,
     `fivefold`, `seventy-five-move`, `agreement`, `timeout-vs-insufficient`.
   - Xin thua, thỏa thuận hòa, hết giờ và **yêu cầu hòa** (`fide`, quy tắc 6) là
     **sự kiện do bên ngoài gửi vào**: đồng hồ và các nút thuộc về chế độ chơi. Luật
     cờ phân xử và ghi kết quả. Ván kết thúc vì một trong các sự kiện này **không
     lùi nước được**. Chỉ kết quả do bàn cờ (quy tắc 5, gồm hòa tự động
     `fivefold`, `seventy-five-move`) mới lùi được.
   - Sự kiện bên ngoài gửi vào ván không ở `playing` (đã kết thúc, hoặc đang ở
     `exercise`) thì bị từ chối.
   - **Phân xử hết giờ:** bên hết giờ thua, **trừ khi** bên còn giờ không thể chiếu
     hết bằng bất kỳ chuỗi nước hợp lệ nào, khi đó là hòa
     (`timeout-vs-insufficient`). Hệ kiểm tra theo tập rút gọn: (a) bên còn giờ chỉ
     còn Vua; hoặc (b) bên còn giờ chỉ còn Vua cộng 1 Mã hoặc 1 Tượng, và bên hết
     giờ chỉ còn Vua. Các trường hợp khác tính là thua (xem Edge Cases).
   - Ván đã kết thúc thì không nhận thêm nước đi.
8. **Ký pháp.** **UCI là chuẩn trao đổi giữa các hệ**: viết thường, gồm ô đi, ô đến
   và quân phong nếu có (`e2e4`, `e7e8q`). Chuỗi hợp lệ về mặt cú pháp phải khớp
   `^[a-h][1-8][a-h][1-8][qrbn]?$`. Mọi chuỗi khác (sai độ dài, ô không tồn tại,
   quân phong `k` hoặc `p`, nước rỗng `0000`) bị từ chối trước khi hỏi thư viện.
   Nhập thành được ghi bằng nước của Vua (`e1g1`). SAN chỉ dùng để hiển thị và ghi PGN. Luật cờ chuyển đổi hai chiều giữa
   UCI và SAN. Dữ liệu bài học, hash đáp án (Giáo trình) và giao tiếp với Stockfish
   đều dùng UCI.
9. **FEN và PGN.** Xuất được FEN bất cứ lúc nào. Xuất PGN gồm header (Event, Date,
   White, Black, Result) và các nước ở dạng SAN, dùng cho Nhật ký lỗi khi xuất dữ
   liệu. Ván bắt đầu từ FEN khác vị trí chuẩn thì PGN phải có thêm header
   `[SetUp "1"]` và `[FEN "..."]`, để đọc lại ra đúng vị trí đầu. Đọc PGN được hỗ trợ cho các hệ sau này; ở MVP chưa hệ nào dùng.

**Chế độ bài tập `free-move`** (chỉ Giáo trình dùng)

10. **Vị trí.** Không có Vua đối thủ. Vua người học có thể có hoặc không. Quyền nhập
    thành và ô bắt tốt qua đường phải trống (`-`). **Người học là bên có lượt trong
    FEN** (`w` hoặc `b`), "đối thủ" là bên còn lại, và lượt đi luôn thuộc người học. Vì
    chế độ này bỏ qua kiểm tra FEN chuẩn, hệ tự kiểm tra các điều sau thay thế: tối
    đa 1 Vua (của người học); không có Tốt ở hàng 1 hoặc 8; nếu có Vua người học thì
    Vua đó **không bị quân đối thủ tấn công** ở vị trí đầu.
11. **Đi liên tiếp.** Sau mỗi nước của người học, lượt quay lại người học ngay. Quân
    đối thủ đứng yên, chỉ là mục tiêu hoặc vật cản. Nếu có Vua người học, nước làm
    Vua bị quân đối thủ tấn công là không hợp lệ (như luật thường). Nếu không có
    Vua, mọi nước đúng cách đi của quân đều hợp lệ. Được phép phong cấp.
12. **Không có kết thúc ván.** Ở chế độ này hệ **không** kiểm tra chiếu hết, hòa hay
    không đủ quân. Bài tập kết thúc khi đạt mục tiêu hoặc hết `maxMoves`, do Giáo
    trình quyết. Lịch sử trả ra **chỉ gồm nước của người học**.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `playing` | Ván đang diễn ra, có bên đến lượt | `ended` khi gặp kết thúc ván do bàn cờ (quy tắc 5) hoặc sự kiện bên ngoài (quy tắc 7) |
| `ended` | Có kết quả và lý do; không nhận nước đi | `playing` khi lùi nước, **chỉ** áp dụng nếu ván kết thúc do bàn cờ. Ván kết thúc vì xin thua, hết giờ, thỏa thuận hòa hay yêu cầu hòa thì không lùi được |
| `exercise` | Chế độ `free-move`: chỉ người học đi, không có kết thúc ván | Không chuyển sang trạng thái nào. Giáo trình đóng bài tập |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu hợp đồng |
|---|---|---|---|
| Bàn cờ tương tác | vào và ra | Vào: nước UCI (có quân phong). Ra: nước hợp lệ từ một ô, quân trên các ô, trạng thái chiếu, cờ của nước vừa đi | Luật cờ |
| Giáo trình | ra | Kiểm tra FEN và nước đi lúc build; nhận biết chiếu hết, hết nước đi, hòa khi chấm mục tiêu; chế độ `free-move` | Luật cờ (chốt hợp đồng tạm mà Giáo trình đang chờ) |
| Phát hiện chủ đề lỗi | ra | Nước hợp lệ, bản sao để thử nước, có chiếu hết không và loại kết thúc, quân trên bàn, cờ bắt quân của nước | Luật cờ |
| Xem hậu quả & tua lại | ra | Bản sao ván, áp nước và kiểm tra nước trên bản sao, FEN theo từng khung (không lùi nước) | Luật cờ |
| Tích hợp Stockfish | ra và vào | Ra: FEN và `moves` tùy chọn (nước UCI từ lần bắt quân/đi tốt gần nhất), đã được kiểm tra. Vào: nước UCI và PV từ engine, được Luật cờ kiểm tra lại trước khi áp dụng | Luật cờ (định dạng); Stockfish (nội dung) |
| Đấu với AI | vào và ra | Vào: chế độ hòa, sự kiện xin thua, hết giờ, yêu cầu hòa. Ra: kết quả ván, `drawClaimable` | Luật cờ |
| Nhật ký lỗi & đo kiểm chứng | ra | PGN và FEN để xuất dữ liệu | Luật cờ |
| *(Alpha)* Kho bài tập | ra | Kiểm tra FEN và nước UCI của puzzle | Luật cờ |
| *(Alpha)* Đấu online | ra | Cùng bộ luật, chế độ hòa `fide` | Luật cờ |

## Edge Cases

**Kiểm tra FEN và nước đi** (thư viện 1.4.0 không tự làm các mục đánh dấu †, hệ
phải tự kiểm tra; đã thử trực tiếp ngày 2026-12-02)

- **If FEN ghi quyền nhập thành mà Vua hoặc Xe không ở ô gốc** †: từ chối FEN. Lý
  do: nếu giữ quyền đó, sau này hệ sẽ cho nhập thành sai luật.
- **If FEN cho thấy bên không đến lượt đang bị chiếu** †: từ chối FEN. Vị trí này
  không thể xảy ra trong một ván thật.
- **If nước UCI là nước phong cấp nhưng không có quân phong** †: từ chối nước đi.
  Không bao giờ để thư viện tự chọn quân phong.
- **If FEN ghi ô bắt tốt qua đường không khớp vị trí** † (ô đó không trống, không có
  Tốt vừa đi 2 ô phía trước, hoặc không có Tốt của bên đến lượt đứng cạnh): từ chối
  FEN. Đã thử 2026-12-02: thư viện chỉ từ chối ô sai hàng (`e3` khi Trắng đi); nó
  **nhận** ô `e6` dù không có Tốt đen nào vừa đi tới e5, nên lớp bọc phải tự kiểm
  tra phần còn lại.
- **If FEN thiếu trường đếm nửa nước và số nước (chỉ có 4 trường)**: từ chối. Dữ
  liệu bài học và puzzle phải có đủ 6 trường, để FEN đưa vào hash đáp án của Giáo
  trình luôn ở một dạng duy nhất.
- **If nước UCI viết hoa (`E2E4`) hoặc ghi nhập thành theo kiểu Vua ăn Xe
  (`e1h1`)**: từ chối. Chỉ chấp nhận đúng một cách viết (quy tắc 8).
- **If Stockfish trả về một nước không hợp lệ**: Luật cờ từ chối, trạng thái không
  đổi. Tích hợp Stockfish ghi log; với `analyse` thì yêu cầu thất bại, với `play` thì
  lấy ứng viên hợp lệ kế tiếp, không tìm lại (`stockfish-integration.md`, Core Rule 9).

**Kết thúc ván và hòa**

- **If nước đi vừa chiếu hết vừa đạt mốc 50, 75 nước hoặc lặp 5 lần**: chiếu hết
  thắng, vì nó đứng đầu thứ tự kiểm tra ở quy tắc 5 (khớp FIDE 9.6.2).
- **If vị trí là thế chết nhưng không thuộc tập "không đủ quân"** (ví dụ chuỗi Tốt
  khóa chặt, không bên nào phá được): hệ không phát hiện, ván tiếp tục cho tới khi
  hòa do luật nước đi, lặp vị trí hoặc thỏa thuận. Đây là đánh đổi có chủ ý: tự nhận
  biết mọi thế chết thì cần phân tích sâu, mà trường hợp này rất hiếm ở trình độ
  người học. Tập "không đủ quân" gồm: Vua đấu Vua; Vua + 1 Mã hoặc 1 Tượng đấu Vua;
  chỉ còn Vua và các Tượng, tất cả cùng màu ô.
- **If ván ở chế độ `fide` và bên đến lượt yêu cầu hòa khi điều kiện không còn
  đúng** (đối thủ đã đi tiếp làm mất trạng thái lặp): từ chối yêu cầu, ván tiếp
  tục. Chỉ yêu cầu được khi `drawClaimable` đang bật và đang tới lượt mình. **Không
  hỗ trợ** kiểu FIDE "yêu cầu kèm nước định đi" (ghi nước định đi rồi mới yêu cầu
  hòa). Người chơi đi nước đó trước, rồi yêu cầu ở lượt kế tiếp.
- **If bỏ qua `drawClaimable` ở chế độ `fide`**: ván tiếp tục bình thường. Quyền
  yêu cầu chỉ còn khi điều kiện vẫn đúng ở lượt của mình.
- **If hết giờ ở vị trí FIDE xử hòa nhưng nằm ngoài tập kiểm tra rút gọn** (ví dụ
  bên còn giờ có Vua + Tượng, bên hết giờ có Vua + Tượng cùng màu ô): hệ xử thua cho
  bên hết giờ. Đánh đổi đã chấp nhận ở quy tắc 7; xem lại trước khi có đấu online
  xếp hạng (Open Questions).
- **If gửi nước đi sau khi ván đã kết thúc**: từ chối, kèm lý do "ván đã kết thúc".
- **If đổi chế độ hòa giữa ván**: không được phép. Chế độ hòa cố định từ lúc tạo ván.

**Lùi nước**

- **If lùi nước ở vị trí đầu ván** (chưa có nước nào): không làm gì, báo là không
  có nước để lùi.
- **If lùi sau khi ván kết thúc vì chiếu hết, hết nước đi hoặc hòa do bàn cờ**: ván
  quay về `playing`, kết quả bị xóa.
- **If lùi sau khi ván kết thúc vì xin thua, hết giờ, thỏa thuận hòa hoặc yêu cầu
  hòa** (`threefold`, `fifty-move` ở `fide`): từ chối. Những kết quả này là sự
  kiện bên ngoài, không nằm trên bàn cờ nên lùi nước không xóa được chúng (khớp
  Pillar 5: ván thật không rút lại được).
- **If lùi sau khi ván kết thúc vì hòa tự động `fivefold` hoặc `seventy-five-move`**:
  được, vì kết quả do bàn cờ (quy tắc 5). Ván về `playing`.

**Chế độ `free-move`**

- **If vị trí `free-move` có Vua đối thủ**: từ chối. Vị trí có Vua đối thủ thì dùng
  dạng bài tập khác (`find-move`, `play-to-goal`). Giáo trình hiện ghi "được dùng vị
  trí không có Vua đối thủ"; Luật cờ chặt hơn, **bắt buộc** không có.
- **If người học không còn nước hợp lệ nào** (ví dụ chỉ còn một Tốt bị chặn): Luật
  cờ báo "không có nước hợp lệ", không kết thúc gì cả. Giáo trình hoặc Trình chạy
  bài học quyết cách chấm (Open Questions). Lúc build, vị trí bắt đầu phải có ít nhất
  1 nước hợp lệ, nếu không thì build thất bại.
- **If người học ăn hết quân đối thủ**: vẫn hợp lệ, bàn chỉ còn quân người học. Bài
  tập kết thúc theo mục tiêu của Giáo trình.
- **If xuất PGN của bài `free-move`**: từ chối, vì vị trí không có Vua không phải ván
  cờ chuẩn. Chỉ xuất được FEN.
- **If lùi nước trong `free-move`**: gỡ nước cuối của người học. Lịch sử vẫn chỉ gồm
  nước của người học.

## Constants

Hệ này không có công thức. Chỉ có các hằng số luật FIDE dưới đây. Chúng **không
phải tuning knob**: đổi chúng là đổi luật cờ, nên đặt trong code như hằng số có tên
chứ không đưa vào file cân bằng.

| Hằng số | Giá trị | Dùng ở | Nguồn |
|---|---|---|---|
| Lặp vị trí, tự động hòa (`auto`) hoặc được yêu cầu hòa (`fide`) | 3 lần | Quy tắc 6 | FIDE 9.2 |
| Luật 50 nước, tự động hòa (`auto`) hoặc được yêu cầu hòa (`fide`) | 100 nửa nước không bắt quân, không nước Tốt | Quy tắc 6 | FIDE 9.3 |
| Lặp vị trí, tự động hòa ở `fide` | 5 lần | Quy tắc 6 | FIDE 9.6.1 |
| Luật 75 nước, tự động hòa ở `fide` | 150 nửa nước | Quy tắc 6 | FIDE 9.6.2 |

## Dependencies

**Hệ này phụ thuộc vào:** không có hệ nào trong game (Foundation).

**Phụ thuộc bên ngoài:** thư viện luật cờ **chess.js 1.4.0** (BSD-2-Clause, có sẵn
type TypeScript, không có dependency). Đã kiểm tra trên npm registry và mã nguồn
ngày 2026-12-02. Việc chọn thư viện và cách bọc nó sẽ được ghi thành ADR trước khi
code (Open Questions).

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì từ Luật cờ | Tier |
|---|---|---|---|
| Bàn cờ tương tác | **Cứng** | Nước hợp lệ từ một ô, áp dụng nước UCI, trạng thái chiếu, cờ của nước vừa đi | MVP |
| Giáo trình & dữ liệu bài học | **Cứng** | Kiểm tra FEN và nước đi lúc build; nhận biết chiếu hết, hết nước đi, hòa khi chấm mục tiêu; chế độ `free-move` | MVP |
| Phát hiện chủ đề lỗi | **Cứng** | Nước hợp lệ, bản sao để thử nước, có chiếu hết không và loại kết thúc, quân trên bàn, cờ bắt quân của nước (`mistake-detection.md`) | MVP |
| Xem hậu quả & tua lại | **Cứng** | Bản sao ván, áp nước và kiểm tra nước trên bản sao, FEN theo từng khung (không lùi nước) | MVP |
| Tích hợp Stockfish | **Cứng** | Kiểm tra FEN và `moves` trước khi gửi, kiểm tra lại nước và PV engine trả về, danh sách nước hợp lệ, loại kết thúc | MVP |
| Đấu với AI | **Cứng** | Tạo ván với chế độ hòa, kết quả ván, phân xử hết giờ, `drawClaimable` | MVP |
| Nhật ký lỗi & đo kiểm chứng | **Mềm** | Xuất PGN và FEN | MVP |
| Kho bài tập | **Cứng** | Kiểm tra FEN và nước UCI của puzzle | Alpha |
| Đấu online & ghép cặp | **Cứng** | Cùng bộ luật, chế độ hòa `fide` | Alpha |

Âm thanh phản hồi dùng các cờ bắt quân, chiếu, nhập thành, phong cấp, nhưng **lấy
qua Bàn cờ** chứ không đọc trực tiếp, nên không ghi ở đây.

**Kiểm tra hai chiều:** `curriculum.md` đã ghi "Luật cờ — Cứng", khớp với bảng trên.
Các hệ còn lại chưa có GDD; khi viết GDD của chúng thì phải ghi Luật cờ vào phần
Dependencies.

## Visual/Audio Requirements

Hệ này không tự vẽ hay phát âm thanh gì. Nó chỉ cung cấp **cờ của nước đi** (bắt
quân, chiếu, nhập thành, phong cấp) và **kết quả ván kèm lý do**. Bàn cờ tương tác
dùng các cờ này để hiển thị, Âm thanh phản hồi dùng chúng (qua Bàn cờ) để chọn
tiếng. Không có asset nào.

## Game Feel

Người chơi không thao tác trực tiếp với hệ này. Yêu cầu duy nhất ảnh hưởng tới cảm
giác chơi: kiểm tra nước đi và truy vấn **chạy đồng bộ**, trả kết quả ngay trong lần
gọi (không chạy nền như Stockfish). Nhờ vậy Bàn cờ biết nước nào hợp lệ để tô các ô
đi được khi người chơi cầm quân lên, và từ chối nước sai trước khi người chơi thả
quân. Ngân sách thời gian cụ thể nằm ở Open Questions.

## UI Requirements

Hệ này không có màn hình. Nó cung cấp dữ liệu cho giao diện như sau:

- **Mã lý do kết quả** (quy tắc 7): Luật cờ định nghĩa các mã, còn chữ hiển thị là
  khóa i18n dạng `result.reason.<mã>`, do i18n và màn hình kết thúc ván sở hữu.
- **`drawClaimable`**: để chế độ chơi hiện nút "yêu cầu hòa" ở chế độ `fide` (từ
  Alpha).
- **Lý do từ chối FEN hoặc nước đi**: chỉ dành cho tác giả bài học và log khi build.
  Người học **không** thấy thông báo lỗi luật: Bàn cờ đơn giản là không cho thả quân
  vào ô sai luật (UX thuộc Bàn cờ).

Không cần UX flag, vì spec UX thuộc Bàn cờ và các chế độ chơi.

## Cross-References

| GDD | Nội dung tham chiếu | Section ở GDD này |
|---|---|---|
| `curriculum.md` | Hợp đồng `free-move` (Core Rules 7 và 10, Edge Cases, AC 15, Open Question 2): Luật cờ **trả lời** OQ 2, nhưng chặt hơn ở chỗ **bắt buộc** không có Vua đối thủ | Core Rules 10–12, Edge Cases, AC 22–26 |
| `curriculum.md` | Hash đáp án dùng "một ký pháp duy nhất" (Core Rules 11): nay là UCI; FEN bắt buộc đủ 6 trường | Core Rules 8, Edge Cases |
| `curriculum.md` | Kiểm tra lúc build: FEN, nước đi, vị trí đã kết thúc ván (Core Rules 10, Edge Cases) | Core Rules 1–2, AC 25, 28 |
| `game-concept.md` | Technical Considerations: dùng thư viện có sẵn (chess.js), kiểm tra giấy phép; Pillar 5 | Overview, Dependencies |
| `systems-index.md` | Danh sách hệ phụ thuộc; thiếu Xem hậu quả, Tích hợp Stockfish, Nhật ký lỗi | Dependencies |

## Acceptance Criteria

Loại: **[Unit]** Vitest tự động · **[Build]** test cho bước kiểm tra lúc build của
Giáo trình. † = thư viện 1.4.0 không tự làm, lớp bọc phải làm (đã thử ngày
2026-12-02). Không có section Formulas nên các tiêu chí lấy từ Core Rules và Edge
Cases. Mọi vị trí dưới đây đã được chạy thử trên chess.js 1.4.0, **trừ** những tiêu
chí đánh dấu *(chưa chạy)*: thêm sau lần review 2026-12-02, phần logic của lớp bọc
(kiểm tra cú pháp UCI, kiểm tra FEN tự viết) chưa có code để chạy.

**Tạo ván và FEN**

1. **[Unit]** **GIVEN** không truyền FEN, **WHEN** tạo ván, **THEN** ra vị trí chuẩn, Trắng đi trước, có đúng 20 nước hợp lệ, trạng thái `playing`.
2. **[Unit]** † **GIVEN** FEN `4k3/8/8/8/8/8/8/R3K1R1 w KQ - 0 1` (ghi quyền nhập thành cánh Vua nhưng h1 trống), **WHEN** tạo ván, **THEN** bị từ chối kèm lý do về quyền nhập thành, và không có ván nào được tạo.
3. **[Unit]** † **GIVEN** FEN `4k3/8/8/8/8/8/8/4R1K1 w - - 0 1` (Đen đang bị chiếu nhưng tới lượt Trắng), **WHEN** tạo ván, **THEN** bị từ chối.
4. **[Unit]** **GIVEN** lần lượt các FEN: `4k3/8/8/8/8/8/8/8 w - - 0 1` (thiếu Vua Trắng); `4k3/8/8/8/8/8/8/3KK3 w - - 0 1` (2 Vua Trắng); `P3k3/8/8/8/8/8/8/4K3 w - - 0 1` (Tốt ở hàng 8); `4k3/8/8/8/8/8/8/4K3 w - -` (chỉ có 4 trường), **WHEN** tạo ván với từng FEN, **THEN** cả 4 đều bị từ chối, mỗi cái kèm lý do riêng.

**Đi nước**

5. **[Unit]** **GIVEN** vị trí chuẩn, **WHEN** đi `e2e4`, **THEN** nước được nhận, trả về UCI `e2e4`, SAN `e4`, không bắt quân, không chiếu, và tới lượt Đen. **WHEN** đi `e2e5`, **THEN** bị từ chối và FEN trước và sau giống hệt nhau.
6. **[Unit]** † **GIVEN** `4k3/P7/8/8/8/8/8/4K3 w - - 0 1`, **WHEN** đi `a7a8`, **THEN** bị từ chối và FEN không đổi. **WHEN** đi `a7a8q`, **THEN** SAN là `a8=Q+` và có cờ phong cấp. **WHEN** đi `a7a8n` (trên một bản sao), **THEN** SAN là `a8=N` và không chiếu.
7. **[Unit]** **GIVEN** `r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1`, **WHEN** đi `e1g1`, **THEN** SAN là `O-O` và có cờ nhập thành. Hai nước `e1h1` và `E1G1` thì bị từ chối. **GIVEN** `4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2`, **WHEN** đi `e5d6`, **THEN** Tốt đen ở d5 biến mất và quân bị bắt báo là Tốt.

**Truy vấn, bản sao, lùi nước**

8. **[Unit]** **GIVEN** `4k3/8/8/3n4/8/2N2B2/8/4K3 w - - 0 1`, **WHEN** hỏi những quân Trắng nào tấn công d5, **THEN** kết quả đúng bằng {c3, f3}. **WHEN** hỏi quân trên d5, **THEN** là Mã đen. **GIVEN** vị trí chuẩn, **WHEN** hỏi nước hợp lệ từ g1, **THEN** đúng bằng {`g1f3`, `g1h3`}.
9. **[Unit]** **GIVEN** một ván đã đi `e2e4 e7e5`, **WHEN** một bản sao đi `g1f3`, **THEN** FEN của ván gốc không đổi. **WHEN** lùi 2 lần trên ván gốc, **THEN** FEN bằng vị trí chuẩn. **WHEN** lùi thêm lần thứ 3, **THEN** báo "không có nước để lùi" và FEN không đổi.

**Kết thúc ván**

10. **[Unit]** **GIVEN** vị trí chuẩn, **WHEN** đi `f2f3 e7e5 g2g4 d8h4`, **THEN** ván `ended`, Đen thắng, lý do `checkmate`. Nước gửi tiếp theo bị từ chối với lý do "ván đã kết thúc". **WHEN** lùi 1 nước, **THEN** ván trở lại `playing` và kết quả bị xóa.
11. **[Unit]** **GIVEN** `7k/4Q3/6K1/8/8/8/8/8 w - - 0 1`, **WHEN** đi `e7f7`, **THEN** hòa, lý do `stalemate`.
12. **[Unit]** **GIVEN** `4k3/8/8/8/8/8/3q4/4K3 w - - 0 1`, **WHEN** đi `e1d2`, **THEN** hòa, lý do `insufficient-material`. **GIVEN** `4k3/8/8/8/8/8/8/1NN1K3 w - - 0 1` (Vua + 2 Mã đấu Vua), **WHEN** đi `b1a3`, **THEN** ván vẫn `playing`.
13. **[Unit]** **GIVEN** vị trí chuẩn, **WHEN** đi `g1f3 g8f6 f3g1 f6g8` hai lần, khiến vị trí đầu xuất hiện lần thứ 3, **THEN** ở chế độ `auto` ván hòa với lý do `threefold`. Ở chế độ `fide` ván vẫn `playing` và `drawClaimable` bật cho Trắng; nếu Trắng yêu cầu thì hòa với lý do `threefold`; nếu Trắng đi `e2e4` thay vì yêu cầu thì `drawClaimable` tắt và yêu cầu gửi sau đó bị từ chối.
14. **[Unit]** † **GIVEN** chế độ `fide`, đi tiếp chuỗi Mã ở tiêu chí 13 cho tới khi vị trí đầu xuất hiện lần thứ 5 (sau 16 nửa nước), **THEN** ván tự hòa với lý do `fivefold`, không cần yêu cầu. Ở lần thứ 3 và thứ 4 thì chỉ có `drawClaimable`.
15. **[Unit]** **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 99 80`, **WHEN** đi `a1a2`, **THEN** ở chế độ `auto` ván hòa với lý do `fifty-move`; ở chế độ `fide` ván vẫn `playing` và `drawClaimable` bật. † **GIVEN** cùng vị trí nhưng trường nửa nước là `149`, chế độ `fide`, **WHEN** đi `a1a2`, **THEN** ván hòa với lý do `seventy-five-move`.
16. **[Unit]** **GIVEN** `k7/8/1K6/8/8/8/8/7R w - - 149 100`, chế độ `fide`, **WHEN** đi `h1h8`, **THEN** Trắng thắng, lý do `checkmate` (không phải `seventy-five-move`).

**Kết quả do sự kiện bên ngoài**

17. **[Unit]** **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 0 1`, **WHEN** Trắng hết giờ, **THEN** hòa với lý do `timeout-vs-insufficient` (Đen chỉ còn Vua). **WHEN** Đen hết giờ (trên một ván khác cùng vị trí), **THEN** Trắng thắng với lý do `timeout`.
18. **[Unit]** **GIVEN** `4k3/8/8/8/8/8/8/1N2K3 w - - 0 1`, **WHEN** Đen hết giờ, **THEN** hòa với lý do `timeout-vs-insufficient`. **GIVEN** `4k3/p7/8/8/8/8/8/1N2K3 w - - 0 1`, **WHEN** Đen hết giờ, **THEN** Trắng thắng với lý do `timeout` (vì Đen còn Tốt, nằm ngoài tập rút gọn).
19. **[Unit]** **GIVEN** một ván `playing`, **WHEN** Đen xin thua, **THEN** Trắng thắng với lý do `resign`. **WHEN** lùi nước sau đó, **THEN** bị từ chối và kết quả giữ nguyên. **WHEN** đổi chế độ hòa giữa ván, **THEN** bị từ chối.

**Ký pháp, FEN, PGN**

20. **[Unit]** **GIVEN** `4k3/8/8/8/8/8/8/1N1NK3 w - - 0 1`, **WHEN** đổi UCI `b1c3` sang SAN, **THEN** ra `Nbc3`. **WHEN** đổi SAN `Ndc3` sang UCI, **THEN** ra `d1c3`.
21. **[Unit]** **GIVEN** vị trí chuẩn, **WHEN** đi `e2e4` rồi xuất FEN, **THEN** ra đúng `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. † **GIVEN** ván ở tiêu chí 10, **WHEN** xuất PGN, **THEN** có header `[Result "0-1"]` và chuỗi nước `1. f3 e5 2. g4 Qh4# 0-1` (thư viện để `*` nếu không được ghi kết quả). **WHEN** đọc lại chính PGN đó, **THEN** FEN cuối giống ván gốc.

**Chế độ `free-move`**

22. **[Unit]** (khớp AC 15 của Giáo trình) **GIVEN** `free-move` với `8/8/8/p7/8/2p5/7p/R7 w - - 0 1`, **WHEN** đi lần lượt `a1a5`, `a5h5`, `h5h2`, **THEN** cả 3 nước đều được nhận, lượt luôn thuộc Trắng, lịch sử đúng bằng [`a1a5`, `a5h5`, `h5h2`], trạng thái vẫn `exercise`, và không có kết thúc ván nào được báo, dù bên đối thủ chỉ còn một Tốt và bên người học không có Vua.
23. **[Unit]** **GIVEN** `free-move`, **WHEN** tạo bài với lần lượt các FEN: `4k3/8/8/8/8/8/8/R7 w - - 0 1` (có Vua đối thủ); `8/8/8/8/8/8/8/R3K3 w Q - 0 1` (quyền nhập thành khác `-`); `8/8/8/8/8/8/r7/K7 w - - 0 1` (Vua người học bị tấn công), **THEN** cả 3 đều bị từ chối.
24. **[Unit]** **GIVEN** `free-move` với `8/8/8/8/8/8/1r6/K7 w - - 0 1`, **WHEN** đi `a1a2`, **THEN** bị từ chối vì Vua đi vào ô bị tấn công. **WHEN** đi `a1b2`, **THEN** được nhận.
25. **[Unit]** **GIVEN** `free-move` với `8/8/8/8/8/p7/P7/8 w - - 0 1`, **WHEN** hỏi nước hợp lệ, **THEN** báo 0 nước và trạng thái vẫn `exercise`. **[Build]** Một bài `free-move` có vị trí bắt đầu không có nước hợp lệ nào thì build thất bại.
26. **[Unit]** **GIVEN** bài `free-move` ở tiêu chí 22 sau 2 nước, **WHEN** lùi 1 nước, **THEN** lịch sử là [`a1a5`]. **WHEN** xuất PGN, **THEN** bị từ chối. **WHEN** xuất FEN, **THEN** thành công.

**Liên hệ với hệ khác**

27. **[Unit]** **GIVEN** một ván ở vị trí chuẩn và một engine giả (dependency injection) trả về `e2e5`, **WHEN** Đấu với AI áp dụng nước của engine, **THEN** nước bị từ chối và trạng thái không đổi.
28. **[Build]** **GIVEN** một file bài học có bài tập dùng FEN `4k3/8/8/8/8/8/8/4R1K1 w - - 0 1`, **WHEN** chạy build, **THEN** build thất bại và báo `id` của bài tập đó.

**Bổ sung sau review 2026-12-02**

29. **[Unit]** *(chưa chạy)* **GIVEN** chế độ `fide` và ván ở tiêu chí 13 khi `drawClaimable` đang bật cho Trắng, **WHEN** Trắng yêu cầu hòa, **THEN** ván `ended` với lý do `threefold`. **WHEN** lùi nước, **THEN** bị từ chối và kết quả giữ nguyên. **GIVEN** ván `fide` ở tiêu chí 14 đã tự hòa `fivefold`, **WHEN** lùi nước, **THEN** ván trở lại `playing`.
30. **[Unit]** *(chưa chạy)* **GIVEN** các chuỗi nước `e2e4x`, `e2`, `e9e4`, `e7e8k`, `e7e8p`, `0000`, `E2E4`, **WHEN** gửi từng chuỗi, **THEN** cả 7 đều bị từ chối vì sai cú pháp UCI, trước khi hỏi thư viện, và trạng thái không đổi.
31. **[Unit]** † **GIVEN** FEN `4k3/8/8/3pP3/8/8/8/4K3 w - e6 0 2` (ô bắt tốt qua đường e6 nhưng không có Tốt đen nào ở e5), **WHEN** tạo ván, **THEN** bị từ chối kèm lý do về ô bắt tốt qua đường. (Thư viện 1.4.0 nhận FEN này, đã thử 2026-12-02.)
32. **[Unit]** **GIVEN** `free-move` với `8/8/8/8/8/8/p7/8 b - - 0 1` (người học là Đen), **WHEN** hỏi nước hợp lệ, **THEN** có đúng 4 nước phong cấp (`a2a1q`, `a2a1r`, `a2a1b`, `a2a1n`) và lượt vẫn thuộc Đen sau mỗi nước. **GIVEN** `free-move` với `8/8/8/8/8/8/8/R3K3 b - - 0 1` (người học là Đen nhưng Vua Trắng là Vua "đối thủ"), **WHEN** tạo bài, **THEN** bị từ chối.
33. **[Unit]** **GIVEN** `4k3/P7/8/8/8/8/8/4K3 w - - 0 1`, **WHEN** đi `a7a8q` rồi xuất PGN, **THEN** có header `[SetUp "1"]` và `[FEN "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"]`; đọc lại PGN ra FEN `Q3k3/8/8/8/8/8/8/4K3 b - - 0 1`. (Đã chạy trên 1.4.0 ngày 2026-12-02.)
34. **[Unit]** *(chưa chạy)* **GIVEN** một ván đã `ended` do `checkmate`, và một bài `free-move`, **WHEN** gửi sự kiện xin thua hoặc hết giờ vào từng cái, **THEN** cả hai bị từ chối.

**Không test ở hệ này:** chế độ hòa nào dùng cho chế độ chơi nào (quy tắc 6) thuộc
tiêu chí của GDD Đấu với AI. Ngân sách hiệu năng (≤ 50 ms phần luật mỗi nước) được đo ở AC 31 của
`mistake-detection.md`.

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | ADR chọn chess.js và cách bọc: các kiểm tra †, đếm lặp 5 lần và 75 nước, chế độ `free-move`, ghi kết quả vào PGN | ADR (`/architecture-decision`) | Trước khi code hệ này |
| 2 | ~~Ngân sách hiệu năng: mỗi nước đi, Phát hiện lỗi gọi danh sách nước hợp lệ và kiểm tra tấn công bao nhiêu lần, giới hạn thời gian là bao nhiêu~~ **Đã giải quyết 2026-12-03:** mỗi nước lấy danh sách nước hợp lệ 1 lần, thử từng nước để tìm chiếu hết, áp tối đa ~6 nước PV; không dùng truy vấn tấn công; phần luật ≤ 50 ms trên PC (ước lượng, chưa đo). Xem `mistake-detection.md` Dependencies | GDD Phát hiện chủ đề lỗi | Xong |
| 3 | Tập rút gọn khi hết giờ có đủ không, hay cần định nghĩa FIDE đầy đủ (Vua + Tượng cùng màu ô, thế khóa Tốt) | GDD Đấu online | Trước Alpha (đấu xếp hạng) |
| 4 | Bài `free-move` mà người học hết nước hợp lệ giữa chừng thì chấm thế nào | GDD Trình chạy bài học / Giáo trình | Khi viết Trình chạy bài học |
| 5 | Đấu online: kiểm tra luật chạy ở server hay chỉ ở client (chống gian lận) | GDD Đấu online / ADR | Trước Alpha |
| 6 | Khi nâng chess.js khỏi bản 1.4.0, phải chạy lại các kiểm tra † | Chủ dự án | Mỗi lần nâng phiên bản |
