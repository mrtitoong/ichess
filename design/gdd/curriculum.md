# Giáo trình & dữ liệu bài học (Curriculum)

> **Status**: In Design
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-11-30
> **Last Verified**: 2026-11-30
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
     tra thành thạo quyết.
3. **Danh mục chủ đề** là danh sách mã chủ đề cố định. Mỗi mã có khóa tên và khóa
   mô tả. Chủ đề **cắt ngang các bậc**: cùng một chủ đề có thể là `primaryTheme`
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

   Ba loại lỗi của MVP ánh xạ về chủ đề như sau:

   | Loại lỗi | Chủ đề |
   |---|---|
   | Quân bị treo | `defend-piece` |
   | Bỏ lỡ bắt quân | `capture` |
   | Bỏ lỡ chiếu hết 1 nước | `checkmate-basic` |

   Phát hiện lỗi sở hữu việc *nhận ra* lỗi. Giáo trình sở hữu *mã chủ đề* mà lỗi
   trỏ tới.
5. **Dẫn một lỗi về bài học.** Cho mã chủ đề `T` và bậc hiện tại của người học
   `L`:
   0. Chỉ xét bài có `status = published`. Bài `draft` và `retired` không bao giờ
      được trả về.
   1. Lấy các bài có `primaryTheme = T`.
   2. Chọn bài có bậc lớn nhất nhưng không vượt quá `L`. Nếu có nhiều bài cùng
      bậc thì lấy bài có `order` nhỏ nhất.
   3. Không có bài nào ở bậc ≤ `L` thì lấy bài có bậc nhỏ nhất trong số còn lại.
   4. Không có bài nào có `primaryTheme = T` thì làm lại các bước trên với
      `secondaryThemes`.
   5. Vẫn không có thì trả về "không có bài".

   Kết quả trả về gồm bài và cờ `aboveLevel`. Hệ này **không biết** bài đã mở khóa
   hay chưa (việc của Kiểm tra thành thạo): Phân tích sau ván tự hỏi Kiểm tra
   thành thạo, và nếu bài còn khóa thì chỉ hiện tên chủ đề, tên bài, vị trí trong
   lộ trình, không mở bài (xem Edge Cases).

**Bài tập**

6. Mỗi bài tập có: `id` (ổn định trong bài; khóa i18n của bài tập dùng `id` này,
   không dùng số thứ tự), `type`, `fen` (vị trí bắt đầu; bên đi trước lấy từ FEN),
   `goal` (mục tiêu, xem quy tắc 8; `select-square` không có `goal` vì đáp án là
   tập ô đúng), khóa đề bài, và danh sách khóa **gợi ý thói quen** như "Chiếu – Bắt – Đe dọa"
   (Pillar 4). Gợi ý **không bao giờ** chứa đáp án.
7. Có 4 dạng bài tập:
   - **`find-move` (tìm nước):** có `line` là chuỗi nước đi. Ở mỗi lượt của người
     học, có danh sách nước được chấp nhận; nước đáp của đối thủ theo kịch bản.
     Một nước **không có trong danh sách** vẫn được tính đúng nếu nó **hoàn thành
     ngay** mục tiêu của bài (ví dụ chiếu hết). Lý do: nếu nước đó chưa hoàn thành
     mục tiêu thì kịch bản không có nước đáp cho nó. Lối tắt này **chỉ áp dụng cho
     mục tiêu tức thời** (quy tắc 8). Mục tiêu `material-gain` cần nước đáp của đối
     thủ mà kịch bản không có cho nước ngoài danh sách, nên nước đó luôn tính sai.
     Có thể thêm `refutations`:
     nước trừng phạt do tác giả soạn cho các nước sai hay gặp. Nước sai không có
     trong đó thì hệ Xem hậu quả hỏi Stockfish.
   - **`select-square` (chọn ô/quân):** có câu hỏi và tập ô đúng. `selectMode` là
     `one` (chọn một ô đúng là đủ) hoặc `all` (phải chọn đủ mọi ô đúng, không chọn
     thừa).
   - **`play-to-goal` (đánh đến mục tiêu):** có mục tiêu, `maxMoves`, và **tên mức
     sức mạnh** của Stockfish như `beginner-1`. Số liệu thật của mỗi mức nằm trong
     hệ Tích hợp Stockfish.
   - **`free-move` (đi quân tự do):** không có đối thủ. Mục tiêu là đưa quân tới
     các ô đích hoặc ăn hết các quân mục tiêu. Có thể giới hạn bằng `maxMoves`.
