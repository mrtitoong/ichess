# Giáo trình & dữ liệu bài học (Curriculum)

> **Status**: Approved (fifth /design-review 2026-12-04, lean; 5 recommended items recorded as Open Questions 11–14 and AC 25)
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-04
> **Last Verified**: 2026-12-04
> **Implements Pillar**: 3 — Lộ trình là xương sống; 2 — Mọi lỗi có đường về bài học

## Summary

Giáo trình là dữ liệu mô tả iChess dạy gì và theo thứ tự nào: bậc → bài → bài tập,
mỗi bài gắn nhãn chủ đề, 4 dạng bài tập, kiểm tra lúc build để không có nội dung sai
lọt ra. Nó sở hữu danh mục chủ đề, để mỗi lỗi trong ván đấu dẫn về đúng một bài học —
xương sống của Pillar 2 và Pillar 3.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Luật cờ, i18n` (+ Tích hợp Stockfish, mềm)

## Overview

Hệ Giáo trình là **nguồn dữ liệu duy nhất mô tả iChess dạy gì, và dạy theo thứ tự
nào**. Nó chia nội dung thành ba tầng: **bậc → bài → bài tập**, mỗi bài gắn nhãn
**chủ đề** cắt ngang các bậc. Mỗi bài tập là một vị trí cờ (FEN) kèm mục tiêu và
lời giảng. Lời giảng lưu dưới dạng mã chuỗi i18n, chữ thật nằm trong file chuỗi.

Hệ này cũng sở hữu **danh mục chủ đề**: danh sách mã chủ đề cố định như
`defend-piece` hay `checkmate-basic`. Các hệ khác dùng chung danh mục này. Phát
hiện lỗi gắn mã chủ đề cho mỗi lỗi; Phân tích sau ván dùng mã đó để dẫn về đúng
bài. Nhờ vậy, mỗi lỗi đều có đường về một bài học cụ thể (Pillar 2).

Hệ Giáo trình chỉ mô tả nội dung và thứ tự. Nó không tự chạy bài học (việc của
Trình chạy bài học), không quyết định khi nào người học đạt (Kiểm tra thành
thạo), và không lưu tiến độ (Lưu trên máy).

Với người học, đây là thứ biến app thành một **lộ trình** chứ không phải một kho
bài rời rạc. Lúc nào họ cũng biết mình đang ở bậc nào, chủ đề nào, và còn bao
nhiêu bài nữa thì lên bậc (Pillar 3: *Lộ trình là xương sống*). MVP chỉ chứa
bậc 1, khoảng 6–8 bài. Cấu trúc dữ liệu phải đủ để mở rộng lên khoảng 10 bậc và
150–200 bài mà không phải đổi định dạng.

## Detailed Design

### Core Rules

**Cấu trúc**

1. **Giáo trình** là danh sách **bậc** có thứ tự. Mỗi bậc có: `id`, `order`, khóa
   tên i18n, và danh sách **bài** có thứ tự.
2. Mỗi **bài** có:
   - `id`: slug ổn định. Đã xuất bản thì không bao giờ đổi, và không dùng lại cho
     bài khác.
   - `level`, `order` (vị trí trong bậc), `version` (số nguyên).
   - `status`: `draft` / `published` / `retired` (xem States and Transitions).
     `replacedBy`: id của bài thay thế; bắt buộc khi `status = retired`.
   - `primaryTheme`: đúng 1 mã chủ đề. `secondaryThemes`: 0 hoặc nhiều mã.
   - `intro`: các bước giới thiệu. Mỗi bước gồm khóa chuỗi, có thể kèm vị trí FEN
     và chú thích (mũi tên, tô ô).
   - `exercises`: bài luyện tập, theo thứ tự khó dần.
   - `checkExercises`: bài kiểm tra thành thạo, **tách riêng** và không xuất hiện
     khi luyện tập, để người học không thuộc lòng đáp án. Ngưỡng đạt do hệ Kiểm
     tra thành thạo quyết. `checkExercises` **không được có** bài `play-to-goal`: bot có
     yếu tố ngẫu nhiên và cần engine, nên bài kiểm tra phải tất định và chấm được khi
     không có engine (cross-review 2026-12-10, P3-02).
3. **Danh mục chủ đề** là danh sách mã chủ đề cố định. Mỗi mã có khóa tên và khóa
   mô tả (`topic.<mã>`, `topic.<mã>.desc`; tiền tố `topic.` thêm 2026-12-11 theo ADR-0007). Chủ đề **cắt ngang các bậc**: cùng một chủ đề có thể là `primaryTheme`
   của nhiều bài ở nhiều bậc khác nhau.
4. Danh mục chủ đề tối thiểu cho MVP, gồm mã chủ đề và bài chính dùng mã đó:

   | Mã | Bài chính ở bậc 1 |
   |---|---|
   | `piece-movement` | Cách đi quân |
   | `capture` | Bắt quân |
   | `check` | Chiếu |
   | `checkmate-basic` | Chiếu hết cơ bản |
   | `piece-value` | Giá trị quân |
   | `defend-piece` | Bảo vệ quân |

   Bảng loại lỗi → chủ đề do `mistake-detection.md` sở hữu (Core Rule 7 của GDD
   đó). Giáo trình sở hữu *mã chủ đề* mà bảng trỏ tới.
5. **Dẫn một lỗi về bài học.** Cho mã chủ đề `T` và bậc hiện tại của người học
   `L`:
   0. Chỉ xét bài có `status = published`. Bài `draft` và `retired` không bao giờ
      được trả về.
   1. Lấy các bài có `primaryTheme = T`.
   2. Chọn bài có bậc lớn nhất nhưng không vượt quá `L`. Nếu có nhiều bài cùng
      bậc thì lấy bài có `order` nhỏ nhất.
   3. Không có bài nào ở bậc ≤ `L` thì lấy bài có bậc nhỏ nhất trong số còn lại; nếu
      nhiều bài cùng bậc đó thì lấy bài có `order` nhỏ nhất (như bước 2).
   4. Không có bài nào có `primaryTheme = T` thì làm lại các bước trên với
      `secondaryThemes`.
   5. Vẫn không có thì trả về "không có bài".

   Thứ tự này là **cố ý**: bài có `primaryTheme = T` ở bậc cao hơn `L` (bước 3) vẫn
   được ưu tiên hơn bài chỉ có `T` trong `secondaryThemes` ở bậc ≤ `L`. Lý do: bài
   chính dạy đúng chủ đề; bài phụ chỉ nhắc đến nó.

   Kết quả trả về gồm bài và cờ `aboveLevel`. Hệ này **không biết** bài đã mở khóa
   hay chưa (việc của Kiểm tra thành thạo): Phân tích sau ván tự hỏi Kiểm tra
   thành thạo, và nếu bài còn khóa thì chỉ hiện tên chủ đề, tên bài, vị trí trong
   lộ trình, không mở bài (xem Edge Cases).

**Bài tập**

6. Mỗi bài tập có: `id` (ổn định trong bài; khóa i18n của bài tập dùng `id` này,
   không dùng số thứ tự), `type`, `fen` (vị trí bắt đầu; bên đi trước lấy từ FEN),
   `goal` (mục tiêu, xem quy tắc 8; `select-square` không có `goal` vì đáp án là
   tập ô đúng), khóa đề bài, và `habitHints`: danh sách **khóa thói quen lấy từ danh mục
   thói quen** dưới đây (Pillar 4), **không bao giờ là chữ tự do**. Gợi ý **không bao giờ**
   chứa đáp án.

   **Danh mục thói quen** (Pillar 4; `consequence-replay.md` Core Rule 7 tham chiếu, quyết
   2026-12-04). Danh sách cố định các thói quen tư duy có tên. Mỗi mục là một khóa i18n
   `habit.<slug>` (chữ = tên thói quen) kèm khóa mô tả `habit.<slug>.desc`. Một thói quen
   chỉ có **một** khóa ở mọi nơi (bài tập, Xem hậu quả). Danh mục tối thiểu cho MVP:

   | Khóa | Tên (ý, không phải chữ hiển thị) |
   |---|---|
   | `habit.opponent-wants` | "Đối thủ muốn gì?" |
   | `habit.check-capture-threat` | "Chiếu – Bắt – Đe dọa" |

   Thêm thói quen là thêm vào danh mục, không thêm ở bài tập.
7. Có 4 dạng bài tập:
   - **`find-move` (tìm nước):** có `line` là chuỗi nước đi. Ở mỗi lượt của người
     học, có danh sách nước được chấp nhận; nước đáp của đối thủ theo kịch bản.
     **Mô hình logic của `line`** (định dạng file thuộc ADR, mô hình này thì không): một
     **cây**. Mỗi lượt của người học có danh sách nước chấp nhận; **mỗi** nước chấp nhận
     có đúng một nước đáp riêng, rồi tới lượt kế tiếp của đúng đường đi đó. Mọi đường đi
     có **cùng số lượt** của người học; số đó là số lượt của bài tập, và `turn` đếm theo nó.
     Một nước **không có trong danh sách** vẫn được tính đúng nếu nó **hoàn thành
     ngay** mục tiêu của bài (ví dụ chiếu hết). Lý do: nếu nước đó chưa hoàn thành
     mục tiêu thì kịch bản không có nước đáp cho nó. Lối tắt này **chỉ áp dụng cho
     mục tiêu tức thời** (quy tắc 8). Mục tiêu `material-gain` cần nước đáp của đối
     thủ mà kịch bản không có cho nước ngoài danh sách, nên nước đó luôn tính sai.
     Có thể thêm `refutations` (**chỉ dạng `find-move`**): nước trừng phạt do tác
     giả soạn cho các nước sai hay gặp. Nước sai không có trong đó thì hệ Xem hậu
     quả hỏi Stockfish. **Hình dạng (hợp đồng với `consequence-replay.md`, nơi dòng
     này là `author_line`):** mỗi mục có khóa là bộ ba (`turn`, `path`, `move`) và giá
     trị là `line`:
     - `turn`: số thứ tự lượt của người học trong `line` của bài tập (bắt đầu từ 1).
       Cần vì cùng một nước sai có thể xuất hiện ở nhiều lượt với hậu quả khác nhau.
     - `path`: danh sách UCI các nước **chấp nhận** người học đã đi ở các lượt `1` …
       `turn − 1`, theo thứ tự (rỗng ở lượt 1; độ dài đúng bằng `turn − 1`). Cần vì khi
       một lượt trước có nhiều nước chấp nhận, mỗi nước dẫn tới một vị trí khác (nước
       đáp riêng, xem Edge Cases): `path` chọn đúng **một** vị trí cho mục đó. Vị trí
       này gọi là *vị trí của lượt* trong các quy tắc dưới đây. Hệ gọi (Trình chạy bài
       học) biết đường đi người học đã đi nên tra theo (`turn`, `path`, `move`).
     - `move`: nước sai, UCI viết thường. **Không được nằm trong danh sách nước chấp
       nhận của lượt đó** (tại vị trí của `path`), và không được là nước hoàn thành
       ngay mục tiêu (nước đó đã tính đúng theo lối tắt ở trên, không còn là nước sai).
     - `line`: danh sách UCI **bắt đầu từ vị trí sau `move`** (nước đáp đầu tiên là
       của đối thủ), gồm 1 nước trở lên. `line` rỗng bị từ chối khi build; muốn dùng
       Stockfish thì bỏ hẳn mục đó.
     - Mọi nước trong `line` phải hợp lệ khi áp tuần tự lên một bản sao ván (Luật
       cờ); xem quy tắc 10. Giáo trình **không** đánh giá `line` có đủ thuyết phục
       hay không, đó là việc duyệt của tác giả.
   - **`select-square` (chọn ô/quân):** có câu hỏi và tập ô đúng. `selectMode` là
     `one` (chọn một ô đúng là đủ) hoặc `all` (phải chọn đủ mọi ô đúng, không chọn
     thừa).
   - **`play-to-goal` (đánh đến mục tiêu):** có mục tiêu, `maxMoves`, và **tên mức
     sức mạnh** của Stockfish như `beginner-1`. Số liệu thật của mỗi mức nằm trong
     hệ Tích hợp Stockfish.
   - **`free-move` (đi quân tự do):** không có đối thủ. Mục tiêu là `reach` (đưa
     quân tới một hoặc nhiều ô đích), `capture-on`, `capture-type` (kể cả `all`:
     ăn hết các quân mục tiêu) hoặc `promote`. Có thể giới hạn bằng `maxMoves`.
     **Hết nước đi:** nếu người học không còn nước hợp lệ nào mà chưa đạt mục tiêu
     (ví dụ chỉ còn một Tốt bị chặn), bài tập **thất bại**, giống hết `maxMoves`.
     Việc cho làm lại thuộc Trình chạy bài học.

   **Trường theo dạng** (build từ chối bài tập có trường không thuộc dạng của nó):

   | Dạng | `goal` | `maxMoves` | `line` | Kết thúc khi |
   |---|---|---|---|---|
   | `find-move` | bắt buộc | **không có** | bắt buộc | hết `line` (số lượt của người học là số lượt trong `line`). **Đạt** khi mọi lượt đều đúng **và** mục tiêu thỏa ở điểm cuối (mục tiêu tức thời: ngay sau nước cuối; `material-gain`: sau nước đáp cuối). Build kiểm tra mọi đường đi được chấp nhận đều thỏa mục tiêu (quy tắc 10) |
   | `select-square` | không có | không có | không có | chấm xong (xem Edge Cases) |
   | `play-to-goal` | bắt buộc | bắt buộc | không có | đạt mục tiêu, hết `maxMoves` hoặc ván kết thúc (với `material-gain`, ván kết thúc là một điểm đo, xem Formulas 2) |
   | `free-move` | bắt buộc | tùy chọn | không có | đạt mục tiêu, hết `maxMoves` (nếu có) hoặc người học hết nước hợp lệ (thất bại) |

   Lý do `find-move` không có `maxMoves`: `line` đã quy định số lượt, nên một trường
   thứ hai chỉ tạo thêm cách để dữ liệu tự mâu thuẫn.
8. **Các loại mục tiêu dùng chung** (mỗi loại có tham số rõ ràng; build từ chối mục
   tiêu thiếu tham số):
   - `checkmate`: chiếu hết **Vua đối thủ** (luôn là đối thủ, không bao giờ là
     người học).
   - `capture-on(ô)`: người học bắt một quân của đối thủ **trên ô đó**.
   - `capture-type(loại quân, số lượng | all)`: người học bắt quân đối thủ thuộc loại
     đó, đủ `số lượng` quân, hoặc `all` = bắt **hết** quân loại đó đang có trên bàn
     ở vị trí đầu.
   - `reach(danh sách ô, quân?, all | any)`: quân của người học đứng trên ô đích.
     `quân` (tùy chọn) giới hạn loại quân hoặc ô xuất phát của quân phải tới; bỏ trống
     = quân nào của người học cũng được. `any` = một ô trong danh sách là đủ; `all` =
     mọi ô trong danh sách phải có quân người học đứng cùng lúc.
   - `promote`: một Tốt của người học phong cấp.
   - `material-gain(≥ n điểm)`.
   Giá trị quân dùng cho `material-gain` được định nghĩa ở Formulas.
   - **Mục tiêu tức thời:** `checkmate`, `capture-on`, `capture-type`, `reach`,
     `promote`. Đạt ngay sau nước của người học, một chiều: đã đạt là đạt.
   - **Mục tiêu đo sau nước đáp:** `material-gain`. Đo theo Formulas 2, **không chốt
     sớm**: chỉ tính ở điểm đo cuối của bài tập (xem Formulas 2 và 4).
   - **Mục tiêu nào dùng được cho dạng nào** (build kiểm tra):

     | Dạng | Mục tiêu cho phép |
     |---|---|
     | `find-move` | tất cả; `material-gain` chỉ khi mọi nước chấp nhận ở **mọi lượt, kể cả lượt cuối** đều có nước đáp trong `line` (build kiểm tra) |
     | `select-square` | không có `goal` (đáp án là tập ô đúng) |
     | `play-to-goal` | tất cả |
     | `free-move` | `reach`, `capture-on`, `capture-type`, `promote` (không có đối thủ nên không có `material-gain`) |

**Nội dung và kiểm tra**

9. Mọi chữ người học nhìn thấy đều là **khóa i18n** theo dạng
   `lesson.<lessonId>.<phần>.<n>`. File dữ liệu bài học không chứa chữ hiển thị.
   **Ngoại lệ:** khóa của hai danh mục (danh mục chủ đề, quy tắc 3; danh mục thói quen
   `habit.*`, quy tắc 6) không theo dạng này, vì chúng dùng chung cho mọi bài.
10. **Kiểm tra lúc build.** Mọi kiểm tra dưới đây chạy trên **mọi bài**. Với bài
    `published`, lỗi làm build **thất bại**. Với bài `draft`, lỗi chỉ **cảnh báo**
    (không chặn build, để bài đang soạn dở không phá build của cả nhóm); bài chỉ
    được chuyển sang `published` khi không còn cảnh báo nào. Build thất bại nếu có bất
    kỳ lỗi nào sau đây ở bài `published`:
    - `checkExercises` có bài `play-to-goal` (quy tắc 2; cross-review 2026-12-10, P3-02).
    - FEN sai, hoặc vị trí không hợp lệ. Riêng bài `free-move` **bắt buộc** không
      có Vua đối thủ; "hợp lệ" cho dạng này do `chess-rules.md` định nghĩa (Core
      Rules 10). Bài `free-move` còn phải có ít nhất 1 nước hợp lệ cho người học ở
      vị trí đầu (thay cho kiểm tra "ván đã kết thúc", vốn không áp dụng, xem Edge
      Cases).
    - Trường không thuộc dạng bài tập (ví dụ `find-move` khai báo `maxMoves`), hoặc
      thiếu trường bắt buộc của dạng đó (bảng "Trường theo dạng", quy tắc 7).
    - Nước đi không hợp lệ.
    - Một mục `refutations` vi phạm hợp đồng ở quy tắc 7: `line` rỗng; một nước
      trong `line` không hợp lệ khi áp tuần tự lên bản sao ván sau `move`; `move`
      không hợp lệ ở vị trí của lượt (vị trí do `path` xác định; mục đó không bao giờ
      khớp được); `move` nằm trong danh sách chấp nhận của lượt đó hoặc hoàn thành
      ngay mục tiêu; `turn` ngoài khoảng số lượt trong `line`; `path` có độ dài khác
      `turn − 1`, hoặc chứa một nước không nằm trong danh sách chấp nhận của lượt
      tương ứng (tại vị trí của `path` tới đó); hai mục trùng cả (`turn`, `path`,
      `move`); hoặc bài tập không phải `find-move`.
    - Bài `play-to-goal` có tên mức sức mạnh không có trong bảng mức của
      `stockfish-integration.md` (Formulas). Lý do: lúc chạy, tên lạ làm hệ Stockfish
      trả `unknown-level` và bài không chơi được.
    - Bài `find-move` có mục tiêu tức thời mà một đường đi được chấp nhận đã **thỏa
      `goal` trước lượt cuối** (ngay sau một nước chấp nhận ở lượt chưa phải cuối).
      Lý do: "đã đạt là đạt" (quy tắc 8) mâu thuẫn với "kết thúc khi hết `line`", và
      Trình chạy bài học không có cách biết nên kết thúc sớm hay đi tiếp. Muốn bài kết
      thúc sớm thì cắt `line` ngắn lại. (Không áp dụng cho nước ngoài danh sách hoàn
      thành ngay mục tiêu, vốn kết thúc bài ngay, quy tắc 7.)
    - Bài `find-move` có một đường đi được chấp nhận (chuỗi nước chấp nhận cùng nước
      đáp trong `line`) mà **không thỏa `goal`** ở điểm cuối. Lý do: nếu không, một
      lỗi gõ trong `line` sẽ cho ra bài có đáp án đúng nhưng không bao giờ đạt mục
      tiêu của chính nó.
    - `goal` thiếu tham số, hoặc không thuộc danh sách cho phép của dạng bài tập (quy tắc 8), hoặc thiếu
      `goal` (trừ `select-square`).
    - Mã chủ đề không có trong danh mục.
    - Một khóa trong `habitHints` không có trong danh mục thói quen (quy tắc 6).
    - Thiếu khóa i18n (kể cả khóa tên và khóa `.desc` của mỗi mục trong danh mục thói quen).
    - Trùng `id`.
    - Một chủ đề có trong bảng loại lỗi → chủ đề của `mistake-detection.md` không
      có bài **`published`** nào ở bậc 1 với `primaryTheme` là chủ đề đó. Bài `draft` và `retired` không tính, vì tra cứu
      (quy tắc 5, bước 0) không bao giờ trả về chúng.
    - Bài `find-move` có mục tiêu `material-gain` mà một nước chấp nhận ở bất kỳ lượt
      nào (kể cả lượt cuối) thiếu nước đáp trong `line`.
    - Số bài tập nằm ngoài khoảng cho phép.
    - Bài `find-move` có hai đường đi được chấp nhận với số lượt của người học khác nhau
      (quy tắc 7; ADR-0006, 2026-12-11, đóng Open Questions 11 khi ADR được Accepted).
    - Một id có trong danh sách `published-ids` (lưu trong repo) biến mất; hoặc
      bài `retired` không có `replacedBy` trỏ tới một bài `published`.
    - Hash đáp án của một bài khác hash ghi trong `published-ids` mà `version`
      không tăng (quy tắc 11); hoặc `version` **nhỏ hơn** `version` đã ghi (không bao
      giờ giảm).

    Lý do: nội dung sai là điều làm người học bỏ app (concept, Target Player
    Profile).
11. **Sửa bài đã xuất bản.** Sửa chữ thì không tăng `version`. Sửa đáp án, vị trí
    hay số bài tập thì phải tăng `version`. Với người học đã đạt bài đó, hệ Kiểm
    tra thành thạo quyết định cách xử lý (xem Edge Cases).
    **Hash đáp án** của một bài chỉ tính trên các trường ảnh hưởng đáp án, theo danh
    sách đóng: với từng bài tập trong `exercises` và `checkExercises` — `type`, FEN,
    `line` (nước chấp nhận và nước đáp), ô đúng và `selectMode`, `goal`, `maxMoves`
    (nếu dạng đó có), mức sức mạnh — cùng **danh sách và thứ tự** các bài tập.
    **Không tính:** khóa i18n, `intro`, chú thích mũi tên/tô ô, khóa gợi ý,
    `refutations`. Nên sửa phần giới thiệu, chú thích, gợi ý hay `refutations`
    không bắt tăng `version`. Lý do loại `refutations`: chúng chỉ giải thích nước
    sai, không đổi nước nào được tính đúng; bắt tăng `version` vì chúng có thể làm
    người học đã đạt bị xét lại (Open Questions 1) mà không có lý do về đáp án.
    Đầu vào của hash được chuẩn hóa trước khi băm: JSON với khóa sắp xếp theo thứ
    tự chữ cái, không khoảng trắng thừa, nước đi ở **UCI viết thường** và FEN đủ 6
    trường (`chess-rules.md` Core Rules 8), để kết quả giống nhau trên mọi máy.
    `published-ids` lưu cặp `id → (version, hash)`.

    **Ghi `published-ids`.** Build và CI chỉ **đọc** file này, không bao giờ ghi.
    Chỉ bước **`publish` tường minh** do tác giả chạy mới ghi: (a) lần đầu một bài
    chuyển `draft → published`, thêm `id → (version, hash)`; (b) khi `version` tăng,
    cập nhật cặp mới; (c) khi một bài chuyển `retired`, giữ nguyên id trong danh
    sách. Lý do: build tự ghi file được theo dõi trong repo thì kết quả phụ thuộc
    máy chạy, và một bài lỡ để `published` sẽ bị khóa vĩnh viễn mà không ai chủ ý.
    Bước `publish` từ chối nếu bài còn cảnh báo build.

    **Tăng `version` chưa `publish` (cổng phát hành).** Tăng `version` kèm đổi đáp
    án thì build thường vẫn qua và **không** ghi `published-ids` (vẫn chỉ `publish`
    mới ghi). Trong lúc `version` trong dữ liệu lớn hơn `version` đã ghi, hash không
    còn bảo vệ bài đó: sửa đáp án tiếp theo ở cùng `version` mới không bị phát hiện.
    Vì vậy: (a) build thường in **cảnh báo** cho mỗi bài `published` có `version`
    khác `version` trong `published-ids`; (b) **bản build phát hành thất bại** nếu
    còn bất kỳ bài nào như vậy. Bản build phát hành là bản dùng để đưa tới người học
    (cách gọi cụ thể thuộc ADR build).

### States and Transitions

Giáo trình là dữ liệu tĩnh. Việc một bài bị khóa hay đã mở thuộc về hệ Kiểm tra
thành thạo. Bản thân bài chỉ có trạng thái nội dung:

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `draft` | Đang soạn, không đưa vào bản build cho người học; kiểm tra lúc build chỉ cảnh báo | `published`, qua bước `publish` tường minh (không còn cảnh báo, tác giả duyệt, ghi `published-ids`; quy tắc 11) |
| `published` | Người học thấy | `published` kèm `version` + 1 khi sửa đáp án; `retired` khi có bài thay thế. **Không có** đường quay lại `draft` |
| `retired` | Ẩn khỏi lộ trình; tiến độ vẫn đọc được; bắt buộc có `replacedBy` | Không chuyển tiếp |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu hợp đồng |
|---|---|---|---|
| Luật cờ | vào | Kiểm tra FEN, nước hợp lệ, nhận ra chiếu hết khi build và khi chấm mục tiêu | Luật cờ (`chess-rules.md`) |
| i18n | vào | Tra khóa → chữ | i18n (`i18n.md`) |
| Tích hợp Stockfish | tham chiếu | Tên mức sức mạnh cho `play-to-goal` | Stockfish |
| Phát hiện lỗi | ra và vào | Ra: danh mục chủ đề, `material_balance`, giá trị quân. Vào: bảng loại lỗi → chủ đề, đọc lúc build (quy tắc 10) | Giáo trình (danh mục, giá trị quân); Phát hiện lỗi (bảng ánh xạ) |
| Trình chạy bài học | ra | Bài, các bước intro, bài tập, cách chấm | Giáo trình |
| Xem hậu quả | ra | `refutations` do tác giả soạn (hình dạng ở quy tắc 7; dòng của mỗi mục là `author_line`); `habitHints` của bài tập (Xem hậu quả nhận là `habit_hint_keys`, qua Trình chạy bài học); danh mục thói quen (quy tắc 6; bảng câu hỏi của Xem hậu quả chỉ trỏ tới khóa trong đó); `material_balance` (F2 của Xem hậu quả) | Giáo trình |
| Bàn cờ tương tác | ra | Từ vựng vai trò chú thích (`threat`, `safe`, `idea`); bàn không đọc dữ liệu bài học | Bàn cờ (`interactive-board.md`) |
| Kiểm tra thành thạo | ra | Thứ tự bài, `checkExercises`, `version`, `status`, `replacedBy`, `CHECK_MIN` (`mastery-check.md`) | Giáo trình |
| Phân tích sau ván | ra | Tra cứu chủ đề → bài (quy tắc 5) | Giáo trình |
| Nhật ký lỗi (`mistake-log.md`) | ra | Tra bài dạy chủ đề `T` ở bậc nhỏ nhất (quy tắc 5) làm mốc học | Giáo trình |
| Màn hình chính (`home-navigation.md`) | ra | Lộ trình: bậc, bài `published`, thứ tự, tên bài | Giáo trình |
| Bản đồ thành thạo *(VS)* | ra | Danh mục chủ đề, các bậc | Giáo trình |
| Kho bài tập *(Alpha)* | vào | Bài tập nhập từ kho, gắn mã chủ đề, cùng định dạng | Giáo trình |
| Công cụ soạn bài *(VS)* | vào | Ghi file đúng định dạng này | Giáo trình |
| Bài xếp lớp *(FV)* | ra | Danh sách bậc, `checkExercises` | Giáo trình |

**→ becomes an ADR:** định dạng file (JSON hay một file mỗi bài), gói hết vào
bundle hay tải dần theo bậc, và công cụ chạy kiểm tra lúc build.

> `game-designer`, `systems-designer`, `economy-designer` not consulted — Lean mode.
> Review manually before production.

## Formulas

### 1. Cân bằng quân

The `material_balance` formula is defined as:

`material_balance = Σ_p (count_own(p) − count_opp(p)) × value(p)`, p ∈ {pawn, knight, bishop, rook, queen, king}

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| value(p) | int | 0–9 | data file | Giá trị quân: pawn 1, knight 3, bishop 3, rook 5, queen 9, king 0 |
| count_own(p) | int | 0–10 | calculated | Số quân loại p của người học trên bàn (phong cấp có thể làm vượt số ban đầu) |
| count_opp(p) | int | 0–10 | calculated | Số quân loại p của đối thủ |

**Output Range:** −39 đến +39 khi không có phong cấp; phong cấp có thể làm giá trị vượt khoảng này — hợp lệ, không chặn.
**Example:** người học có Vua, Xe, 2 Tốt; đối thủ có Vua, Mã → (5 + 2) − 3 = **+4**.

**Rationale:** bảng 1/3/3/5/9 là bảng phổ thông cho người mới và là nội dung bài "Giá trị quân" ở bậc 1; thang chính xác hơn (Tượng 3,25) khó dạy trẻ em mà không thêm gì ở bậc 1.

### 2. Mục tiêu material-gain

The `material_gain_met` formula is defined as:

`material_gain_met = (material_balance_now − material_balance_start) ≥ n`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| material_balance_start | int | −39–39 | calculated | Cân bằng quân ở vị trí bắt đầu bài tập |
| material_balance_now | int | không chặn | calculated | Cân bằng quân tại thời điểm đo |
| n | int | 1–39 | data file (per exercise) | Lượng quân cần lời; build bắt buộc n ≥ 1 |

**Thời điểm đo:** sau **nước đáp của đối thủ**; nếu nước của người học kết thúc ván
(chiếu hết, hết nước, hòa) thì đo ngay sau nước đó. Lý do: đo ngay sau nước của
người học sẽ thưởng cho nước bắt quân đang được bảo vệ — đúng lỗi app đang dạy tránh.
**Ván kết thúc sớm là một điểm đo:** nếu ván kết thúc (hòa, hết nước, bị chiếu hết)
trước điểm đo cuối thông thường, `material_balance_now` lấy ngay tại vị trí cuối và
mục tiêu được xét như bình thường. Ví dụ: ăn Mã miễn phí (+3, n = 3) rồi ván hòa vì
không đủ quân → đo +3 ≥ 3 → **đạt**. Quy tắc "ván kết thúc trước khi đạt mục tiêu
thì thất bại" (Edge Cases) chỉ áp dụng cho mục tiêu tức thời.
**Không chốt sớm (no latching):** mục tiêu chỉ được tính ở **điểm đo cuối** của bài
tập: khi ván kết thúc, khi hết `line` (`find-move`), hoặc ngay sau nước đáp cho nước
thứ `maxMoves` của người học. Được quân rồi để mất lại trước điểm đo cuối thì chưa
đạt. Lý do: dạy người học giữ được cái đã thắng. Hệ quả cho tác giả: với
`material-gain`, bài tập luôn đi hết `maxMoves` nước (hoặc hết ván); đặt `maxMoves`
vừa đủ.
**Output Range:** true / false.
**Example:** cân bằng bắt đầu 0, n = 3. Hậu ăn Mã đang được bảo vệ, đối thủ ăn lại
Hậu → +3 − 9 = −6 → **chưa đạt**. Ăn Mã không được bảo vệ, đối thủ đi nước khác →
+3 → **đạt**.
**Phong cấp có tính.** Phong cấp thay một Tốt bằng quân mạnh hơn nên làm
`material_balance` tăng (Tốt → Hậu: +9 − 1 = **+8**), và mức tăng đó **được tính** vào
`material-gain`, không cần bắt quân. Không có logic loại trừ riêng. Hệ quả cho tác
giả: bài `material-gain` mà người học có Tốt sắp phong cấp sẽ đạt bằng cách phong cấp;
nếu không muốn vậy thì đổi vị trí hoặc dùng mục tiêu khác. Build không phát hiện được
trường hợp này, tác giả duyệt khi xuất bản (như gợi ý lộ đáp án).

### 3. Số bài tập hợp lệ (kiểm tra lúc build)

The `lesson_counts_valid` formula is defined as:

`lesson_counts_valid = (EX_MIN ≤ |exercises| ≤ EX_MAX) ∧ (CHECK_MIN ≤ |checkExercises| ≤ CHECK_MAX)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| EX_MIN, EX_MAX | int | 5, 8 | data file | Khoảng số bài luyện tập mỗi bài học (concept) |
| CHECK_MIN, CHECK_MAX | int | 3, 5 | data file | Khoảng số bài kiểm tra mỗi bài học |
| \|exercises\|, \|checkExercises\| | int | 0–∞ | calculated | Số bài tập thực tế trong file |

