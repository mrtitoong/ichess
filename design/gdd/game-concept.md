# Game Concept: iChess — Hiểu Vì Sao *(working title)*

*Created: 2026-11-30*
*Status: Draft*

---

## Elevator Pitch

> Một app web dạy cờ vua theo lộ trình rõ ràng (Elo 0 → 2000+), nơi mỗi nước sai
> được **cho thấy bằng hậu quả trên bàn cờ** rồi tua lại để người học tự hiểu
> *vì sao* — và mọi lỗi trong ván đấu đều **dẫn thẳng về bài học sửa nó**.

---

## Core Identity

| Aspect | Detail |
| ---- | ---- |
| **Genre** | Ứng dụng học cờ vua (giáo dục) + chơi với AI + giải đấu CLB |
| **Platform** | Web (trình duyệt, 2D), chuột + cảm ứng |
| **Target Audience** | Thành viên CLB cờ, từ chưa biết luật đến ~2000+ Elo (xem Target Player Profile) |
| **Player Count** | Một người học (bài học, AI); hai người (đấu cùng trình độ); nhiều người (giải đấu CLB) |
| **Session Length** | 20–45 phút *(giả định cho app học tập; chưa kiểm chứng)* |
| **Monetization** | Không — dùng nội bộ CLB (`project.goal: other`) |
| **Estimated Scope** | Large (18–24 tháng, solo toàn thời gian) |
| **Comparable Titles** | ChessKid, Chessable, Lichess Learn/Practice, phần bài học Chess.com — không có số liệu (not researched) |
| **Language** | Tiếng Việt ở MVP; kiến trúc sẵn i18n (chuỗi tách khỏi code), tiếng Anh thêm ở tier sau |

---

## Core Fantasy

Có một người thầy giỏi ngồi cạnh xem từng ván của bạn: không nói "sai rồi", mà
để bạn thấy điều gì xảy ra, rồi hỏi "giờ thấy vì sao chưa?". Bạn không học thuộc
nước đi — bạn **hiểu**, và thấy mình tiến bộ từng tuần theo một lộ trình biết rõ
điểm đến.

---

## Unique Hook

Giống phần phân tích ván của các app chơi cờ, **và còn** nối mỗi lỗi vào đúng bài
học trong một giáo trình có thứ tự (Steps Method → Yusupov), với lỗi được dạy bằng
hậu quả diễn ra trên bàn chứ không bằng một con số đánh giá của engine.

---

## Player Experience Analysis (MDA Framework)

### Target Aesthetics

| Aesthetic | Priority | How We Deliver It |
| ---- | ---- | ---- |
| **Discovery** | 1 | Khoảnh khắc "à" khi tua lại hậu quả; mỗi bài mở một ý tưởng mới |
| **Challenge** | 2 | Bài tập khó dần, kiểm tra thành thạo mở bậc, AI theo cấp |
| **Fellowship** | 3 | Bạn cùng CLB, đấu cùng trình độ, giải đấu |
| **Expression** | 4 | Lối chơi riêng hình thành qua ván đấu (không có công cụ sáng tạo) |
| **Submission** | 5 | Phần ôn tập ngắn, nhẹ nhàng |
| **Sensation** | 6 | Bàn cờ rõ ràng, âm thanh đặt quân/bắt quân dễ chịu |
| **Narrative** | N/A | — |
| **Fantasy** | N/A | — |

### Key Dynamics
- Người học tự dừng lại hỏi "đối thủ muốn gì?" trước khi đi, vì đã nhiều lần thấy hậu quả.
- Người học chủ động mở lại bài học được dẫn tới sau ván, thay vì chỉ đánh ván mới.
- Người học dần chuyển từ chế độ "có thầy kèm" sang "đấu thật" khi tự tin.
- Thành viên CLB rủ nhau đấu và so tiến độ trên bản đồ thành thạo.