8. **Các loại mục tiêu dùng chung:** `checkmate`, `capture-on(ô)`,
   `capture-type(loại quân)`, `reach(ô)`, `promote`, `material-gain(≥ n điểm)`.
   Giá trị quân dùng cho `material-gain` được định nghĩa ở Formulas.
   - **Mục tiêu tức thời:** `checkmate`, `capture-on`, `capture-type`, `reach`,
     `promote`. Đạt ngay sau nước của người học, một chiều: đã đạt là đạt.
   - **Mục tiêu đo sau nước đáp:** `material-gain`. Đo theo Formulas 2, **không chốt
     sớm**: chỉ tính ở điểm đo cuối của bài tập (xem Formulas 2 và 4).
   - **Mục tiêu nào dùng được cho dạng nào** (build kiểm tra):

     | Dạng | Mục tiêu cho phép |
     |---|---|
     | `find-move` | tất cả; `material-gain` chỉ khi mọi nước chấp nhận đều có nước đáp trong `line` |
     | `select-square` | không có `goal` (đáp án là tập ô đúng) |
     | `play-to-goal` | tất cả |
     | `free-move` | `reach`, `capture-on`, `capture-type`, `promote` (không có đối thủ nên không có `material-gain`) |

**Nội dung và kiểm tra**

9. Mọi chữ người học nhìn thấy đều là **khóa i18n** theo dạng
   `lesson.<lessonId>.<phần>.<n>`. File dữ liệu bài học không chứa chữ hiển thị.
10. **Kiểm tra lúc build.** Build thất bại nếu có bất kỳ lỗi nào sau đây:
    - FEN sai, hoặc vị trí không hợp lệ. Riêng bài `free-move` **bắt buộc** không
      có Vua đối thủ; "hợp lệ" cho dạng này do `chess-rules.md` định nghĩa (Core
      Rules 10).
    - Nước đi không hợp lệ.
    - `goal` không thuộc danh sách cho phép của dạng bài tập (quy tắc 8), hoặc thiếu
      `goal` (trừ `select-square`).
    - Mã chủ đề không có trong danh mục.
    - Thiếu khóa i18n.
    - Trùng `id`.
    - Một trong 3 chủ đề lỗi của MVP không có bài nào ở bậc 1.
    - Số bài tập nằm ngoài khoảng cho phép.
    - Một id có trong danh sách `published-ids` (lưu trong repo) biến mất; hoặc
      bài `retired` không có `replacedBy` trỏ tới một bài `published`.
    - Hash đáp án của một bài khác hash ghi trong `published-ids` mà `version`
      không tăng (quy tắc 11).

    Lý do: nội dung sai là điều làm người học bỏ app (concept, Target Player
    Profile).
11. **Sửa bài đã xuất bản.** Sửa chữ thì không tăng `version`. Sửa đáp án, vị trí
    hay số bài tập thì phải tăng `version`. Với người học đã đạt bài đó, hệ Kiểm
    tra thành thạo quyết định cách xử lý (xem Edge Cases).
    **Hash đáp án** của một bài chỉ tính trên các trường ảnh hưởng đáp án, theo danh
    sách đóng: với từng bài tập trong `exercises` và `checkExercises` — `type`, FEN,
    `line` (nước chấp nhận, nước đáp, `refutations`), ô đúng và `selectMode`,
    `goal`, `maxMoves`, mức sức mạnh — cùng **danh sách và thứ tự** các bài tập.
    **Không tính:** khóa i18n, `intro`, chú thích mũi tên/tô ô, khóa gợi ý. Nên sửa
    phần giới thiệu, chú thích hay gợi ý không bắt tăng `version`. Đầu vào của hash
    được chuẩn hóa trước khi băm: JSON với khóa sắp xếp theo thứ tự chữ cái, không
    khoảng trắng thừa, nước đi theo một ký pháp duy nhất, để kết quả giống nhau trên
    mọi máy. `published-ids` lưu cặp `id → (version, hash)`; build cập nhật cặp này
    khi `version` tăng.

