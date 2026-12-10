# Tích hợp Stockfish

> **Status**: Approved (re-review 2026-12-04, lean; 7 recommended revisions pending)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-10 (ADR-0003 sync: `evaluate` removed, crash in `ready`)
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 1 — Hậu quả dạy tốt hơn lời nói (nước trừng phạt); Pillar 5 — Đấu thật là đấu thật (đối thủ AI)

## Summary

Tích hợp Stockfish là lớp engine cờ của iChess. Nó chạy Stockfish 19 trong một Web
Worker, các hệ khác giao tiếp với nó chỉ bằng FEN và nước UCI. Nó tìm nước trừng phạt
và đánh giá vị trí ở sức mạnh tối đa (Xem hậu quả, Phát hiện lỗi), và chọn nước cho
bot ở các mức `beginner-1…4` qua một lớp giảm sức tự viết, vì mức yếu nhất có sẵn của
Stockfish vẫn quá mạnh cho người mới. Người học không thấy hệ này, chỉ thấy một đối
thủ vừa sức và hậu quả hiện ra trên bàn.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `Luật cờ` (thư viện ngoài: stockfish 19.0.1, GPL-3.0)

## Overview

Tích hợp Stockfish là lớp engine cờ của iChess. Nó chạy Stockfish 19 (bản WASM
lite, một luồng) trong một Web Worker riêng, để việc tính toán không làm đứng giao
diện. Các hệ khác chỉ giao tiếp với nó bằng **FEN gửi vào, nước UCI và điểm đánh
giá trả ra**, không biết gì về giao thức UCI hay về worker. Nó cung cấp ba việc:

- **Tìm nước tốt nhất**: cho Xem hậu quả (tìm nước trừng phạt) và Phát hiện lỗi.
- **Đánh giá vị trí**: cho Phát hiện lỗi (Phân tích sau ván dùng kết quả của Phát
  hiện lỗi, không gọi engine trực tiếp).
- **Chọn nước theo mức sức mạnh đã đặt tên** (`beginner-1`…): cho Đấu với AI và
  bài `play-to-goal` của Giáo trình.

Mọi nước engine trả về đều được Luật cờ kiểm tra lại trước khi áp dụng. Nếu không
có hệ này, app không có đối thủ để đánh và không tìm được nước trừng phạt cho những
lỗi mà tác giả bài học chưa soạn sẵn. Khi đó Pillar 1 chỉ còn đúng ở các bài đã soạn
trước. Người học không bao giờ thấy engine. Họ chỉ thấy một đối thủ vừa sức và một
hậu quả hiện ra trên bàn.

*(→ sẽ thành ADR: giấy phép GPL-3.0 và cách đóng gói worker/wasm với Vite.)*

## Detailed Design

### Core Rules

1. **Một engine, một worker.** Hệ chạy đúng một Web Worker chứa `stockfish` 19.0.1
   bản lite single-thread (`stockfish-19-lite-single.js` + `.wasm`, ≈1.8 MB). Bản
   này không cần header cross-origin isolation. Worker được nạp ngầm ngay khi app
   mở, không đợi đến yêu cầu đầu tiên, để lần dùng đầu không phải chờ.
2. **Hợp đồng vào/ra.** Hệ khác gửi **yêu cầu** gồm: FEN (6 trường), loại yêu cầu,
   tham số, `owner` (tên hệ gửi), và tùy chọn `moves`: danh sách nước UCI đã đi từ
   lần bắt quân hoặc đi tốt gần nhất. Khi có `moves`, FEN là vị trí **trước** các nước
   đó và engine nhận `position fen … moves …`, nhờ vậy nó thấy được vị trí lặp. Hệ trả
   về **kết quả**: nước UCI viết thường, điểm, độ sâu đã đạt, và PV (chuỗi nước dự
   kiến) nếu có. Không hệ nào được gửi lệnh UCI thô.
3. **Chỉ nhận FEN đã qua Luật cờ.** FEN phải được Luật cờ kiểm tra hợp lệ trước khi
   gửi. Vị trí của chế độ `free-move` (không có Vua đối phương) **không bao giờ**
   được gửi cho engine, vì Stockfish không xử lý được vị trí thiếu Vua.
4. **Hai loại yêu cầu:**
   - **`analyse`** (phân tích): sức mạnh tối đa (Skill 20, không giới hạn Elo),
     `MultiPV = k` (mặc định 1). Trả về k nước tốt nhất, mỗi nước kèm điểm và PV.
     Dùng cho Xem hậu quả (nước trừng phạt = nước số 1) và Phát hiện lỗi.
   - *(Bỏ `evaluate` ngày 2026-12-10, ADR-0003: nó chỉ là cách gọi tắt của `analyse`
     k = 1 và không hệ nào dùng. Cần điểm thì gọi `analyse` k = 1.)*
   - **`play`** (chọn nước cho bot): nhận **tên mức sức mạnh** (`beginner-1`…). Trả
     về đúng một nước do lớp giảm sức chọn (quy tắc 7).
5. **Ngân sách tìm của `analyse`:** dừng ở độ sâu `analysis_depth`, nhưng
   không quá `analysis_time_cap_ms`. Nếu hết giờ trước khi đạt độ sâu, hệ trả kết
   quả ở độ sâu đã đạt, kèm cờ `truncated = true` để hệ nhận biết kết quả chưa đủ
   sâu. `play` dùng `play_time_cap_ms` và cũng không bao giờ thất bại vì hết giờ: xem
   Edge Cases ("`play` hết giờ"). Trước mỗi yêu cầu, bảng hash được xóa (`ucinewgame`), để **cùng FEN và cùng
   tham số luôn cho cùng kết quả** trên mọi máy chạy đủ sâu.