### Core Mechanics
1. **Xem hậu quả & tua lại** — nước sai được diễn ra, đối thủ trừng phạt, tua lại kèm câu hỏi gợi mở.
2. **Phát hiện chủ đề lỗi** — phân loại lỗi (quân bị treo, bỏ lỡ bắt quân, bỏ lỡ chiếu hết, bắt đôi, ghim…) và ánh xạ sang bài học.
3. **Lộ trình giáo trình có kiểm tra thành thạo** — Steps 1–6 rồi Yusupov; bài xếp lớp cho người đã biết chơi.
4. **Ôn tập lặp lại ngắt quãng** — bài và lỗi cũ quay lại đúng lúc sắp quên.
5. **Đấu & giải đấu chuẩn FIDE** — AI theo cấp, đấu người cùng trình độ, hệ Thụy Sĩ/vòng tròn, chỉ số phụ, Elo.

---

## Player Motivation Profile

### Primary Psychological Needs Served

| Need | How This Game Satisfies It | Strength |
| ---- | ---- | ---- |
| **Autonomy** | Chọn chế độ có thầy/đấu thật, chọn ôn gì, chọn đối thủ | Supporting |
| **Competence** | Bản đồ thành thạo, lỗi lặp lại giảm dần, lên bậc, Elo ước tính | Core |
| **Relatedness** | Bạn cùng CLB, ghép cặp cùng trình độ, giải đấu | Supporting |

### Player Type Appeal (Bartle Taxonomy)

- [x] **Explorers** — How: hiểu "vì sao" của mỗi nước; khám phá ý tưởng chiến thuật mới mỗi bài *(chính)*
- [x] **Achievers** — How: bậc, bản đồ thành thạo, kiểm tra vượt bậc *(đi kèm)*
- [x] **Killers/Competitors** — How: giải đấu CLB, Elo *(phụ)*
- [x] **Socializers** — How: bạn cùng lớp/CLB *(phụ)*

**Không dành cho:** người chỉ muốn chơi blitz giải trí; kỳ thủ trên ~2200.

### Flow State Design

- **Onboarding curve**: 10 phút đầu là bài 1 bậc 1 — đi quân thật trên bàn ngay, không đọc dài; người đã biết chơi làm bài xếp lớp.
- **Difficulty scaling**: bài tập trong mỗi bài khó dần; kiểm tra thành thạo (ngưỡng là tuning knob) mới mở bài sau; AI theo cấp.
- **Feedback clarity**: hậu quả diễn ra trên bàn; ô chủ đề trên bản đồ thành thạo sáng lên; số lỗi cùng loại giảm theo tuần.
- **Recovery from failure**: tua lại tức thì, thử lại ngay; thất bại là để học, không mất gì.

---

## Core Loop

### Moment-to-Moment (30 seconds)
Đi một nước / giải một bài tập → nếu sai, nước trừng phạt của đối thủ diễn ra →
tua lại, tô sáng nguyên nhân, câu hỏi gợi mở → thử lại. Thỏa mãn vì phản hồi hiện
trên bàn và người học tự tìm ra.

### Short-Term (5-15 minutes)
Một bài học: giới thiệu ý tưởng ngắn → 5–8 bài tập có xem hậu quả → kiểm tra
thành thạo. "Thêm một bài" vì bài sau khó hơn một chút và bản đồ sáng thêm một ô.

### Session-Level (30-120 minutes)
*Điều chỉnh cho app học: 20–45 phút.* Ôn bài đến hạn → một bài mới → một ván có
thầy kèm → phân tích sau ván (lỗi gắn chủ đề, dẫn về bài học). Điểm dừng: sau phân
tích. Lý do quay lại: "3 bài ôn đến hạn ngày mai + lỗi từ ván hôm nay".

### Long-Term Progression
Steps bậc 1 → 6 → các bậc Yusupov; bản đồ thành thạo theo chủ đề; Elo ước tính;
giải đấu là mốc. "Xong" khi đạt bậc mục tiêu.