**Output Range:** true / false; false → build thất bại.
**Example:** 6 bài luyện tập, 2 bài kiểm tra → 2 < CHECK_MIN → build thất bại.
**Lưu ý cho Kiểm tra thành thạo:** với 3 bài kiểm tra, tỷ lệ đúng chỉ có 4 mức
(0 / 33 / 67 / 100%); mọi ngưỡng trong (67%, 100%] đều nghĩa là phải đúng hết.

### 4. Giới hạn nước

The `move_limit_reached` formula is defined as:

`move_limit_reached = learner_moves ≥ maxMoves ∧ ¬goal_met`, **được đánh giá sau
nước đáp của đối thủ** cho nước thứ `maxMoves` khi mục tiêu là loại đo sau nước đáp
(`material-gain`); với mục tiêu tức thời thì đánh giá ngay sau nước của người học.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| maxMoves | int | 1–50 | data file (per exercise) | Số nước tối đa của người học; chỉ `play-to-goal` (bắt buộc) và `free-move` (tùy chọn); `find-move` không có (kết thúc khi hết `line`); build bắt buộc ≥ 1 khi có |
| learner_moves | int | 0–maxMoves | calculated | Số nước người học đã đi; không đếm nước đối thủ |
| goal_met | bool | true/false | calculated | Mục tiêu bài tập đã đạt chưa |