6. **Quy ước điểm:** luôn tính theo **góc nhìn của Trắng** (dương là Trắng hơn), đổi
   dấu từ điểm UCI gốc vốn tính theo bên đến lượt. Có hai dạng: `cp` (centipawn)
   hoặc `mate` (số nước đến chiếu hết; dương là Trắng chiếu hết). Mỗi kết quả chỉ
   mang một trong hai dạng. **Riêng `play`:** lớp giảm sức đổi điểm của từng ứng viên
   về **góc nhìn của bên đến lượt** (đổi dấu nếu Đen đến lượt) trước khi tính `loss`
   (F2). Kết quả trả cho hệ gọi vẫn theo góc nhìn Trắng.
7. **Lớp giảm sức (cho `play`):** mỗi mức sức mạnh là một bộ tham số gồm: độ sâu
   tìm, số nước ứng viên `N` (MultiPV), ngưỡng chênh tối đa `maxLossCp` và xác suất
   đi sai `blunderChance`. Engine luôn chạy ở Skill 20: Skill thấp hơn dùng bộ
   ngẫu nhiên riêng của Stockfish, không truyền seed được, nên test không lặp lại
   được.
   - Engine tìm N nước tốt nhất.
   - Với xác suất `blunderChance`, bot chọn ngẫu nhiên một nước trong N ứng viên
     **mà không xét ngưỡng**.
   - Còn lại, bot chọn ngẫu nhiên đều trong các ứng viên kém nước tốt nhất không
     quá `maxLossCp`. Nước tốt nhất luôn nằm trong số này.
   - Nguồn ngẫu nhiên được **truyền vào** (dependency injection), nên test chạy với
     seed cố định.
   - Công thức chi tiết và số liệu từng mức nằm ở Formulas. Các mức cao hơn (sau
     MVP) có thể dùng thẳng `UCI_LimitStrength` + `UCI_Elo` (1320–3190).
8. **Hàng đợi:** mỗi lúc chỉ chạy một lần tìm, các yêu cầu xếp hàng theo thứ tự
   đến. Yêu cầu mới của cùng `owner` **hủy** yêu cầu cũ của owner đó: bỏ khỏi hàng
   đợi, hoặc gửi `stop` nếu đang chạy. Yêu cầu cũ **kết thúc ngay với trạng thái
   `cancelled`**, không mang kết quả. Kết quả engine trả muộn cho nó bị bỏ. Mọi hệ
   cũng có thể chủ động hủy yêu cầu của mình, với cùng cách kết thúc.
9. **Kiểm tra lại nước trả về:** mọi nước engine trả ra được Luật cờ kiểm tra lại
   trên vị trí của yêu cầu (FEN, sau khi áp dụng `moves` nếu có) rồi mới giao cho hệ
   yêu cầu. Nước không hợp lệ được ghi log `illegal-engine-move`. Với `analyse`,
   yêu cầu thất bại. Với `play`, hệ lấy ứng viên hợp lệ kế tiếp trong
   cùng danh sách MultiPV (Edge Cases). Hệ **không** bao giờ tìm lại.
10. **Vị trí đã kết thúc:** nếu FEN không còn nước hợp lệ nào (chiếu hết hoặc hết
    nước đi), hệ trả kết quả `no-move` ngay mà không hỏi engine. Ván hòa theo luật
    nhưng vẫn còn nước đi (thiếu quân chiếu hết, đồng hồ nửa nước ≥ 100) **không do hệ
    này xử lý**: Luật cờ báo ván đã kết thúc và hệ gọi không được gửi vị trí đó. Nếu
    vẫn nhận được, hệ trả `no-move` kèm loại hòa lấy từ Luật cờ, không hỏi engine.
11. **Tên mức không tồn tại:** `play` với tên mức không có trong bảng mức (Formulas)
    thì trả lỗi `unknown-level` ngay, **không** tự chọn mức thay thế. Việc bắt tên gõ
    nhầm từ trước, lúc build bài học, là của Giáo trình.

### States and Transitions

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `unloaded` | Chưa nạp | `loading` khi app mở |
| `loading` | Đang tải và khởi tạo lần đầu (đến `uciok`/`readyok`) | `ready` khi thành công; `failed` khi lỗi hoặc quá `engine_load_timeout_ms` |
| `ready` | Rảnh, hàng đợi rỗng | `searching` khi có yêu cầu; `restarting` khi worker crash và còn lượt khởi động lại (không yêu cầu nào thất bại); `failed` khi crash và hết lượt (quyết định 2026-12-10, ADR-0003) |
| `searching` | Đang chạy một lần tìm | `ready` khi xong và hàng đợi rỗng; `searching` (yêu cầu kế) khi hàng đợi còn; `stopping` khi bị hủy; `restarting` khi worker crash và còn lượt khởi động lại; `failed` khi worker crash và hết lượt |
| `stopping` | Đã gửi `stop`, chờ `bestmove` (sẽ bị bỏ) | `searching` hoặc `ready`; `restarting` / `failed` nếu worker crash lúc này (như `searching`) |
| `restarting` | Worker vừa crash, đang tạo worker mới (đến `readyok`) | `ready` khi thành công (hàng đợi giữ nguyên, chạy tiếp); `failed` khi lỗi hoặc quá `engine_load_timeout_ms` |
| `failed` | Engine không dùng được | Trạng thái cuối trong phiên; không có chuyển đi |

**Phiên** = một lần tải trang của app. `engine_restart_max` đếm số lần vào `restarting`
trong một phiên. **Hết giờ nạp lần đầu (`loading`) chuyển thẳng sang `failed`, không
bao giờ khởi động lại.**

Trong lúc `loading` và `restarting`, yêu cầu vẫn được xếp hàng. Khi vào `failed`, mọi
yêu cầu đang chờ thất bại với lỗi `engine-unavailable`. Khi crash dẫn tới `restarting`,
chỉ yêu cầu **đang chạy** thất bại; yêu cầu đang chờ được giữ.

### Interactions with Other Systems