### States and Transitions

Giáo trình là dữ liệu tĩnh. Việc một bài bị khóa hay đã mở thuộc về hệ Kiểm tra
thành thạo. Bản thân bài chỉ có trạng thái nội dung:

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `draft` | Đang soạn, không đưa vào bản build cho người học | `published`, sau khi qua kiểm tra lúc build và được tác giả duyệt |
| `published` | Người học thấy | `published` kèm `version` + 1 khi sửa đáp án; `retired` khi có bài thay thế. **Không có** đường quay lại `draft` |
| `retired` | Ẩn khỏi lộ trình; tiến độ vẫn đọc được; bắt buộc có `replacedBy` | Không chuyển tiếp |

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu hợp đồng |
|---|---|---|---|
| Luật cờ | vào | Kiểm tra FEN, nước hợp lệ, nhận ra chiếu hết khi build và khi chấm mục tiêu | Luật cờ (`chess-rules.md`) |
| i18n | vào | Tra khóa → chữ | i18n *(tạm)* |
| Tích hợp Stockfish | tham chiếu | Tên mức sức mạnh cho `play-to-goal` | Stockfish |
| Phát hiện lỗi | ra | Danh mục chủ đề, bảng ánh xạ lỗi → chủ đề | Giáo trình |
| Trình chạy bài học | ra | Bài, các bước intro, bài tập, cách chấm | Giáo trình |
| Xem hậu quả | ra | `refutations` do tác giả soạn | Giáo trình |
| Kiểm tra thành thạo | ra | Thứ tự bài, `checkExercises`, `version` | Giáo trình |
| Phân tích sau ván | ra | Tra cứu chủ đề → bài (quy tắc 5) | Giáo trình |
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
| maxMoves | int | 1–50 | data file (per exercise) | Số nước tối đa của người học; build bắt buộc ≥ 1 |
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
  không có đường dẫn. Không thể xảy ra với 3 chủ đề lỗi MVP — kiểm tra lúc build
  bắt buộc mỗi chủ đề có bài ở bậc 1.
- **If nhiều bài cùng bậc có cùng `primaryTheme`**: chọn bài có `order` nhỏ nhất
  (quy tắc 5).

**Vị trí và dữ liệu bài tập (kiểm tra lúc build)**

- **If FEN của bài tập cho bên đi trước là đối thủ**: build thất bại. Bên đi trước
  luôn là người học.
- **If vị trí bắt đầu đã là ván kết thúc** (chiếu hết, hết nước đi): build thất bại.
- **If vị trí bắt đầu đã thỏa mục tiêu** (ví dụ quân đã ở ô đích của `reach`):
  build thất bại.
- **If một lượt chưa phải cuối trong `find-move` có nhiều nước được chấp nhận**:
  mỗi nước được chấp nhận phải có nước đáp riêng do tác giả ghi; thiếu thì build
  thất bại. Build kiểm tra nước đáp hợp lệ sau từng nước được chấp nhận.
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
  3 lần, thiếu quân chiếu hết, luật 50 nước, hoặc người học bị chiếu hết): bài tập
  thất bại.
- **If mục tiêu `play-to-goal` không đạt được trong `maxMoves` ở mức sức mạnh đã
  chọn**: build không phát hiện được; tác giả phải chơi thử trước khi xuất bản
  (Acceptance Criteria).