### Retention Hooks
- **Curiosity**: bài tiếp theo bị khóa đến khi thành thạo; chủ đề mới ở bậc sau.
- **Investment**: bản đồ thành thạo và lịch sử ván đấu.
- **Social**: bạn cùng CLB, giải đấu sắp tới.
- **Mastery**: lỗi cùng loại giảm dần; Elo; thắng AI mạnh hơn.

---

## Game Pillars

### Pillar 1: Hậu quả dạy tốt hơn lời nói
Cho thấy trước, giải thích sau.

*Design test*: Phân vân giữa một đoạn giải thích và cho diễn ra hậu quả trên bàn → chọn diễn ra hậu quả.

### Pillar 2: Mọi lỗi có đường về bài học
Lỗi nào cũng được gắn chủ đề và nối với một bài học cụ thể.

*Design test*: Một tính năng không nối được vào giáo trình → cắt, hoặc nối nó vào.

### Pillar 3: Lộ trình là xương sống
Học theo thứ tự giáo trình; lên bậc phải qua kiểm tra thành thạo; người đã biết chơi làm bài xếp lớp.

*Design test*: Phân vân giữa cho học tự do và giữ trình tự → giữ trình tự, nhưng có bài xếp lớp.

### Pillar 4: Thói quen tư duy có tên
Các thói quen được đặt tên và nhắc lại ("Chiếu – Bắt – Đe dọa", "Đối thủ muốn gì?") để mang ra ngoài bàn cờ. App không quảng cáo hiệu quả chuyển giao sang đời sống (chưa nghiên cứu; là chủ đề còn tranh luận).

*Design test*: Phân vân giữa gợi ý đưa đáp án và gợi ý nhắc thói quen → nhắc thói quen.

### Pillar 5: Đấu thật là đấu thật
Chế độ đấu thật và giải đấu không có trợ giúp, theo chuẩn FIDE, công bằng.

*Design test*: Có thêm gợi ý vào ván xếp hạng không → không bao giờ.

### Anti-Pillars (What This Game Is NOT)

- **NOT gợi ý "nước tốt nhất" không giải thích**: phá trụ cột 1 và 4.
- **NOT áp lực chuỗi ngày, quảng cáo, phần thưởng ngẫu nhiên**: kéo người học về điểm số thay vì sự hiểu.
- **NOT chép nội dung/bài tập từ sách**: vướng bản quyền; chỉ dùng trình tự chủ đề, lời giảng tự viết, nguồn bài tập có giấy phép rõ ràng.
- **NOT đặt tốc độ giải đố lên trên sự hiểu**: phá trụ cột 1.

---

## Visual Identity Anchor *(đề xuất — AD-CONCEPT-VISUAL đã bỏ qua ở Lean mode)*

**Hướng: "Sơ đồ sách giáo khoa"** — bàn cờ sạch, dễ đọc như sơ đồ trong sách cờ;
màu chỉ dùng để mang ý nghĩa.

- **Rõ trước đẹp sau** — *Test*: hiệu ứng nào làm khó đọc vị trí quân → bỏ.
- **Màu là ngữ nghĩa** — đỏ = đe dọa/hậu quả, xanh lá = an toàn/đúng, xanh dương = ý tưởng/mũi tên kế hoạch. *Test*: một màu không mang nghĩa → trung tính.
- **Chuyển động kể chuyện** — tua lại và nước trừng phạt có nhịp đủ chậm để thấy. *Test*: animation không giúp hiểu → nhanh hoặc bỏ.

**Triết lý màu**: nền và bàn trung tính, ấm, độ tương phản cao; màu bão hòa chỉ dành cho lớp chú thích; kiểm tra với người mù màu (không chỉ dựa vào đỏ/xanh lá — kèm hình dạng/biểu tượng).

---

## Inspiration and References