| Hệ | Hướng | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Luật cờ | ra và vào | Ra: FEN để kiểm tra trước khi gửi; nước UCI để kiểm tra lại. Vào: hợp lệ hay không, danh sách nước hợp lệ (để phát hiện `no-move`) | Luật cờ (định dạng FEN/UCI) |
| Giáo trình | vào (tham chiếu) | Tên mức sức mạnh trong bài `play-to-goal` | Stockfish (danh sách tên) |
| Xem hậu quả & tua lại | ra | `analyse` k = 1, owner `consequence-replay`, **không kèm `moves`** (hệ này không có lịch sử nước đi); chỉ cho bài tập không có `refutation` | Stockfish |
| Phát hiện chủ đề lỗi | ra | `analyse` k = 1 trước và sau nước của người học, owner `mistake-detection:live` (kiểm tra trong ván) hoặc `mistake-detection:scan` (quét sau ván), kèm `moves`; gửi tuần tự trong từng owner; không dùng `evaluate` | Stockfish |
| Trình chạy bài học | ra | `play` theo tên mức của bài `play-to-goal`, owner `lesson-runner`, kèm `moves` (các nước từ FEN đầu bài tập); hủy khi bỏ phiên; `engine-unavailable` thì bài tập đó là `unavailable` (`lesson-runner.md` Core Rules 5, 9) | Stockfish |
| Đấu với AI (`ai-opponent.md`) | ra | `play` theo tên mức, owner `ai-opponent`, kèm `moves`; danh sách tên mức (màn thiết lập ván) và trạng thái engine (khóa nút Bắt đầu khi `failed`) (`ai-opponent.md` Core Rules 1–2; Màn hình chính đọc trạng thái engine qua Đấu với AI để khóa lối vào, `home-navigation.md` quy tắc 7). Thời gian "giả vờ nghĩ" của bot do Đấu với AI quyết, không phải hệ này | Stockfish |

**Pillar 5:** hệ này không có API "gợi ý" cho người học. Ở chế độ đấu thật, việc
không gọi `analyse` cho người học là trách nhiệm của hệ gọi.

*Phát hiện lỗi dùng `analyse` k = 1 kèm điểm (`mistake-detection.md`); Phân tích sau ván
không gọi engine trực tiếp (`post-game-analysis.md` quy tắc 10).*

*`systems-designer`, `gameplay-programmer`, `engine-programmer` không được tham vấn —
Lean mode. Xem lại thủ công trước khi vào production.*

## Formulas

### F1. Đổi điểm sang góc nhìn của Trắng

The score_white formula is defined as:

`score_white = (stm = w) ? s_uci : −s_uci`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `s_uci` | int | cp: không giới hạn trên lý thuyết; mate: ±1…±∞ | calculated (engine) | Điểm UCI gốc, tính theo bên đến lượt |
| `stm` | enum | `w` / `b` | calculated (FEN trường 2) | Bên đến lượt |

**Output Range:** giữ nguyên dạng (`cp` hoặc `mate`), chỉ đổi dấu. Không bao giờ xuất
hiện `mate 0`, vì vị trí đã kết thúc bị chặn từ trước ở Core Rule 10.
**Example:** FEN có Đen đến lượt, UCI trả `cp 85` → `score_white = −85` (Đen hơn
0,85 tốt).

### F2. Điểm so sánh được (`cmp`) và độ mất (`loss`) của ứng viên

The loss formula is defined as:

```
cmp(c)  = cp(c)                              nếu c là dạng cp
cmp(c)  = sign(m) × (MATE_CP − |m|)          nếu c là dạng mate m
loss(i) = cmp(best) − cmp(i)                 (cả hai tính theo góc nhìn bên bot)
```

**Bước đổi góc nhìn (bắt buộc trước F2):** điểm engine đã ở góc nhìn Trắng (F1). Với
`play`, nếu bot cầm Đen thì đổi dấu `cp` và `m` của mọi ứng viên trước khi áp F2. Sau
bước này ứng viên 1 luôn có `cmp` cao nhất, nên `loss ≥ 0`. Bỏ bước này khiến bot Đen
có `loss` âm cho mọi ứng viên và đi ngẫu nhiên.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `cp(c)` | int | thực tế khoảng −3000…3000 | calculated | Điểm cp của ứng viên, theo góc nhìn bên bot |
| `m` | int | ±1…±250 | calculated | Số nước đến chiếu hết |
| `MATE_CP` | int | 100000 | constant | Lớn hơn mọi điểm cp thực tế, để thắng chiếu hết luôn xếp trên và thua chiếu hết luôn xếp dưới mọi điểm cp |
| `loss(i)` | int | 0…2·MATE_CP | calculated | Ứng viên i kém nước tốt nhất bao nhiêu |

**Output Range:** `loss ≥ 0` vì `best` là ứng viên số 1. Bỏ lỡ chiếu hết hoặc đi vào
thế bị chiếu hết cho `loss` ≈ 100000, nên luôn vượt ngưỡng `maxLossCp`.
**Example:** best = `mate 2` → cmp = 99998. Ứng viên 2 = `cp 300` → loss = 99698,
bị loại trừ khi bot đi sai.

### F3. Chọn nước của bot (`play`)

The play_move formula is defined as:

```
N_eff = min(N, số nước hợp lệ)
C     = { i ∈ 1..N_eff : loss(i) ≤ maxLossCp }      (C luôn chứa i = 1)
r     = rng()                                       (lần gọi 1, rng truyền vào, [0,1))
nước  = r < blunderChance ? uniform(1..N_eff) : uniform(C)
uniform(S) = S[ floor(rng() × |S|) ]                (lần gọi 2)
```