**Nội dung và phiên bản**

- **If runtime gặp khóa i18n bị thiếu**: hiện nguyên khóa và ghi log lỗi. Chỉ xảy ra
  khi kiểm tra lúc build bị bỏ qua.
- **If `version` của bài tăng sau khi người học đã đạt bài**: `lessonId` giữ nguyên
  nên tiến độ vẫn đọc được; giữ trạng thái đạt hay bắt làm lại do **Kiểm tra thành
  thạo** quyết (Open Questions).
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
| i18n | **Cứng** | Khóa `lesson.<lessonId>.<phần>.<n>`; build kiểm tra khóa tồn tại | Chưa có — hợp đồng tạm |
| Tích hợp Stockfish | **Mềm** | Chỉ tham chiếu *tên* mức sức mạnh (`beginner-1`…); thiếu thì riêng `play-to-goal` không chạy, 3 dạng còn lại vẫn chạy | Chưa có |

**Downstream (phụ thuộc vào hệ này)**

| Hệ | Loại | Đọc gì | Tier |
|---|---|---|---|
| Phát hiện chủ đề lỗi | Cứng | Danh mục chủ đề, bảng ánh xạ lỗi → chủ đề | MVP |
| Xem hậu quả & tua lại | Mềm | `refutations`; không có thì hỏi Stockfish | MVP |
| Trình chạy bài học | Cứng | Bài, intro, bài tập, cách chấm theo 4 dạng | MVP |
| Kiểm tra thành thạo & mở khóa | Cứng | Thứ tự bài, `checkExercises`, `version` | MVP |
| Phân tích sau ván | Cứng | Tra cứu chủ đề → bài (quy tắc 5), cờ `aboveLevel`. Trạng thái khóa lấy riêng từ Kiểm tra thành thạo | MVP |
| Bản đồ thành thạo | Cứng | Danh mục chủ đề, các bậc | VS |
| Công cụ soạn bài | Cứng | Ghi file đúng định dạng, qua kiểm tra lúc build | VS |
| Kho bài tập | Cứng | Dùng chung định dạng bài tập và danh mục chủ đề | Alpha |
| Bài xếp lớp | Cứng | Danh sách bậc, `checkExercises` | FV |

**Bidirectional:** chưa hệ nào ở trên có GDD. Khi viết từng GDD đó, mục
Dependencies của nó **phải ghi** quan hệ với Giáo trình.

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
| `chess-rules.md` | Kiểm tra FEN/nước đi, vị trí `free-move` | Dependencies |
| i18n *(chưa có GDD)* | Định dạng khóa chuỗi | Core Rules 9 — hợp đồng tạm |
| Tích hợp Stockfish *(chưa có GDD)* | Tên mức sức mạnh | Core Rules 7 |

## Acceptance Criteria

Loại: **[Unit]** Vitest tự động (Stockfish giả qua dependency injection) ·
**[Build]** test cho bước kiểm tra lúc build · **[Playtest]** tác giả chơi thử, ghi kết quả.

**Cấu trúc và danh mục chủ đề**

1. **[Unit]** **GIVEN** một bậc có 3 bài với `order` 3, 1, 2 trong file, **WHEN** nạp giáo trình, **THEN** danh sách bài trả về theo thứ tự 1, 2, 3.
2. **[Build]** **GIVEN** hai bài cùng `id`, **WHEN** chạy build, **THEN** build thất bại và thông báo ghi `id` bị trùng.
3. **[Build]** **GIVEN** một bài có `primaryTheme` không có trong danh mục, **WHEN** chạy build, **THEN** build thất bại và báo mã chủ đề đó.
4. **[Build]** **GIVEN** bậc 1 không có bài nào `primaryTheme = defend-piece`, **WHEN** chạy build, **THEN** build thất bại và báo `defend-piece` (tương tự `capture`, `checkmate-basic`).

**Tra cứu chủ đề → bài**