**Output Range:** true / false; true → bài tập thất bại.
**Ví dụ `material-gain`:** `maxMoves = 1`, `n = 3`, người học ăn Mã không được bảo
vệ ở nước 1; đối thủ đáp bằng nước khác; đo sau nước đáp → +3 ≥ 3 → **đạt** (không
bị tính là hết giới hạn nước).
**Example:** maxMoves = 10, bài chiếu hết bằng Hậu + Vua; đến nước thứ 10 chưa
chiếu hết → thất bại.
**Rationale:** trần 50 chỉ để chặn dữ liệu nhập sai; chiếu hết Xe + Vua từ vị trí
khó cần ~16 nước.

**Feedback loops:** không có — dữ liệu nội dung, không có vòng tích lũy.

## Edge Cases

**Tra cứu chủ đề → bài**

- **If tra cứu trả về bài ở bậc cao hơn bậc của người học** (ví dụ người học bậc 1
  mắc lỗi "bị ghim", bài ghim ở bậc 2): trả về bài kèm cờ `aboveLevel = true`;
  Phân tích sau ván hiện tên chủ đề và "Bạn sẽ học ở bậc 2", **không mở khóa**
  bài. Giữ trình tự (Pillar 3) mà lỗi vẫn có đường về bài học (Pillar 2).