Mỗi lần `play` gọi `rng` **đúng hai lần**, theo thứ tự trên, để test có seed cho cùng
kết quả ở mọi cách cài đặt.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `N` | int | 1–20 | data file (mức) | Số ứng viên (MultiPV) |
| `maxLossCp` | int | 0–500 | data file (mức) | Ngưỡng chênh khi không đi sai |
| `blunderChance` | float | 0.0–1.0 | data file (mức) | Xác suất bỏ qua ngưỡng |
| `depth` | int | 1–20 | data file (mức) | Độ sâu tìm của mức |
| `rng` | function | [0,1) | injected | Nguồn ngẫu nhiên |

**Output Range:** luôn là một trong N_eff nước đầu, không bao giờ là nước ngoài danh
sách engine trả.
**Biên:** N_eff = 1 → nước bắt buộc. `blunderChance` = 0 → chỉ chọn trong C.
`maxLossCp` = 0 → chỉ chọn các nước bằng điểm nước tốt nhất.
**Tham số làm tham số khác mất tác dụng:** N = 1 làm `blunderChance` và `maxLossCp`
vô nghĩa. `maxLossCp` ≥ loss của mọi ứng viên làm `blunderChance` vô nghĩa.
**Example:** `beginner-2` (N = 8, maxLossCp = 120, b = 0.3). Engine trả loss =
[0, 40, 90, 150, 300, 410, 700, 900] → C = {1, 2, 3}. r = 0.12 < 0.3 → chọn đều
trong 8 nước. r = 0.55 → chọn đều trong 3 nước.

### F4. Xác suất bot đi nước chiến thuật duy nhất (để hiệu chỉnh)

The p_tactic formula is defined as:

`P_tactic = (1 − blunderChance) + blunderChance / N_eff`

Áp dụng khi chỉ có một nước nằm trong ngưỡng, ví dụ ăn quân bỏ trống hoặc chiếu hết
1 nước, còn mọi nước khác có loss > maxLossCp.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| `blunderChance` | float | 0.0–1.0 | data file (mức) | Như F3 |
| `N_eff` | int | 1–20 | calculated | Như F3 |

**Output Range:** từ 1/N_eff (khi b = 1) đến 1 (khi b = 0).
**Example:** `beginner-1`: 0.5 + 0.5/12 ≈ **0.54**, tức bot bỏ lỡ chiếu hết 1 nước
khoảng 46% số lần. So với Skill 0 có sẵn của Stockfish 19 (đo 2026-12-02): chiếu hết
1 nước 20/20, ăn Hậu bỏ trống 14/20.

### Bảng mức sức mạnh MVP *(tạm; hiệu chỉnh khi chơi thử)*

| Tên | depth | N | maxLossCp | blunderChance | P_tactic | Lý do |
|---|---|---|---|---|---|---|
| `beginner-1` | 4 | 12 | 200 | 0.50 | 0.54 | Bậc 1: hay treo quân, bỏ lỡ chiếu hết khoảng một nửa số lần. N lớn để trong ứng viên có cả nước mất quân, cho người học cơ hội luyện "bắt quân bị treo" |
| `beginner-2` | 6 | 8 | 120 | 0.30 | 0.74 | Cuối Bậc 1 |
| `beginner-3` | 8 | 5 | 60 | 0.15 | 0.88 | Đầu Bậc 2 |
| `beginner-4` | 10 | 3 | 30 | 0.05 | 0.97 | Mức mạnh nhất của MVP. Về chiến thuật nó mạnh hơn Skill 0 có sẵn (0.97 so với 14/20 = 0.70 khi ăn Hậu bỏ trống; mẫu 20 lần, sai số lớn), nên không dùng để so sánh với Skill 0 |

Mọi mức chạy ở Skill 20 (Core Rule 7). Các mức sau MVP có thể dùng `UCI_LimitStrength`
+ `UCI_Elo` (1320–3190), nhưng sẽ mất tính tái lập dưới seed.

### Hằng số phân tích và vòng đời

| Tên | Giá trị | Source | Lý do |
|---|---|---|---|
| `analysis_depth` | 14 | data file | Lỗi ở Bậc 1–2 (treo quân, chiếu hết 1–3 nước) lộ ra từ depth thấp. Trên PC, depth 16 mất khoảng 170 ms, nên depth 14 còn dư nhiều cho máy tính bảng |
| `analysis_time_cap_ms` | 1500 | data file | Chặn trường hợp máy yếu. Phân tích cả ván 40 lần tìm (qua Phát hiện lỗi) tối đa khoảng 60 s, thường ít hơn nhiều |
| `play_time_cap_ms` | 1500 | data file | Giống trên, cho `play` |
| `engine_load_timeout_ms` | 10000 | data file | Tải 1.8 MB qua Wi-Fi yếu ở CLB |
| `engine_restart_max` | 1 | data file | Crash lần 2 thì coi như máy không chạy được |
| `MATE_CP` | 100000 | constant | Xem F2 |

Không có vòng lặp phản hồi dương (positive feedback loop).

## Edge Cases

- **If worker không nạp được** (trình duyệt không hỗ trợ WASM, sai MIME, lần đầu mở
  mà offline): chuyển sang `failed`, mọi yêu cầu trả `engine-unavailable`. Việc hạ
  cấp chức năng do hệ gọi quyết: Giáo trình đã quy định `play-to-goal` không chạy còn
  3 dạng bài khác vẫn chạy; Xem hậu quả chỉ dùng `refutations` của tác giả.
- **If worker crash giữa lúc tìm**: yêu cầu đang chạy thất bại với
  `engine-unavailable`. Trạng thái chuyển sang `restarting` (tối đa
  `engine_restart_max` lần mỗi phiên). Các yêu cầu đang chờ **vẫn giữ** trong hàng đợi
  trong lúc khởi động lại. Khởi động lại thất bại, hoặc crash khi đã hết lượt, thì
  chuyển `failed` và tất cả yêu cầu chờ thất bại.