5. **[Unit]** **GIVEN** chủ đề `T` có bài ở bậc 2 và bậc 4, người học ở bậc 3, **WHEN** tra cứu `T`, **THEN** trả về bài bậc 2 với `aboveLevel = false`.
6. **[Unit]** **GIVEN** `T` chỉ có bài ở bậc 2, người học ở bậc 1, **WHEN** tra cứu, **THEN** trả về bài bậc 2 với `aboveLevel = true`.
7. **[Unit]** **GIVEN** không bài nào `primaryTheme = T` nhưng 1 bài có `T` trong `secondaryThemes`, **WHEN** tra cứu, **THEN** trả về bài đó; **GIVEN** không bài nào gắn `T`, **THEN** trả về "không có bài".
8. **[Unit]** **GIVEN** hai bài cùng bậc cùng `primaryTheme` với `order` 4 và 2, **WHEN** tra cứu, **THEN** trả về bài `order` 2.

**Bài tập**

9. **[Unit]** **GIVEN** bài `find-move` chiếu hết 1 nước có 2 nước chiếu hết, danh sách chỉ ghi 1, **WHEN** người học đi nước còn lại, **THEN** tính đúng và bài tập kết thúc.
10. **[Unit]** **GIVEN** bài `find-move` có `refutation` cho nước X, **WHEN** người học đi X, **THEN** tính sai và trả về đúng nước trừng phạt của tác giả; **WHEN** đi nước sai Y không có `refutation`, **THEN** tính sai và báo "cần Stockfish" cho Xem hậu quả.
11. **[Unit]** **GIVEN** bài mục tiêu `checkmate`, **WHEN** người học đi nước dẫn tới hết nước (stalemate), **THEN** tính sai.
12. **[Build]** **GIVEN** một lượt chưa phải cuối có 2 nước được chấp nhận nhưng chỉ 1 nước có nước đáp, **WHEN** chạy build, **THEN** build thất bại.
13. **[Unit]** **GIVEN** `select-square` chế độ `one`, ô đúng e4, **WHEN** chọn d4, **THEN** tính sai ngay; **GIVEN** chế độ `all`, ô đúng {e4, d5, f6}, **WHEN** chọn {e4, d5} rồi bấm "Xong", **THEN** tính sai; **WHEN** chọn {e4, d5, f6} rồi "Xong", **THEN** tính đúng.
14. **[Unit]** **GIVEN** bài `play-to-goal` với Stockfish giả ép hòa lặp 3 lần, **WHEN** ván hòa trước khi đạt mục tiêu, **THEN** bài tập thất bại.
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
24. **[Unit] (biên)** **GIVEN** `maxMoves = 1`, **WHEN** đạt mục tiêu ở nước thứ 1, **THEN** tính đúng (không tính thất bại); **WHEN** nước thứ 1 chưa đạt, **THEN** thất bại; **GIVEN** `maxMoves` là 0 hoặc 51, **WHEN** chạy build, **THEN** build thất bại.

**Nội dung**

25. **[Playtest]** **GIVEN** một bài `play-to-goal` sắp chuyển sang `published`, **WHEN** tác giả chơi thử 3 ván ở đúng mức sức mạnh đã chọn, **THEN** ít nhất 2 ván đạt mục tiêu trong `maxMoves` và kết quả từng ván được ghi vào `production/qa/` trước khi xuất bản.

**Mục tiêu, tra cứu và hash (bổ sung sau review)**