- **If bài tra cứu được còn khóa** (cùng bậc nhưng chưa tới lượt, ví dụ "Bảo vệ
  quân" là bài 6/6 mà người học mới ở bài 2): Phân tích sau ván hiện tên chủ đề,
  tên bài và vị trí trong lộ trình, nhưng **không mở bài** (giữ trình tự, Pillar 3).
  Trạng thái khóa lấy từ Kiểm tra thành thạo, không lưu ở hệ này.
- **If bài khớp chủ đề là `draft` hoặc `retired`**: bỏ qua, xét bài `published` khác
  (quy tắc 5, bước 0). Bài `retired` không bao giờ được trả về; người học muốn học
  nội dung đó thì đi theo `replacedBy`.
- **If tra cứu trả về "không có bài"**: Phân tích sau ván chỉ hiện tên chủ đề,
  không có đường dẫn. Không thể xảy ra với chủ đề trong bảng ánh xạ của Phát hiện lỗi — kiểm tra lúc build
  bắt buộc mỗi chủ đề có bài **`published`** ở bậc 1 (bài `draft`/`retired` không
  tính). Chỉ đúng khi kiểm tra đó chạy; phải giữ nó là điều kiện build thất bại.
- **If nhiều bài cùng bậc có cùng `primaryTheme`**: chọn bài có `order` nhỏ nhất
  (quy tắc 5).

**Vị trí và dữ liệu bài tập (kiểm tra lúc build)**

- **If FEN của bài tập cho bên đi trước là đối thủ**: build thất bại. Bên đi trước
  luôn là người học.
- **If vị trí bắt đầu đã là ván kết thúc** (chiếu hết, hết nước đi): build thất bại,
  cho `find-move`, `select-square` và `play-to-goal`. **Không áp dụng cho `free-move`**:
  Luật cờ không phát hiện chiếu hết hay hòa ở chế độ này (`chess-rules.md` Core
  Rules 12). Thay vào đó, bài `free-move` thất bại build nếu người học không có
  nước hợp lệ nào ở vị trí đầu, hoặc có Vua đối thủ.
- **If vị trí bắt đầu đã thỏa mục tiêu** (ví dụ quân đã ở ô đích của `reach`):
  build thất bại.
- **If một lượt chưa phải cuối trong `find-move` có nhiều nước được chấp nhận**:
  mỗi nước được chấp nhận phải có nước đáp riêng do tác giả ghi; thiếu thì build
  thất bại. Mỗi đường đi như vậy là một vị trí khác ở các lượt sau, nên `refutations`
  khóa theo `path` (quy tắc 7). Build kiểm tra nước đáp hợp lệ sau từng nước được chấp nhận.
  **Ngoại lệ:** nếu mục tiêu là `material-gain`, yêu cầu này áp dụng cho **cả lượt
  cuối**, vì điểm đo nằm sau nước đáp (Formulas 2).
- **If người học hết nước hợp lệ giữa chừng trong `free-move`** (chưa đạt mục
  tiêu): bài tập thất bại ngay, không đợi hết `maxMoves`. Trình chạy bài học quyết
  việc cho làm lại. Đây là câu hỏi `chess-rules.md` đã giao cho Giáo trình.
- **If bài `free-move` không có Vua đối thủ, hoặc người học đi liên tiếp không có
  nước đối thủ**: hệ Luật cờ hỗ trợ vị trí kiểu này — **đã xác nhận** ở
  `chess-rules.md` (Core Rules 10–12; thư viện chess.js 1.4.0 làm được).

**Trong lúc làm bài tập**

- **If người học đi nước không có trong danh sách nhưng hoàn thành ngay mục tiêu**:
  đúng; bài tập kết thúc ngay, kể cả khi `line` còn nước phía sau.
- **If người học đi nước không có trong danh sách và mục tiêu là `material-gain`**:
  sai (kịch bản không có nước đáp cho nước đó); xử lý như dòng dưới.
- **If người học đi nước không có trong danh sách và chưa hoàn thành mục tiêu**:
  sai; dùng `refutations` của tác giả nếu có cho nước đó, không thì Stockfish. Việc
  chọn nước trừng phạt do Xem hậu quả quyết.
- **If nước của người học dẫn tới hết nước (stalemate) thay vì chiếu hết**: mục tiêu
  `checkmate` không đạt → sai. Tác giả nên soạn `refutation` hoặc lời giải thích cho
  bẫy này vì người mới hay mắc.
- **If `select-square` ở chế độ `all`**: người học chọn/bỏ chọn tự do rồi bấm
  "Xong" để chấm. Ở chế độ `one`: chấm ngay khi chọn ô đầu tiên.
- **If `play-to-goal` kết thúc ván trước khi đạt mục tiêu** (hòa vì hết nước, lặp
  3 lần, thiếu quân chiếu hết, luật 50 nước, hoặc người học bị chiếu hết) **với mục
  tiêu tức thời**: bài tập thất bại. Với `material-gain`, ván kết thúc là một điểm
  đo (Formulas 2): đạt nếu cân bằng quân tại vị trí cuối đã lời đủ `n`.
  `play-to-goal` luôn dùng chế độ hòa `auto` (`chess-rules.md` Core
  Rules 6), nên lặp 3 lần và 50 nước tự động hòa, không cần yêu cầu hòa.
- **If mục tiêu `play-to-goal` không đạt được trong `maxMoves` ở mức sức mạnh đã
  chọn**: build không phát hiện được; tác giả phải chơi thử trước khi xuất bản
  (Acceptance Criteria).

**Nội dung và phiên bản**

- **If runtime gặp khóa i18n bị thiếu**: theo `i18n.md` quy tắc 6: bản production trả chuỗi
  rỗng (giao diện ẩn chữ), bản dev hiện `⟦khóa⟧`; ghi log. Chỉ xảy ra khi kiểm tra lúc build
  bị bỏ qua. *(Sync 2026-12-08 từ i18n; trước đây: hiện nguyên khóa.)*
- **If `version` của bài tăng sau khi người học đã đạt bài**: `lessonId` giữ nguyên
  nên tiến độ vẫn đọc được; người học **giữ đạt** (`mastery-check.md` quy tắc 6;
  Open Question 1 đã đóng).
- **If cần bỏ một bài đã xuất bản**: không xóa; chuyển sang `retired` với
  `replacedBy: <lessonId mới>`. Bài cũ ẩn khỏi lộ trình, tiến độ vẫn đọc được. Repo
  giữ danh sách `published-ids`; id biến mất → build thất bại.
- **If gợi ý thói quen vô tình lộ đáp án**: build không phát hiện được; tác giả duyệt
  khi xuất bản.

> `systems-designer` not consulted — Lean mode. Review manually before production.

## Dependencies

**Upstream (hệ này phụ thuộc vào)**

| Hệ | Loại | Giao diện | GDD |
|---|---|---|---|
| Luật cờ | **Cứng** | Kiểm tra FEN/nước đi lúc build; nhận ra chiếu hết, hết nước, hòa khi chấm mục tiêu; hỗ trợ vị trí `free-move` (không có Vua đối thủ, người học đi liên tiếp) | `chess-rules.md` |
| i18n | **Cứng** | Khóa `lesson.<lessonId>.<phần>.<n>`; build kiểm tra khóa tồn tại | `i18n.md` |
| Tích hợp Stockfish | **Mềm** | Chỉ tham chiếu *tên* mức sức mạnh (`beginner-1…4`); build kiểm tra tên tồn tại; thiếu engine thì riêng `play-to-goal` không chạy, 3 dạng còn lại vẫn chạy | `stockfish-integration.md` |
| Phát hiện chủ đề lỗi | **Cứng (lúc build)** | Bảng loại lỗi → chủ đề, để kiểm tra mỗi chủ đề trong bảng có bài `published` ở bậc 1 (quy tắc 10) | `mistake-detection.md` |

**Downstream (phụ thuộc vào hệ này)**

| Hệ | Loại | Đọc gì | Tier |
|---|---|---|---|
| Phát hiện chủ đề lỗi | Cứng | Danh mục chủ đề, `material_balance`, giá trị quân (`mistake-detection.md`) | MVP |
| Xem hậu quả & tua lại | Mềm | `refutations` (không có thì hỏi Stockfish); `habitHints` của bài tập; danh mục thói quen (build của Xem hậu quả kiểm khóa); `material_balance` | MVP |
| Trình chạy bài học | Cứng | Bài, intro, bài tập, cách chấm theo 4 dạng | MVP |
| Kiểm tra thành thạo & mở khóa | Cứng | Thứ tự bài, `checkExercises`, `version`, `status`, `replacedBy`, `CHECK_MIN` (`mastery-check.md`) | MVP |
| Phân tích sau ván | Cứng | Tra cứu chủ đề → bài (quy tắc 5), cờ `aboveLevel`. Trạng thái khóa lấy riêng từ Kiểm tra thành thạo | MVP |
| Nhật ký lỗi & đo kiểm chứng | Cứng | Tra bài dạy chủ đề `T` ở bậc nhỏ nhất (quy tắc 5) làm mốc học; thiếu thì vẫn ghi ván nhưng không đo được (`mistake-log.md` quy tắc 5; cross-review 2026-12-08, C-09) | MVP |
| Màn hình chính & điều hướng | Cứng | Lộ trình (bậc, bài `published`, thứ tự, khóa tên bài) để dựng danh sách bài (`home-navigation.md`; cross-review 2026-12-08, C-09) | MVP |
| Bản đồ thành thạo | Cứng | Danh mục chủ đề, các bậc | VS |
| Công cụ soạn bài | Cứng | Ghi file đúng định dạng, qua kiểm tra lúc build | VS |
| Bàn cờ tương tác | Mềm | Từ vựng vai trò chú thích (`threat`, `safe`, `idea`) để chọn màu và hình dạng; bàn không đọc dữ liệu bài học (`interactive-board.md`) | MVP |
| Kho bài tập | Cứng | Dùng chung định dạng bài tập và danh mục chủ đề | Alpha |
| Bài xếp lớp | Cứng | Danh sách bậc, `checkExercises` | FV |

**Bidirectional:** Luật cờ, Tích hợp Stockfish, Phát hiện chủ đề lỗi, Xem hậu quả & tua lại và Bàn cờ tương tác đã có GDD và đều ghi quan hệ với Giáo trình (kiểm tra 2026-12-04). Mọi GDD MVP còn lại đã viết và ghi quan hệ với Giáo trình (cross-review 2026-12-10).

## Tuning Knobs

Mọi giá trị nằm trong file dữ liệu, không hardcode. "Khoảng an toàn" là **đề xuất
của tác giả, chưa playtest**; chỉnh sau khi có dữ liệu từ học viên thật.

| Núm chỉnh | Giá trị | Khoảng an toàn | Ảnh hưởng tới | Nguồn |
|---|---|---|---|---|
| `EX_MIN`, `EX_MAX` | 5, 8 | `EX_MIN` ≥ 3; `EX_MAX` ≤ 12 | Độ dài một bài học; vòng ngắn 5–15 phút (concept). Đổi thì liên quan Open Questions 9; đã đăng ký ở registry | Formulas 3; concept |
| `CHECK_MIN`, `CHECK_MAX` | 3, 5 | `CHECK_MIN` ≥ 3 | Độ mịn của tỷ lệ đúng khi kiểm tra thành thạo (với 3 bài chỉ có 4 mức); đã đăng ký ở registry | Formulas 3 |
| Trần `maxMoves` | 50 | 20–99 | Chỉ chặn dữ liệu nhập sai, không phải độ khó; bài khó nhất hiện cần ~16 nước | Formulas 4 |
| `n` của `material-gain` | 1–39 theo từng bài | ≥ 1 | Độ khó của bài về giá trị quân; `n` lớn hơn quân mạnh nhất (9) cần nhiều nước | Formulas 2 |
| Bảng giá trị quân | 1/3/3/5/9, Vua 0 | **Không chỉnh** | Nội dung bài "Giá trị quân"; đổi thì mọi `material-gain` và bài giảng đổi theo; đã đăng ký ở registry | Formulas 1 |
| Tên mức sức mạnh (`beginner-1`…) | do Stockfish | do GDD Stockfish | Độ khó của `play-to-goal` | Hệ Tích hợp Stockfish |

## Visual/Audio Requirements

Hệ này không tự hiển thị. Nó chỉ cung cấp dữ liệu chú thích cho intro và đề bài:

- Mỗi mũi tên hoặc ô được tô lưu **vai trò ngữ nghĩa**: `threat` (đe dọa), `safe`
  (an toàn/đúng), `idea` (ý tưởng/kế hoạch). Dữ liệu **không lưu mã màu**.
- Vai trò nào hiện bằng màu và hình dạng nào là việc của **Bàn cờ tương tác**,
  theo Visual Identity Anchor ("màu là ngữ nghĩa", "không chỉ dựa vào đỏ/xanh lá").
- Không có dữ liệu âm thanh.

## Game Feel

Không có cảm giác điều khiển trực tiếp. Đóng góp duy nhất là **thứ tự khó dần** của
bài tập trong mỗi bài (Core Rules 2), tạo cảm giác "thêm một bài nữa" của vòng ngắn
trong concept. Cảm giác đi quân và tua lại thuộc Bàn cờ và Xem hậu quả.

## UI Requirements

Hệ này không sở hữu màn hình. Nó phải cung cấp đủ dữ liệu để các màn hình khác hiển thị:

- Tên bậc, tên bài, vị trí của bài trong bậc ("Bài 3/7") — người học biết mình đang
  ở đâu trong lộ trình (Pillar 3).
- Tên và mô tả chủ đề, cho Phân tích sau ván và Bản đồ thành thạo.
- Cờ `aboveLevel` và số bậc của bài, để hiện "Bạn sẽ học ở bậc X". Với bài còn
  khóa trong cùng bậc, hiện tên và "Bài k/N", không có nút mở (trạng thái khóa
  do Kiểm tra thành thạo cung cấp).

Không có màn hình riêng nên không cần UX flag; spec UX thuộc Trình chạy bài học,
Phân tích sau ván và Màn hình chính.

## Cross-References

| Tài liệu | Phần được tham chiếu | Dùng ở đâu trong GDD này |
|---|---|---|
| `design/gdd/game-concept.md` | MVP Definition (bậc 1 có 6–8 bài, 3 loại lỗi, tiêu chí kiểm chứng) | Core Rules 4, 10 |
| `design/gdd/game-concept.md` | Pillars 2, 3, 4; Anti-pillar "không chép nội dung sách" | Overview, Core Rules 5, 6 |
| `design/gdd/game-concept.md` | Visual Identity Anchor | Visual/Audio Requirements |
| `design/gdd/systems-index.md` | Cắt vòng phụ thuộc: Giáo trình sở hữu danh mục chủ đề | Core Rules 3–5 |
| `chess-rules.md` | Kiểm tra FEN/nước đi, vị trí `free-move` (Core Rules 10–12); chế độ hòa `auto` (Core Rules 6); ký pháp UCI (Core Rules 8) | Dependencies, Core Rules 10–11, Edge Cases |
| `i18n.md` | Định dạng khóa, bảng tiền tố, kiểm tra build, thiếu khóa lúc chạy | Core Rules 9, 10; Edge Cases |
| `stockfish-integration.md` | Tên mức sức mạnh `beginner-1…4` (Formulas, bảng mức); `unknown-level` (Core Rule 11) | Core Rules 7, 10; AC 47 |

## Acceptance Criteria

Loại: **[Unit]** Vitest tự động (Stockfish giả qua dependency injection) ·
**[Build]** test cho bước kiểm tra lúc build · **[Playtest]** tác giả chơi thử, ghi kết quả.

**Cấu trúc và danh mục chủ đề**

1. **[Unit]** **GIVEN** một bậc có 3 bài với `order` 3, 1, 2 trong file, **WHEN** nạp giáo trình, **THEN** danh sách bài trả về theo thứ tự 1, 2, 3.
2. **[Build]** **GIVEN** hai bài cùng `id`, **WHEN** chạy build, **THEN** build thất bại và thông báo ghi `id` bị trùng.
3. **[Build]** **GIVEN** một bài có `primaryTheme` không có trong danh mục, **WHEN** chạy build, **THEN** build thất bại và báo mã chủ đề đó.
4. **[Build]** **GIVEN** bậc 1 không có bài nào `primaryTheme = defend-piece`, **WHEN** chạy build, **THEN** build thất bại và báo `defend-piece` (tương tự với mọi chủ đề trong bảng ánh xạ của Phát hiện lỗi).

**Tra cứu chủ đề → bài**

5. **[Unit]** **GIVEN** chủ đề `T` có bài ở bậc 2 và bậc 4, người học ở bậc 3, **WHEN** tra cứu `T`, **THEN** trả về bài bậc 2 với `aboveLevel = false`.
6. **[Unit]** **GIVEN** `T` chỉ có bài ở bậc 2, người học ở bậc 1, **WHEN** tra cứu, **THEN** trả về bài bậc 2 với `aboveLevel = true`.
7. **[Unit]** **GIVEN** không bài nào `primaryTheme = T` nhưng 1 bài có `T` trong `secondaryThemes`, **WHEN** tra cứu, **THEN** trả về bài đó; **GIVEN** không bài nào gắn `T`, **THEN** trả về "không có bài".
8. **[Unit]** **GIVEN** hai bài cùng bậc cùng `primaryTheme` với `order` 4 và 2, **WHEN** tra cứu, **THEN** trả về bài `order` 2.

**Bài tập**

9. **[Unit]** **GIVEN** bài `find-move` chiếu hết 1 nước có 2 nước chiếu hết, danh sách chỉ ghi 1, **WHEN** người học đi nước còn lại, **THEN** tính đúng và bài tập kết thúc.
10. **[Unit]** **GIVEN** bài `find-move` có `refutation` cho nước X, **WHEN** người học đi X ở lượt `t` sau đường đi `p`, **THEN** tính sai và tra (`t`, `p`, X) trả về đúng `line` của tác giả; **WHEN** đi nước sai Y không có `refutation`, **THEN** tính sai và tra (`t`, `p`, Y) trả về danh sách rỗng (Xem hậu quả coi rỗng là không có `refutation` và tự hỏi Stockfish).
11. **[Unit]** **GIVEN** bài mục tiêu `checkmate`, **WHEN** người học đi nước dẫn tới hết nước (stalemate), **THEN** tính sai.
12. **[Build]** **GIVEN** một lượt chưa phải cuối có 2 nước được chấp nhận nhưng chỉ 1 nước có nước đáp, **WHEN** chạy build, **THEN** build thất bại.
13. **[Unit]** **GIVEN** `select-square` chế độ `one`, ô đúng e4, **WHEN** chọn d4, **THEN** tính sai ngay; **GIVEN** chế độ `all`, ô đúng {e4, d5, f6}, **WHEN** chọn {e4, d5} rồi bấm "Xong", **THEN** tính sai; **WHEN** chọn {e4, d5, f6} rồi "Xong", **THEN** tính đúng.
14. **[Unit]** **GIVEN** bài `play-to-goal` (chế độ hòa `auto`) với Stockfish giả ép hòa lặp 3 lần, **WHEN** ván hòa trước khi đạt mục tiêu, **THEN** bài tập thất bại.
15. **[Unit] (liên hệ Luật cờ)** **GIVEN** bài `free-move` chỉ có Xe của người học, không có Vua đối thủ, 3 Tốt mục tiêu, **WHEN** người học ăn hết 3 Tốt bằng các nước Xe hợp lệ đi liên tiếp, **THEN** tính đúng.

**Kiểm tra dữ liệu lúc build**

16. **[Build]** **GIVEN** bài tập có FEN cho đối thủ đi trước, hoặc vị trí bắt đầu đã chiếu hết, hoặc đã thỏa mục tiêu, **WHEN** chạy build, **THEN** build thất bại cho cả ba trường hợp.
17. **[Build]** **GIVEN** một khóa i18n dùng trong dữ liệu bài nhưng không có trong file chuỗi, **WHEN** chạy build, **THEN** build thất bại và báo khóa đó.
18. **[Build]** **GIVEN** một id trong `published-ids` bị xóa khỏi dữ liệu, **WHEN** chạy build, **THEN** build thất bại; **GIVEN** bài `retired` không có `replacedBy`, **THEN** build thất bại.
19. **[Build]** **GIVEN** bài đã xuất bản, **WHEN** đổi một nước trong `line` mà không tăng `version`, **THEN** build thất bại vì hash đáp án đổi; **WHEN** chỉ sửa chữ trong file chuỗi, **THEN** build qua và `version` giữ nguyên.

**Công thức**

20. **[Unit]** **GIVEN** người học có Vua, Xe, 2 Tốt; đối thủ có Vua, Mã, **WHEN** tính `material_balance`, **THEN** = +4; **GIVEN** vị trí ban đầu của ván cờ, **THEN** = 0.
21. **[Unit]** **GIVEN** `material-gain(3)`, cân bằng bắt đầu 0, **WHEN** Hậu ăn Mã được bảo vệ và đối thủ ăn lại Hậu, **THEN** chưa đạt; **WHEN** ăn Mã không được bảo vệ và đối thủ đi nước khác, **THEN** đạt.
22. **[Unit] (biên)** **GIVEN** `material-gain(1)`, **WHEN** ăn một Tốt không được bảo vệ, **THEN** đạt; **GIVEN** `n = 0`, **WHEN** chạy build, **THEN** build thất bại.
23. **[Build] (biên)** Số bài luyện tập 4 → thất bại, 5 → qua, 8 → qua, 9 → thất bại; số bài kiểm tra 2 → thất bại, 3 → qua, 5 → qua, 6 → thất bại.
24. **[Unit] (biên)** **GIVEN** bài `play-to-goal` hoặc `free-move` có `maxMoves = 1`, **WHEN** đạt mục tiêu ở nước thứ 1, **THEN** tính đúng (không tính thất bại); **WHEN** nước thứ 1 chưa đạt, **THEN** thất bại; **GIVEN** `maxMoves` là 0 hoặc 51, **WHEN** chạy build, **THEN** build thất bại.

**Nội dung**

25. **[Playtest]** **GIVEN** một bài `play-to-goal` sắp chuyển sang `published`, **WHEN** tác giả chơi thử 3 ván ở đúng mức sức mạnh đã chọn, **THEN** ít nhất 2 ván đạt mục tiêu trong `maxMoves` và kết quả từng ván được ghi vào `production/qa/` trước khi xuất bản.

**Mục tiêu, tra cứu và hash (bổ sung sau review)**

26. **[Unit]** **GIVEN** `material-gain(3)`, `maxMoves = 1`, **WHEN** người học ăn Mã không được bảo vệ và đối thủ đáp nước khác, **THEN** đạt (nước đáp được chơi trước khi xét giới hạn nước); **WHEN** đối thủ ăn lại quân vừa ăn, **THEN** thất bại.
27. **[Unit]** **GIVEN** `play-to-goal` với `material-gain(3)`, `maxMoves = 3`, **WHEN** người học được +3 ở nước 1 nhưng mất lại ở nước 3 trước điểm đo cuối, **THEN** thất bại (không chốt sớm); **GIVEN** mục tiêu `checkmate`, **THEN** đạt ngay tại nước chiếu hết.
28. **[Unit]** **GIVEN** bài `find-move` có mục tiêu `material-gain`, **WHEN** người học đi nước ngoài danh sách, **THEN** tính sai và tra `refutations` trả về `line` của tác giả hoặc danh sách rỗng (Xem hậu quả tự hỏi Stockfish); lối tắt hoàn thành ngay không áp dụng.
29. **[Build]** **GIVEN** bài `free-move` có `goal = material-gain`, hoặc bài `find-move` thiếu `goal`, **WHEN** chạy build, **THEN** build thất bại và báo bài tập đó.
30. **[Unit]** **GIVEN** chủ đề `T` có một bài `retired` ở bậc 1 và một bài `published` ở bậc 2, người học bậc 1, **WHEN** tra cứu `T`, **THEN** trả về bài bậc 2 với `aboveLevel = true`, không bao giờ trả bài `retired`.
31. **[Build]** **GIVEN** bài đã xuất bản, **WHEN** chỉ sửa chú thích mũi tên, `intro`, khóa gợi ý hoặc `refutations`, **THEN** build qua và `version` giữ nguyên; **WHEN** đổi `maxMoves` (của bài `play-to-goal`) hoặc thứ tự bài tập mà không tăng `version`, **THEN** build thất bại.
32. **[Unit]** **GIVEN** hai lần băm cùng dữ liệu bài với thứ tự khóa JSON khác nhau, **WHEN** tính hash đáp án, **THEN** hai hash giống nhau.
33. **[Unit]** **GIVEN** một khóa i18n bị thiếu lúc chạy, **WHEN** giao diện tra khóa, **THEN** bản production không hiện khóa (chữ bị ẩn), bản dev hiện `⟦khóa⟧`, và ghi đúng một dòng log lỗi (`i18n.md` quy tắc 6).

**Bổ sung sau design-review 2026-12-02**

34. **[Build]** **GIVEN** bậc 1 chỉ có bài `draft` hoặc `retired` cho chủ đề `defend-piece` (chưa có bài `published`), **WHEN** chạy build, **THEN** build thất bại và báo `defend-piece`; **WHEN** thêm một bài `published` với `primaryTheme = defend-piece` ở bậc 1, **THEN** build qua phần kiểm tra này.
35. **[Unit]** **GIVEN** chủ đề `T` có một bài `draft` ở bậc 1 và không bài `published` nào, **WHEN** tra cứu `T`, **THEN** trả về "không có bài", không bao giờ trả bài `draft`.
36. **[Build]** **GIVEN** bài `find-move` khai báo `maxMoves`, hoặc bài `play-to-goal` thiếu `maxMoves`, **WHEN** chạy build, **THEN** build thất bại và báo bài tập đó; **GIVEN** `find-move` không có `maxMoves`, **WHEN** người học đi hết các lượt trong `line`, **THEN** bài tập kết thúc.
37. **[Build]** **GIVEN** bài `free-move` có Vua đối thủ, **WHEN** chạy build, **THEN** build thất bại; **GIVEN** bài `free-move` mà người học không có nước hợp lệ nào ở vị trí đầu, **THEN** build thất bại; **GIVEN** bài `free-move` chỉ có Xe người học và các Tốt mục tiêu (không Vua nào), **THEN** build qua và không bị coi là "ván đã kết thúc".
38. **[Build]** **GIVEN** bài `find-move` có mục tiêu `material-gain`, lượt cuối có 2 nước chấp nhận nhưng chỉ 1 nước có nước đáp trong `line`, **WHEN** chạy build, **THEN** build thất bại; **GIVEN** cùng tình huống nhưng mục tiêu là `checkmate`, **THEN** build qua.
39. **[Build]** **GIVEN** bài đã xuất bản, **WHEN** tăng `version` kèm đổi nước trong `line`, **THEN** build thường qua, in cảnh báo `version` khác `published-ids`, và `published-ids` **không** bị ghi; **WHEN** build chạy lại không đổi gì, **THEN** `published-ids` vẫn không đổi (chỉ `publish` mới ghi, xem AC 46).

**Bổ sung sau design-review (lean) 2026-12-02**

40. **[Unit]** **GIVEN** `reach([e8, a8], all)` và người học có hai Xe, **WHEN** một Xe đứng e8 nhưng a8 trống, **THEN** chưa đạt; **WHEN** cả hai ô có quân người học đứng cùng lúc, **THEN** đạt; **GIVEN** `reach([e8, a8], any)`, **WHEN** một Xe tới e8, **THEN** đạt. **GIVEN** `capture-type(pawn, all)` với 3 Tốt đối thủ, **WHEN** ăn 2 Tốt, **THEN** chưa đạt; ăn đủ 3 **THEN** đạt.
41. **[Build]** **GIVEN** một mục tiêu thiếu tham số (ví dụ `reach` không có danh sách ô, `capture-type` không có số lượng), **WHEN** chạy build, **THEN** build thất bại và báo bài tập đó.
42. **[Build]** **GIVEN** bài `find-move` `published` có một đường đi được chấp nhận mà nước cuối không thỏa `goal` (ví dụ `checkmate` nhưng nước cuối chỉ chiếu), **WHEN** chạy build, **THEN** build thất bại; **WHEN** sửa đường đi đó để chiếu hết, **THEN** build qua.
43. **[Unit]** **GIVEN** `play-to-goal` `material-gain(3)`, **WHEN** người học ăn Mã miễn phí (+3) rồi ván hòa vì không đủ quân trước `maxMoves`, **THEN** đạt (ván kết thúc là điểm đo); **GIVEN** cùng bài nhưng mục tiêu `checkmate`, **THEN** hòa trước khi chiếu hết → thất bại.
44. **[Unit]** **GIVEN** bài `free-move` với một Tốt bị chặn là quân duy nhất của người học và mục tiêu `promote`, **WHEN** người học không còn nước hợp lệ, **THEN** bài tập thất bại ngay (không đợi `maxMoves`).
45. **[Build]** **GIVEN** bài `draft` có khóa i18n thiếu, **WHEN** chạy build, **THEN** build qua và in cảnh báo; **GIVEN** cùng lỗi ở bài `published`, **THEN** build thất bại; **WHEN** chạy bước `publish` cho bài `draft` còn cảnh báo, **THEN** `publish` bị từ chối.
46. **[Build]** **GIVEN** một bài chưa có trong `published-ids`, **WHEN** chạy build hoặc CI, **THEN** `published-ids` không bị ghi; **WHEN** tác giả chạy `publish` cho bài đó, **THEN** cặp `id → (version, hash)` được thêm; **WHEN** bài chuyển `retired`, **THEN** id vẫn còn trong danh sách.
47. **[Build]** **GIVEN** bài `play-to-goal` `published` khai báo mức `begginer-2` (không có trong bảng mức của Stockfish), **WHEN** chạy build, **THEN** build thất bại và báo tên mức đó; **WHEN** sửa thành `beginner-2`, **THEN** build qua phần kiểm tra này.

**Bổ sung sau design-review 2026-12-04** (kết quả review đầu tiên có log; sửa 2 blocker)

48. **[Build]** **GIVEN** bài `published` có `version` trong dữ liệu là 2 còn `published-ids` ghi 1, **WHEN** chạy build thường, **THEN** build qua kèm cảnh báo nêu `id` bài; **WHEN** chạy bản build phát hành, **THEN** build thất bại và báo `id` đó; **WHEN** tác giả chạy `publish` rồi chạy lại bản build phát hành, **THEN** qua. **GIVEN** `version` bằng nhau và hash khác, **THEN** cả hai loại build đều thất bại (quy tắc 11).
49. **[Build]** **GIVEN** bài `find-move` `published` có `refutations` lần lượt: (a) `line` rỗng, (b) một nước không hợp lệ ở nước thứ 2 của `line`, (c) `move` nằm trong danh sách chấp nhận, (d) `turn` = 3 khi bài chỉ có 2 lượt, (e) `move` hoàn thành ngay mục tiêu, (f) `move` không hợp lệ ở vị trí của lượt đó, (g) `path` có độ dài khác `turn − 1` hoặc chứa nước không được chấp nhận, **WHEN** chạy build, **THEN** cả 7 đều làm build thất bại và báo bài tập cùng mục `refutations` đó; **GIVEN** cùng 7 lỗi ở bài `draft`, **THEN** build qua và in 7 cảnh báo; **GIVEN** `refutations` hợp lệ trên bài `play-to-goal`, **THEN** build thất bại (chỉ `find-move` có). **GIVEN** bài `find-move` có 2 nước chấp nhận A, B ở lượt 1 (nước đáp khác nhau) và hai mục cùng (`turn` 2, `move` X) với `path` [A] và [B], mỗi `line` hợp lệ trên vị trí của đường đi đó, **THEN** build qua; **GIVEN** `line` của mục `path` [A] chỉ hợp lệ trên vị trí của đường [B], **THEN** build thất bại.
50. **[Unit]** **GIVEN** `play-to-goal` `material-gain(3)`, người học có Tốt ở hàng 7 không bị chặn và không có quân nào để bắt, **WHEN** phong cấp thành Hậu và đối thủ đáp nước khác, **THEN** đạt (+8 ≥ 3; phong cấp được tính, Formulas 2).

**Bổ sung sau design-review lần hai 2026-12-04** (danh mục thói quen)

51. **[Build]** **GIVEN** bài `published` có bài tập với `habitHints = [habit.foo]` mà `habit.foo` không có trong danh mục thói quen, **WHEN** chạy build, **THEN** build thất bại và báo khóa đó cùng bài tập; **GIVEN** một mục của danh mục thiếu khóa `.desc` trong file chuỗi, **THEN** build thất bại và báo khóa thiếu; **GIVEN** `habitHints = [habit.opponent-wants]` và danh mục đủ khóa, **THEN** build qua phần kiểm tra này.

**Bổ sung sau design-review lần ba và lần tư 2026-12-04** (khóa `refutations` có `path`: AC 10 và 49 đã cập nhật; EX_MIN/EX_MAX đăng ký ở registry; AC 52–54 mới)

52. **[Build]** **GIVEN** bài `find-move` `published` mục tiêu `capture-on(e5)`, `line` 2 lượt, nước chấp nhận ở lượt 1 đã ăn quân trên e5, **WHEN** chạy build, **THEN** build thất bại và báo bài tập đó (mục tiêu thỏa trước lượt cuối); **WHEN** cắt `line` còn 1 lượt, **THEN** build qua phần kiểm tra này; **GIVEN** cùng lỗi ở bài `draft`, **THEN** chỉ cảnh báo.
53. **[Unit]** **GIVEN** chủ đề `T` không có bài `published` ở bậc ≤ `L`, và có hai bài `published` cùng bậc nhỏ nhất trên `L` với `order` 3 và 1, **WHEN** tra cứu `T`, **THEN** trả về bài `order` 1 với `aboveLevel = true`.
54. **[Build]** **GIVEN** `published-ids` ghi bài `version` 2, **WHEN** dữ liệu có `version` 1 (hash giống hoặc khác), **THEN** cả build thường lẫn bản build phát hành thất bại và báo `id` đó.
55. **[Build]** (cross-review 2026-12-10, P3-02) **GIVEN** bài `published` có một bài `play-to-goal` trong `checkExercises`, **WHEN** chạy build, **THEN** build thất bại và báo `id` bài; **GIVEN** cùng bài đó ở `draft`, **THEN** chỉ cảnh báo.
56. **[Build]** (ADR-0006, 2026-12-11; Open Questions 11) **GIVEN** bài `published` có một bài tập `find-move` mà hai đường đi được chấp nhận dài 2 và 3 lượt của người học, **WHEN** chạy build, **THEN** build thất bại và báo `id` bài; **GIVEN** cùng bài đó ở `draft`, **THEN** chỉ cảnh báo.

**Không tự động hóa được:** gợi ý thói quen không lộ đáp án (quy tắc 6) — mục trong
checklist duyệt bài.

> `qa-lead` lens applied in-session (Lean mode: no agent spawned).

## Open Questions

Concept chưa có lịch cụ thể, nên mốc giải quyết ghi theo sự kiện thay cho ngày.

| # | Câu hỏi | Ai trả lời | Khi nào |
|---|---|---|---|
| 1 | ~~Khi `version` của bài tăng, người học đã đạt có giữ trạng thái đạt không?~~ **Đã giải quyết 2026-12-07:** giữ đạt khi `version` tăng; đạt chuyển theo `replacedBy` (`mastery-check.md` Core Rule 3, Edge Cases) | GDD Kiểm tra thành thạo | Xong |
| 2 | ~~Thư viện luật cờ có hỗ trợ vị trí không có Vua đối thủ và người học đi liên tiếp không?~~ **Đã giải quyết 2026-12-02:** có, xem `chess-rules.md` Core Rules 10–12 | GDD Luật cờ | Xong |
| 3 | Danh sách chính xác 6–8 bài của bậc 1 (danh mục mới có 6 chủ đề) | Tác giả giáo trình | Trước khi soạn nội dung MVP |
| 4 | Mỗi bậc ứng với mốc Elo nào (từ concept); có cần trường cho bậc không | Giáo trình | Vertical Slice |
| 5 | Định dạng file và cách tải dữ liệu (bundle hay theo bậc) — đề xuất ở ADR-0006 (Proposed): mỗi bài một file JSON, gói hết bài `published`/`retired` vào bundle | ADR (`/architecture-decision`) | Trước khi code hệ này |
| 6 | Kho puzzle Lichess có thật là CC0 không | GDD Kho bài tập | Trước Alpha |
| 7 | Có cần người thứ hai duyệt nội dung các bậc cao không | Chủ dự án | Trước khi soạn bậc 3 |
| 8 | ~~Ai sở hữu bảng ánh xạ loại lỗi → chủ đề: Giáo trình hay Phát hiện lỗi~~ **Đã giải quyết 2026-12-03:** Phát hiện lỗi sở hữu bảng (`mistake-detection.md` Core Rule 7); Giáo trình đọc lúc build (quy tắc 10) | GDD Phát hiện lỗi | Xong |
| 9 | Bài tập nhập từ Kho bài tập có tính vào trần 8 bài luyện tập mỗi bài không | GDD Kho bài tập | Trước Alpha |
| 10 | Bài còn khóa ở màn phân tích: có cần cách xem trước (preview) không | GDD Phân tích sau ván / Kiểm tra thành thạo | Khi viết các GDD đó |
| 11 | Build có từ chối `find-move` mà các đường đi chấp nhận có số lượt khác nhau không (Core Rule 7 nói mọi đường đi cùng số lượt, nhưng Core Rule 10 chưa có kiểm tra)? Đề xuất: thêm vào Core Rule 10 kèm một AC. *Đã thêm 2026-12-11 (quy tắc 10, AC 56) theo ADR-0006 (Proposed)* | Giáo trình | Trước khi viết ADR định dạng file / code bước build |
| 12 | Bài `retired` bị thay tiếp (A → B, rồi B → C): `replacedBy` của A trỏ tới bài `retired` thì build thất bại, mà bài `retired` không chuyển tiếp. Cho phép sửa `replacedBy` của bài `retired`, hay lần theo chuỗi tới bài `published`? Cần chặn vòng. *Ghi chú 2026-12-07:* Kiểm tra thành thạo lần theo chuỗi tới bài `published` và chặn vòng (`mastery-check.md` Core Rule 3, Edge Cases); nếu Giáo trình cấm chuỗi thì quy tắc đó vẫn đúng | Giáo trình | Trước khi retire bài đầu tiên |
| 13 | Trường `level` của bài là `id` hay `order` của bậc? Tra cứu (Core Rule 5) so sánh bậc dưới dạng số nên phải chọn một. *Đề xuất ở ADR-0006 (Proposed): `level` là `id` của bậc; so sánh qua `order` của bậc đó* | Giáo trình | Trước khi viết ADR định dạng file |
| 14 | Core Rule 7 nói mỗi nước chấp nhận có đúng một nước đáp, còn Edge Cases chỉ bắt lượt cuối có nước đáp khi mục tiêu là `material-gain`. Ghi ngoại lệ vào Core Rule 7 và ghi "kết thúc sớm bằng lối tắt" vào cột "Kết thúc khi" của bảng | Giáo trình | Lần sửa GDD kế tiếp |