| Reference | What We Take From It | What We Do Differently | Why It Matters |
| ---- | ---- | ---- | ---- |
| Steps Method (Stappenmethode) | Trình tự chủ đề 6 bậc cho người mới → trung cấp | Lời giảng tự viết, bài tập tương tác có xem hậu quả | Giáo trình được nhiều trường dùng — xương sống đáng tin |
| Bộ sách Artur Yusupov | Trình tự chủ đề cho trung cấp → ~2000+ | Như trên | Phủ phần trình độ cao |
| Phân tích ván của Lichess/Chess.com | Phân tích sau ván | Lỗi gắn chủ đề và dẫn về bài học, không chỉ điểm đánh giá | Kiểm chứng nhu cầu xem lại ván |
| Kho puzzle Lichess | Nguồn bài tập theo chủ đề | Chọn lọc theo bậc | Giấy phép mở (cần kiểm tra lại) |

**Non-game inspirations**: một buổi học kèm 1-1 với huấn luyện viên giỏi; phương pháp hỏi gợi mở (Socratic).

---

## Target Player Profile

| Attribute | Detail |
| ---- | ---- |
| **Age range** | Thiếu nhi đến người lớn (CLB) — giọng điệu phải hợp cả trẻ em |
| **Gaming experience** | Không yêu cầu |
| **Time availability** | 20–45 phút/buổi, vài buổi/tuần *(giả định)* |
| **Platform preference** | Laptop/PC và máy tính bảng ở CLB hoặc ở nhà |
| **Current games they play** | App chơi cờ phổ biến *(not researched)* |
| **What they're looking for** | Lộ trình rõ ràng và sự hiểu, không chỉ chơi |
| **What would turn them away** | Bị "phạt" cảm giác nặng nề; nội dung sai; app chỉ toàn chơi không dạy |

---

## Technical Considerations

| Consideration | Assessment |
| ---- | ---- |
| **Recommended Engine** | Web — Vite 8.3.4 + TypeScript 7.0.2 (đã chốt qua `/setup-engine`) |
| **Key Technical Challenges** | Bộ phát hiện chủ đề lỗi; Stockfish WASM ngay từ MVP để làm AI đối thủ (giảm sức) và tìm nước trừng phạt (GPL: chấp nhận được khi dùng nội bộ, cần ADR); ghép cặp Dutch FIDE; đấu online thời gian thực |
| **Chess Rules** | Thư viện có sẵn (ứng viên: chess.js; kiểm tra giấy phép và phiên bản trước khi cài), không tự viết phần sinh nước đi |
| **Art Style** | 2D, sơ đồ sạch |
| **Art Pipeline Complexity** | Low — bàn cờ + bộ quân SVG giấy phép mở (kiểm tra giấy phép) |
| **Audio Needs** | Minimal — đặt quân, bắt quân, chiếu |
| **Networking** | Client-Server (Supabase) từ tầng Alpha; MVP không có |
| **Content Volume** | ~150–200 bài học (~10 bậc × 15–20 bài), mỗi bài 5–8 bài tập + bài tập từ kho puzzle *(ước lượng, chưa đối chiếu sách)* |
| **Procedural Systems** | Không sinh nội dung; chọn bài tập từ kho theo chủ đề/bậc |

---

## Risks and Open Questions

### Design Risks
- Xem hậu quả có thể khiến trẻ nhỏ thấy bị phạt → giọng điệu nhẹ nhàng, kiểm tra khi chơi thử.
- Ngưỡng thành thạo quá cao làm nản, quá thấp làm hổng kiến thức.

### Technical Risks
- Phát hiện chủ đề lỗi ("vì sao") — engine cho biết nước tốt, không cho biết lý do; phải tự xây.
- Ghép cặp hệ Thụy Sĩ Dutch FIDE phức tạp — tìm thư viện có sẵn trước (chưa kiểm tra).
- Giấy phép Stockfish (GPL) — rủi ro thấp khi dùng nội bộ; ghi ADR.
- Phát hiện lỗi sai (báo nhầm) làm mất niềm tin vào Pillar 2 → định nghĩa chính xác 3 loại lỗi trong GDD hệ phát hiện lỗi, kèm bộ test vị trí.
- Code mẫu của template (pixel-art 320×180) không hợp với bàn cờ nét, dùng cảm ứng → thay ở bước kiến trúc.