26. **[Unit]** **GIVEN** `material-gain(3)`, `maxMoves = 1`, **WHEN** người học ăn Mã không được bảo vệ và đối thủ đáp nước khác, **THEN** đạt (nước đáp được chơi trước khi xét giới hạn nước); **WHEN** đối thủ ăn lại quân vừa ăn, **THEN** thất bại.
27. **[Unit]** **GIVEN** `play-to-goal` với `material-gain(3)`, `maxMoves = 3`, **WHEN** người học được +3 ở nước 1 nhưng mất lại ở nước 3 trước điểm đo cuối, **THEN** thất bại (không chốt sớm); **GIVEN** mục tiêu `checkmate`, **THEN** đạt ngay tại nước chiếu hết.
28. **[Unit]** **GIVEN** bài `find-move` có mục tiêu `material-gain`, **WHEN** người học đi nước ngoài danh sách, **THEN** tính sai và chuyển sang `refutations` hoặc "cần Stockfish" (lối tắt hoàn thành ngay không áp dụng).
29. **[Build]** **GIVEN** bài `free-move` có `goal = material-gain`, hoặc bài `find-move` thiếu `goal`, **WHEN** chạy build, **THEN** build thất bại và báo bài tập đó.
30. **[Unit]** **GIVEN** chủ đề `T` có một bài `retired` ở bậc 1 và một bài `published` ở bậc 2, người học bậc 1, **WHEN** tra cứu `T`, **THEN** trả về bài bậc 2 với `aboveLevel = true`, không bao giờ trả bài `retired`.
31. **[Build]** **GIVEN** bài đã xuất bản, **WHEN** chỉ sửa chú thích mũi tên, `intro` hoặc khóa gợi ý, **THEN** build qua và `version` giữ nguyên; **WHEN** đổi `maxMoves` hoặc thứ tự bài tập mà không tăng `version`, **THEN** build thất bại.
32. **[Unit]** **GIVEN** hai lần băm cùng dữ liệu bài với thứ tự khóa JSON khác nhau, **WHEN** tính hash đáp án, **THEN** hai hash giống nhau.
33. **[Unit]** **GIVEN** một khóa i18n bị thiếu lúc chạy, **WHEN** giao diện tra khóa, **THEN** hiện nguyên khóa và ghi đúng một dòng log lỗi.

**Không tự động hóa được:** gợi ý thói quen không lộ đáp án (quy tắc 6) — mục trong
checklist duyệt bài.

> `qa-lead` lens applied in-session (Lean mode: no agent spawned).

## Open Questions

Concept chưa có lịch cụ thể, nên mốc giải quyết ghi theo sự kiện thay cho ngày.

| # | Câu hỏi | Ai trả lời | Khi nào |
|---|---|---|---|
| 1 | Khi `version` của bài tăng, người học đã đạt có giữ trạng thái đạt không? | GDD Kiểm tra thành thạo | Khi viết GDD đó (thứ tự #8) |
| 2 | ~~Thư viện luật cờ có hỗ trợ vị trí không có Vua đối thủ và người học đi liên tiếp không?~~ **Đã giải quyết 2026-12-02:** có, xem `chess-rules.md` Core Rules 10–12 | GDD Luật cờ | Xong |
| 3 | Danh sách chính xác 6–8 bài của bậc 1 (danh mục mới có 6 chủ đề) | Tác giả giáo trình | Trước khi soạn nội dung MVP |
| 4 | Mỗi bậc ứng với mốc Elo nào (từ concept); có cần trường cho bậc không | Giáo trình | Vertical Slice |
| 5 | Định dạng file và cách tải dữ liệu (bundle hay theo bậc) | ADR (`/architecture-decision`) | Trước khi code hệ này |
| 6 | Kho puzzle Lichess có thật là CC0 không | GDD Kho bài tập | Trước Alpha |
| 7 | Có cần người thứ hai duyệt nội dung các bậc cao không | Chủ dự án | Trước khi soạn bậc 3 |
| 8 | Ai sở hữu bảng ánh xạ loại lỗi → chủ đề: Giáo trình (như Core Rules 4) hay Phát hiện lỗi | GDD Phát hiện lỗi | Khi viết GDD đó (#5) |
| 9 | Bài tập nhập từ Kho bài tập có tính vào trần 8 bài luyện tập mỗi bài không | GDD Kho bài tập | Trước Alpha |
| 10 | Bài còn khóa ở màn phân tích: có cần cách xem trước (preview) không | GDD Phân tích sau ván / Kiểm tra thành thạo | Khi viết các GDD đó |