- **If engine trả nước không hợp lệ**: với `analyse`, thất bại
  `illegal-engine-move` và ghi log. Với `play`, lấy ứng viên hợp lệ kế tiếp **trong
  cùng danh sách MultiPV**, không tìm lại; không còn ứng viên hợp lệ nào thì thất
  bại. Lý do: nếu `play` thất bại thì ván đấu bị kẹt.
- **If PV chứa nước không hợp lệ**: Luật cờ kiểm tra PV lần lượt từng nước và cắt PV
  tại nước sai đầu tiên. Xem hậu quả phát lại PV trên bàn, nên PV phải hợp lệ.
- **If hết `time_cap` khi chưa có dòng `info` nào có điểm**: trả nước với
  `score = null` và `truncated = true`.
- **If `play` hết giờ (`play_time_cap_ms`)**: gửi `stop` rồi dùng các dòng MultiPV đã có
  điểm làm `N_eff` cho F3. Nếu không dòng nào có điểm, trả `bestmove` của engine (nếu
  có), nếu cũng không có thì lấy nước hợp lệ đầu tiên theo Luật cờ. `play` không bao
  giờ thất bại vì hết giờ. Kết quả mang `truncated = true`.
- **If số nước hợp lệ ít hơn k (`analyse`) hoặc N (`play`)**: trả về `N_eff` dòng;
  F3 dùng `N_eff`.
- **If kết quả của yêu cầu đã hủy đến muộn**: khớp theo id yêu cầu và bỏ đi. Không
  bao giờ giao kết quả cho yêu cầu khác.
- **If một owner gửi liên tục** (ví dụ người học kéo thanh tua lại nhanh): chỉ yêu
  cầu cuối cùng được chạy đến hết (Core Rule 8).
- **If FEN bị Luật cờ từ chối** (kể cả vị trí `free-move` không có Vua đối phương,
  hoặc bên không đến lượt đang bị chiếu), **hoặc một nước trong `moves` không hợp
  lệ**: trả lỗi `invalid-fen` ngay, không gửi cho engine.
- **If `analyse` trên vị trí đã kết thúc**: trả `no-move` kèm loại kết thúc lấy từ Luật cờ (`checkmate`/`stalemate`),
  không có điểm.
- **If có yêu cầu trong lúc `loading`**: yêu cầu được xếp hàng. Nếu quá
  `engine_load_timeout_ms` thì xử lý như trường hợp worker không nạp được.
- **If vị trí sắp lặp lần 3**: chỉ engine nhận được `moves` mới thấy được lặp. Hệ gọi
  `play` trong một ván (Đấu với AI, `play-to-goal`) **phải** gửi `moves`. Thiếu
  `moves` thì engine coi vị trí là mới, và bot có thể hòa lặp vô tình. Đây là lỗi của
  hệ gọi, không phải của hệ này.

## Dependencies

**Hệ này phụ thuộc vào:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Luật cờ | **Cứng** | Kiểm tra FEN và `moves`, danh sách nước hợp lệ, kiểm tra lại nước và PV, loại kết thúc (Core Rules 3, 9, 10; Edge Cases) | MVP |

**Phụ thuộc bên ngoài:** `stockfish` **19.0.1** (GPL-3.0, stockfish.js của nmrugg),
dùng bản `lite-single`. Đã kiểm tra trên npm và chạy thử ngày 2026-12-02. Trình duyệt
phải hỗ trợ Web Worker và WebAssembly. Giấy phép GPL và cách đóng gói (worker + wasm
với Vite 8, không dùng được với `build:single`) sẽ thành ADR trước khi code.

**Các hệ phụ thuộc vào hệ này:**

| Hệ | Loại | Cần gì | Tier |
|---|---|---|---|
| Giáo trình & dữ liệu bài học | Mềm | Danh sách tên mức sức mạnh; thiếu thì chỉ `play-to-goal` không chạy | MVP |
| Phát hiện chủ đề lỗi | **Cứng** cho 2 loại lỗi dựa vào engine (thiếu engine thì chỉ còn `missed-mate-in-1`) | `analyse` k = 1, kèm `moves`; điểm, PV, `truncated`, độ sâu đạt (`mistake-detection.md`) | MVP |
| Xem hậu quả & tua lại | **Mềm** (chỉ `exercise` không có `refutation`) | `analyse` k = 1, owner `consequence-replay`, **không kèm `moves`** (hệ này không có lịch sử nước đi); `coached-move` và `post-game` dùng lại PV của Phát hiện lỗi, không gọi engine | MVP |
| Trình chạy bài học | **Mềm** (chỉ `play-to-goal`) | `play` theo tên mức, owner `lesson-runner`, kèm `moves`; thiếu engine thì riêng bài tập đó `unavailable` | MVP |
| Đấu với AI (`ai-opponent.md`) | **Cứng** | `play` theo tên mức, owner `ai-opponent`, kèm `moves`; danh sách tên mức; trạng thái engine (`ai-opponent.md` Core Rules 1–2; `home-navigation.md` quy tắc 7) | MVP |

Phân tích sau ván không gọi engine trực tiếp; nó dùng kết quả của Phát hiện lỗi. Không
có hệ Alpha nào dùng trực tiếp. Đấu online và ván xếp hạng không dùng engine (Pillar 5).

## Visual/Audio Requirements

Hệ này không tự vẽ hay phát âm thanh gì. Nó cung cấp **nước đi, PV và điểm**. Xem
hậu quả dùng PV để phát lại nước trừng phạt trên bàn, còn Đấu với AI dùng nước của
bot. Mũi tên, màu sắc và nhịp phát lại thuộc các hệ đó và Bàn cờ. Không có asset
nào.

## Game Feel

Người chơi không thao tác trực tiếp với hệ này. Có hai yêu cầu ảnh hưởng tới cảm
giác chơi:

- **Không làm đứng giao diện:** engine chạy trong worker, nên Bàn cờ vẫn phản hồi
  trong lúc engine tìm nước.