### Market Risks
- Dùng nội bộ CLB nên rủi ro thị trường thấp. Đối thủ hiện có chưa được nghiên cứu (not researched).

### Scope Risks
- Khối lượng nội dung (~150–200 bài) do một người soạn và tự duyệt.
- Server (đấu online, giải đấu) tăng phạm vi đáng kể từ tầng Alpha.
- MVP 6–8 tuần là lạc quan: gồm UI bàn cờ, tua lại, tích hợp Stockfish, bộ phát hiện lỗi, 6–8 bài học, phân tích sau ván.

### Open Questions
- Ngưỡng thành thạo bao nhiêu là hợp lý? → thử trong MVP.
- Kho puzzle Lichess có thực sự CC0 không? → kiểm tra trước khi dùng.
- Mốc Elo cho từng bậc? → ước lượng, hiệu chỉnh bằng dữ liệu thật của CLB.
- Chỉ một người duyệt nội dung — có cần người thứ hai đọc chéo ở các bậc cao không?

---

## MVP Definition

**Core hypothesis**: Người mới học hiểu và nhớ lâu hơn khi lỗi được cho thấy bằng hậu quả trên bàn cờ rồi dẫn về đúng bài học.

**Tiêu chí kiểm chứng** *(ngưỡng là tuning knob; số người và số tuần là giả định, chỉnh theo quy mô CLB)*:
- Chỉ số: số lần mắc lại 3 loại lỗi MVP trong 5 ván **sau** khi học bài tương ứng, so với 5 ván **trước**.
- Tiếp tục: giảm ≥ 30%, đo trên ≥ 5 học viên trong 4 tuần.
- Đổi hướng: giảm từ 1% đến dưới 30%. Bỏ hoặc thay đổi lớn: không giảm.

**Required for MVP**:
1. Bậc 1: ~6–8 bài (cách đi quân, bắt quân, chiếu, chiếu hết cơ bản, giá trị quân, bảo vệ quân).
2. Cơ chế xem hậu quả & tua lại.
3. Đánh với AI, chế độ có thầy kèm nhận 3 loại lỗi: quân bị treo, bỏ lỡ bắt quân, bỏ lỡ chiếu hết 1 nước.
4. Phân tích sau ván dẫn lỗi về bài học.
5. Lưu trên máy (chưa có tài khoản); khi có tài khoản ở tầng Alpha thì chuyển tiến độ lên tài khoản.
6. Ghi lại lỗi theo từng ván (loại lỗi, nước đi, đã học bài tương ứng chưa) để đo tiêu chí kiểm chứng.

**Explicitly NOT in MVP**:
- Đánh online, giải đấu, Elo
- Màn hình huấn luyện viên
- Các bậc Yusupov

### Scope Tiers

| Tier | Content | Features | Timeline |
| ---- | ---- | ---- | ---- |
| **MVP** | Bậc 1 (6–8 bài) | Xem hậu quả, AI có thầy kèm, phân tích sau ván | 6–8 tuần |
| **Vertical Slice** | Bậc 1–2 | + Ôn tập ngắt quãng, logic giải Thụy Sĩ với bot | +2–3 tháng |
| **Alpha** | Steps bậc 1–6 | + Tài khoản (Supabase), đấu online cùng trình độ, giải CLB, Elo | +6 tháng |
| **Full Vision** | + Yusupov tới 2000+ | + Bài xếp lớp, có thể thêm màn hình HLV | Tổng 18–24 tháng |

---

## Next Steps

- [ ] `/art-bible` — chỉ khi có story về tài sản hình ảnh (ở `standard`)
- [ ] `/design-review design/gdd/game-concept.md`
- [ ] `/map-systems` — tách hệ thống, phụ thuộc, thứ tự
- [ ] `/design-system` cho từng hệ thống — **giáo trình trước tiên**
- [ ] `/create-architecture` → `/architecture-decision` → `/architecture-review`
- [ ] `/gate-check`