- **Thời gian chờ có giới hạn:** `analysis_time_cap_ms` / `play_time_cap_ms` =
  1500 ms. Bot có thể trả nước sau vài chục ms. Thời gian "giả vờ nghĩ" cho tự nhiên
  do Đấu với AI quyết. Hiển thị "đang tính…" khi chờ lâu do Xem hậu quả quyết.

## UI Requirements

Hệ này không có màn hình. Nó cung cấp cho giao diện:

- **Trạng thái engine** (`loading` / `ready` / `failed`): để các chế độ chơi khóa nút
  "Đấu với AI" hoặc bài `play-to-goal` khi engine không dùng được. Lời giải thích
  hiện cho người học do các hệ đó và i18n sở hữu.
- **Mã lỗi** (`engine-unavailable`, `invalid-fen`, `illegal-engine-move`,
  `unknown-level`, `cancelled`): chỉ dùng cho log và hệ gọi. Người học không bao giờ
  thấy mã lỗi engine.
- **Không bao giờ hiển thị điểm đánh giá trong ván đấu thật** (Pillar 5). Hệ gọi
  chịu trách nhiệm việc này.

Không cần UX flag, vì spec UX thuộc các hệ gọi.

## Cross-References

| GDD | Nội dung tham chiếu | Section ở GDD này |
|---|---|---|
| `chess-rules.md` | Hợp đồng "Ra: FEN. Vào: nước UCI…" (Interactions): nay là **FEN + `moves` tùy chọn** | Core Rule 2, Edge Cases |
| `chess-rules.md` | Edge case "Stockfish trả nước không hợp lệ… cách xử lý do Tích hợp Stockfish quyết": **đã quyết** (`analyse` thất bại, `play` lấy ứng viên kế tiếp) | Core Rule 9, Edge Cases, AC 21 |
| `chess-rules.md` | Dependencies ghi Stockfish phụ thuộc **Mềm**: nay là **Cứng** | Dependencies |
| `chess-rules.md` | UCI viết thường là ký pháp trao đổi | Core Rule 2 |
| `curriculum.md` | Tên mức sức mạnh cho `play-to-goal` (Core Rules 7): danh sách `beginner-1…4`. Build kiểm tra tên tồn tại (`curriculum.md` Core Rule 10, AC 47) | Formulas (bảng mức), Core Rule 11, AC 25 |
| `curriculum.md` | "Nước sai không có `refutations` thì Xem hậu quả hỏi Stockfish" (AC 10, 28) | Core Rule 4 (`analyse`) |
| `curriculum.md` | AC 14: Stockfish giả ép hòa lặp 3 lần trong `play-to-goal` | Edge Cases (lặp vị trí: hệ gọi phải gửi `moves`) |
| `curriculum.md` | `free-move` không có Vua đối thủ | Core Rule 3, AC 5 |
| `game-concept.md` | Stockfish WASM từ MVP: AI đối thủ giảm sức và nước trừng phạt; GPL cần ADR; máy tính bảng ở CLB | Overview, Dependencies, AC 24 |
| `systems-index.md` | Mô tả "đánh giá, nước tốt nhất, giới hạn sức"; rủi ro "giảm sức đủ yếu cho người mới" (đã trả lời bằng lớp MultiPV); Luật cờ **mềm → cứng** | Overview, Formulas, Dependencies |

## Acceptance Criteria

Loại: **[Unit]** Vitest, engine giả qua dependency injection, rng có seed cố định ·
**[Int]** Vitest chạy engine thật `stockfish-19-lite-single.js` trong Node ·
**[E2E]** Playwright trong trình duyệt · **[Device]** đo tay trên máy tính bảng của
CLB. Mọi vị trí của tiêu chí **[Int]** đã được chạy thử trên Stockfish 19.0.1 lite-single
ngày 2026-12-02. Core Rule 2 ("không hệ nào gửi lệnh UCI thô") không viết được thành
GIVEN/WHEN/THEN: kiểm tra bằng code review.

**Nạp và vòng đời**

1. **[E2E]** **GIVEN** app được phục vụ **không có** header COOP/COEP, **WHEN** mở trang, **THEN** engine chuyển sang `ready` trong vòng 10 000 ms mà không có yêu cầu nào được gửi.
2. **[Unit]** **GIVEN** worker giả không bao giờ trả `readyok`, **WHEN** đã qua 10 000 ms (fake timers), **THEN** trạng thái là `failed` và một yêu cầu đã gửi trong lúc `loading` thất bại với `engine-unavailable`.
3. **[Unit]** **GIVEN** đang `searching` và còn 2 yêu cầu chờ, **WHEN** worker crash lần 1, **THEN** yêu cầu đang chạy thất bại với `engine-unavailable`; sau khi khởi động lại xong, 2 yêu cầu chờ vẫn chạy và trả kết quả.
4. **[Unit]** **GIVEN** đã khởi động lại 1 lần, **WHEN** worker crash lần 2, **THEN** trạng thái ở lại `failed` và mọi yêu cầu đang chờ thất bại với `engine-unavailable`.

**Hợp đồng và kiểm tra đầu vào**

5. **[Unit]** **GIVEN** FEN bị Luật cờ từ chối (vị trí `free-move` không có Vua Đen), **WHEN** gửi `analyse`, **THEN** trả `invalid-fen` và engine giả không nhận được lệnh nào.
6. **[Unit]** **GIVEN** yêu cầu có FEN và `moves = [e2e4, e7e5]`, **WHEN** gửi, **THEN** engine nhận đúng `position fen <FEN> moves e2e4 e7e5`. **GIVEN** `moves` chứa một nước không hợp lệ, **THEN** trả `invalid-fen`.
7. **[Unit]** **GIVEN** FEN hết nước đi `7k/5Q2/8/8/8/8/8/K7 b - - 0 1`, **WHEN** gửi `play` hoặc `analyse`, **THEN** trả `no-move` kèm `stalemate`, và engine không nhận lệnh `go`.
25. **[Unit]** **GIVEN** bảng mức chỉ có `beginner-1`…`beginner-4`, **WHEN** gửi `play` với tên `begginer-2`, **THEN** trả `unknown-level` và engine không nhận lệnh `go`.

**Phân tích**

8. **[Int]** **GIVEN** FEN `rnb1kbnr/pppp1ppp/8/4p3/3q4/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3`, **WHEN** `analyse` với k = 3, **THEN** trả 3 dòng, dòng 1 là `f3d4` với điểm cp > 500, và các điểm giảm dần.
9. **[Int]** **GIVEN** vị trí sau `startpos moves e2e4 e7e5 g1f3`, **WHEN** `analyse` 2 lần liên tiếp, **THEN** cả hai lần cho cùng nước, cùng điểm và cùng PV.
10. **[Unit]** **GIVEN** bất kỳ, **WHEN** gửi hai `analyse` liên tiếp, **THEN** engine nhận `ucinewgame` trước mỗi lệnh `go`, và lệnh `go` là `go depth 14`.
11. **[Unit]** **GIVEN** engine giả mới tới depth 9 thì đã hết 1500 ms, **WHEN** `analyse`, **THEN** gửi `stop`, và kết quả có `depth = 9`, `truncated = true`. **GIVEN** hết giờ khi chưa có dòng `info` nào có điểm, **THEN** `score = null`, `truncated = true`.
12. **[Unit]** **GIVEN** engine trả PV `[a, b, c, d]` mà c không hợp lệ sau a, b, **WHEN** nhận kết quả, **THEN** PV trả ra là `[a, b]`.

**Quy ước điểm (F1)**

13. **[Int]** **GIVEN** `4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1` (Đen đến lượt), **WHEN** `analyse` k = 1, **THEN** `score_white` ở dạng cp và > 0 (đo được +733).
14. **[Int]** **GIVEN** `rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2`, **WHEN** `analyse` k = 1, **THEN** `score_white = mate −1`. **GIVEN** `r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4`, **THEN** `mate +1`, nước `h5f7`.

**Chọn nước của bot (F2, F3, F4)**

15. **[Unit]** **GIVEN** best = `mate 2`, ứng viên = `cp 300`, **THEN** loss = 99 698. **GIVEN** best = `cp 50`, ứng viên = `mate −3`, **THEN** loss = 100 047.
16. **[Unit]** **GIVEN** mức `beginner-2`, engine giả trả 8 ứng viên với loss `[0, 40, 90, 150, 300, 410, 700, 900]`, **WHEN** rng trả 0.55 rồi chọn chỉ số tương ứng, **THEN** nước chọn nằm trong ứng viên 1–3. **WHEN** rng trả 0.12, **THEN** được phép chọn bất kỳ ứng viên nào trong 1–8. Với cùng seed, kết quả giống nhau qua mọi lần chạy.
17. **[Unit]** Các giá trị biên: **GIVEN** N = 1, **THEN** luôn chọn ứng viên 1 với mọi rng. **GIVEN** `blunderChance = 0`, **THEN** trong 1000 lượt không lần nào chọn ứng viên có loss > `maxLossCp`. **GIVEN** `maxLossCp = 0` và loss `[0, 0, 50]`, **THEN** chỉ chọn ứng viên 1 hoặc 2.
18. **[Unit]** **GIVEN** chỉ có 2 nước hợp lệ mà N = 12, **WHEN** `play`, **THEN** engine nhận `MultiPV 2` (N_eff = 2) và nước chọn là một trong 2 nước đó.
19. **[Unit]** (F4) **GIVEN** `beginner-1`, chỉ ứng viên 1 nằm trong ngưỡng, rng có seed cố định, **WHEN** chạy 10 000 lượt, **THEN** tỉ lệ chọn ứng viên 1 nằm trong khoảng 0.54 ± 0.02.
20. **[Unit]** **GIVEN** bất kỳ mức nào, **WHEN** `play`, **THEN** engine nhận `Skill Level 20` và không bao giờ nhận `UCI_LimitStrength true`.
21. **[Unit]** **GIVEN** ứng viên được chọn là nước bị Luật cờ từ chối, **WHEN** `play`, **THEN** trả ứng viên hợp lệ kế tiếp trong cùng danh sách, engine không nhận lệnh `go` thứ hai, và có một dòng log `illegal-engine-move`. **GIVEN** `analyse` trả nước bị từ chối, **THEN** yêu cầu thất bại với `illegal-engine-move`.

**Hàng đợi**

22. **[Unit]** **GIVEN** owner A đang chạy r1, **WHEN** A gửi r2, **THEN** engine nhận `stop`, r1 kết thúc với trạng thái `cancelled`, và r2 trả kết quả của chính nó. `bestmove` muộn của r1 không được giao cho bất kỳ yêu cầu nào.
23. **[Unit]** **GIVEN** owner A gửi rA và owner B gửi rB trong lúc engine đang bận, **THEN** rA chạy xong rồi mới đến rB, và không yêu cầu nào bị hủy.

**Hiệu năng (trên thiết bị thật)**

24. **[Device]** **GIVEN** máy tính bảng của CLB và bộ 50 vị trí trung cuộc cố định `tests/fixtures/stockfish/midgame-50.json` (tác giả soạn từ bài Bậc 1–2, phải tạo trước khi đo), **WHEN** `analyse` từng vị trí, **THEN** không quá 5% kết quả có `truncated = true`. *(Ngưỡng 5% là ước lượng, chưa có nguồn.)*

**Bổ sung sau review 2026-12-04**

26. **[Unit]** **GIVEN** Đen đến lượt, mức `beginner-2`, engine giả trả 8 ứng viên theo thứ tự tốt nhất trước cho Đen, với điểm góc nhìn Trắng `[+10, +50, +100, +160, +310, +420, +710, +910]` (Đen càng đi xa càng kém, nên điểm Trắng tăng dần), **WHEN** `play`, **THEN** sau bước đổi góc nhìn `loss = [0, 40, 90, 150, 300, 410, 700, 900]` (không âm) và C = {1, 2, 3}, giống ca Trắng đến lượt.
27. **[Unit]** **GIVEN** worker crash lần 1 khi đang `searching` và còn 1 yêu cầu chờ, **THEN** trạng thái đi qua `restarting` (không qua `failed`), yêu cầu chờ không bị hủy, và sau `ready` nó trả kết quả. **GIVEN** worker giả không bao giờ trả `readyok` khi `restarting` quá 10 000 ms, **THEN** trạng thái là `failed` và yêu cầu chờ thất bại với `engine-unavailable`.
28. **[Unit]** **GIVEN** lần nạp đầu quá `engine_load_timeout_ms`, **THEN** trạng thái là `failed` và không có lần khởi động lại nào (số lần vào `restarting` = 0).
29. **[Unit]** **GIVEN** `play` hết `play_time_cap_ms` với 3 trong 8 dòng MultiPV có điểm, **THEN** F3 dùng `N_eff = 3`, kết quả `truncated = true`. **GIVEN** không dòng nào có điểm nhưng có `bestmove`, **THEN** trả `bestmove` đó. **GIVEN** không có gì, **THEN** trả một nước hợp lệ theo Luật cờ; trong mọi ca không có lỗi.
30. **[Unit]** **GIVEN** rng có seed cố định, **WHEN** `play`, **THEN** `rng` được gọi đúng 2 lần: lần 1 so với `blunderChance`, lần 2 chọn chỉ số `floor(rng × |S|)`.
31. **[Unit]** **GIVEN** mức `beginner-3`, **WHEN** `play`, **THEN** engine nhận `go depth 8` và `MultiPV 5` (khớp bảng mức).
32. **[Unit]** **GIVEN** owner A có r1 đang chờ trong hàng đợi (chưa chạy), **WHEN** A chủ động hủy r1, **THEN** r1 kết thúc `cancelled` mà không có lệnh `go` nào gửi cho r1, và yêu cầu kế tiếp chạy bình thường.
33. **[Unit]** **GIVEN** FEN mà Luật cờ báo hòa theo luật nhưng còn nước đi (`8/8/8/4k3/8/8/4K3/8 w - - 0 1`), **WHEN** gửi `play`, **THEN** trả `no-move` kèm loại hòa và engine không nhận lệnh `go`.

## Open Questions

| # | Câu hỏi | Ai giải quyết | Khi nào |
|---|---|---|---|
| 1 | ADR giấy phép GPL-3.0 (app dùng nội bộ CLB; nếu phát hành rộng thì phải công bố mã nguồn) và cách đóng gói worker + wasm với Vite 8 (copy vào `public/`, không dùng được với `build:single`) | ADR (`/architecture-decision`) | Trước khi code hệ này |
| 2 | Tốc độ trên máy tính bảng của CLB: `analysis_depth` 14 và cap 1500 ms có đủ không (AC 24) | Chủ dự án, đo trên máy thật | Trước khi khóa MVP |
| 3 | Hiệu chỉnh bảng mức `beginner-1…4`: P_tactic có hợp với trẻ em ở Bậc 1 không; có cần thêm mức yếu hơn không | Chơi thử MVP | Khi chơi thử MVP |
| 4 | ~~Giáo trình có nên kiểm tra lúc build rằng tên mức trong `play-to-goal` tồn tại không~~ **Đã giải quyết 2026-12-02:** thêm vào `curriculum.md` Core Rule 10 và AC 47 | GDD Giáo trình | Xong |
| 5 | ~~Phát hiện lỗi cần k bao nhiêu và có cần `analysis_depth` riêng không~~ **Đã giải quyết 2026-12-03:** k = 1, dùng chung `analysis_depth` và `analysis_time_cap_ms`. Ràng buộc: `verdict_min_depth` (8) của Phát hiện lỗi ≤ `analysis_depth` (`mistake-detection.md` Core Rule 2, Formulas) | GDD Phát hiện chủ đề lỗi | Xong |
| 6 | Khi nâng `stockfish` khỏi 19.0.1, phải chạy lại các AC [Int] (điểm, tính tái lập, các tùy chọn) | Chủ dự án | Mỗi lần nâng phiên bản |
| 7 | **Giấy phép GPL-3.0 và phát hành thương mại.** Đóng gói Stockfish vào app phát hành rộng buộc phải đáp ứng GPL (cung cấp mã nguồn). Chưa quyết: công khai mã, tự viết engine, hay cách khác. Cần tư vấn pháp lý, không tự suy diễn | Chủ dự án + ADR | Trước khi hệ khác phụ thuộc thêm vào Stockfish đóng gói |
| 8 | Chỉ số hiệu chỉnh "hay treo quân": tỉ lệ bot treo quân không bị ép (P(treo quân \| vị trí yên tĩnh)) cho từng mức, vì F4 chỉ mô hình ca có đúng một nước trong ngưỡng | Chơi thử MVP | Khi hiệu chỉnh bảng mức |
| 9 | ~~Hàng đợi dùng chung: một lần kiểm tra `mistake-detection:live` gồm 2 `analyse` tuần tự (mỗi lần tới 1500 ms) có thể làm bot chờ khoảng 3 s trong ván có thầy kèm. Có cần ưu tiên `play` hoặc phân tích trước trong lúc người học nghĩ không~~ **Đã trả lời 2026-12-08:** `ai-opponent.md` Core Rule 5: `play` chỉ được gửi sau khi kết quả kiểm tra trong ván về, nên bot không tranh hàng đợi FIFO với lần kiểm tra; thời gian chờ hàng đợi chỉ còn trong lúc quét sau ván | GDD Đấu với AI | Xong |
