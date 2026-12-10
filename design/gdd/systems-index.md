# Systems Index: iChess — Hiểu Vì Sao

> **Status**: Draft
> **Created**: 2026-11-30
> **Last Updated**: 2026-12-04
> **Source Concept**: design/gdd/game-concept.md

---

## Overview

iChess là app web dạy cờ vua theo lộ trình, nên phạm vi cơ chế xoay quanh ba trục:
**luật cờ và engine** làm nền, **vòng học** (bài học → bài tập có xem hậu quả →
kiểm tra thành thạo) và **vòng đấu** (đấu với AI → phát hiện lỗi → phân tích sau ván
dẫn về bài học). Hai trục sau nối nhau qua danh mục chủ đề do Giáo trình sở hữu —
đó là Pillar 2 *Mọi lỗi có đường về bài học* ở dạng hệ thống. MVP (15 hệ) kiểm chứng
giả thuyết cốt lõi bằng Nhật ký lỗi; các tầng sau thêm ôn tập, giải đấu, tài khoản
và đấu online.

**Từng hệ (MVP):**

- **Luật cờ** — bọc thư viện có sẵn (ứng viên chess.js): trạng thái bàn, nước hợp lệ, chiếu/chiếu hết/hòa, FEN/PGN. Mọi hệ khác nói chuyện qua FEN và nước đi chuẩn.
- **Tích hợp Stockfish** — Stockfish WASM trong worker: đánh giá, nước tốt nhất, giới hạn sức. Dùng cho AI đối thủ và để tìm nước trừng phạt. Giấy phép GPL cần ADR.
- **Bàn cờ tương tác** — đi quân bằng kéo-thả/chạm, lớp chú thích (mũi tên, tô ô, biểu tượng) với màu ngữ nghĩa và hình dạng cho người mù màu (Visual Anchor).
- **Giáo trình & dữ liệu bài học** — bậc → chủ đề → bài → bài tập; sở hữu **danh mục chủ đề** (mã như `defend-piece`) mà Phát hiện lỗi và Phân tích sau ván đọc. Xương sống của Pillar 3.
- **Phát hiện chủ đề lỗi** — MVP nhận 3 loại: quân bị treo, bỏ lỡ bắt quân, bỏ lỡ chiếu hết 1 nước. Báo nhầm làm mất niềm tin, nên định nghĩa phải chính xác và có bộ test vị trí.
- **Xem hậu quả & tua lại** — diễn ra nước trừng phạt, tua lại, tô sáng nguyên nhân, câu hỏi gợi mở và các thói quen có tên (Pillar 1 và 4).
- **Trình chạy bài học** — giới thiệu ngắn → 5–8 bài tập → kiểm tra.
- **Kiểm tra thành thạo & mở khóa** — ngưỡng đạt (tuning knob) và mở bài kế.
- **Đấu với AI** — chế độ có thầy kèm (bật phát hiện lỗi + xem hậu quả) và đấu thật (không trợ giúp, Pillar 5).
- **Phân tích sau ván** — liệt kê lỗi theo chủ đề, dẫn về bài học.
- **Nhật ký lỗi & đo kiểm chứng** — ghi lỗi theo ván, tính chỉ số trước/sau bài học theo Tiêu chí kiểm chứng của MVP, xuất dữ liệu.
- **Lưu dữ liệu trên máy** — tiến độ và lịch sử ván; định dạng sẵn để chuyển lên tài khoản ở Alpha.
- **i18n** — chuỗi tách khỏi code; MVP chỉ tiếng Việt.
- **Màn hình chính & điều hướng** — trang chủ, chọn bài, chọn chế độ đấu.
- **Âm thanh phản hồi** — đặt quân, bắt quân, chiếu.

**Các tầng sau:** Bản đồ thành thạo, Ôn tập ngắt quãng, Giải đấu với bot, Công cụ
soạn bài (VS); Kho bài tập Lichess, Tài khoản, Đấu online, Elo (Alpha); Bài xếp lớp,
Màn hình HLV (Full Vision).

**Gộp có chủ đích:** câu hỏi gợi mở và thói quen có tên nằm trong Xem hậu quả;
khả năng tiếp cận màu nằm trong Bàn cờ; hai chế độ đấu nằm trong Đấu với AI.

> Gates TD-SYSTEM-BOUNDARY, PR-SCOPE, CD-SYSTEMS: skipped — Lean mode.

---

## Systems Enumeration

| # | System Name | Category | Priority | Status | Design Doc | Depends On |
|---|-------------|----------|----------|--------|------------|------------|
| 1 | Luật cờ | Core | MVP | Approved | design/gdd/chess-rules.md | — |
| 2 | Tích hợp Stockfish | Core | MVP | Approved | design/gdd/stockfish-integration.md | Luật cờ |
| 3 | Bàn cờ tương tác (inferred) | UI | MVP | Approved | design/gdd/interactive-board.md | Luật cờ, Giáo trình (mềm — từ vựng vai trò) |
| 4 | Giáo trình & dữ liệu bài học | Progression | MVP | Approved | design/gdd/curriculum.md | Luật cờ, i18n, Tích hợp Stockfish (mềm), Phát hiện chủ đề lỗi (đọc lúc build) |
| 5 | Phát hiện chủ đề lỗi | Gameplay | MVP | Approved | design/gdd/mistake-detection.md | Luật cờ, Tích hợp Stockfish, Giáo trình, i18n (mềm) |
| 6 | Xem hậu quả & tua lại | Gameplay | MVP | Approved | design/gdd/consequence-replay.md | Luật cờ, Tích hợp Stockfish (mềm), Bàn cờ, Phát hiện lỗi, Giáo trình (mềm — refutations), i18n (mềm) |
| 7 | Trình chạy bài học | Gameplay | MVP | Approved | design/gdd/lesson-runner.md | Bàn cờ (cần chế độ `select`), Giáo trình, Xem hậu quả, Luật cờ, i18n, Tích hợp Stockfish (mềm), Kiểm tra thành thạo (mềm — `check-graded`) — UX flag: chạy `/ux-design` cho màn hình bài học |
| 8 | Kiểm tra thành thạo & mở khóa | Progression | MVP | Approved | design/gdd/mastery-check.md | Giáo trình, Trình chạy bài học, Lưu trên máy — UX flag: màn tổng kết `check`, danh sách bài |
| 9 | Đấu với AI | Gameplay | MVP | Approved | design/gdd/ai-opponent.md | Luật cờ, Tích hợp Stockfish, Bàn cờ, Phát hiện lỗi, Xem hậu quả, i18n (mềm), Âm thanh phản hồi (mềm) — UX flag: màn thiết lập ván, màn ván, kết quả ván |
| 10 | Phân tích sau ván | Gameplay | MVP | Approved | design/gdd/post-game-analysis.md | Giáo trình, Phát hiện lỗi, Đấu với AI, Luật cờ, Xem hậu quả (mềm), Kiểm tra thành thạo (trạng thái khóa, bậc `L`), i18n (mềm), Màn hình chính (mềm) — UX flag: màn hình phân tích |
| 11 | Lưu dữ liệu trên máy | Persistence | MVP | Approved | design/gdd/local-storage.md | i18n (mềm), Màn hình chính (mềm — chỗ đặt dòng báo) — UX flag: gộp vào spec Màn hình chính |
| 12 | Nhật ký lỗi & đo kiểm chứng | Meta | MVP | Approved | design/gdd/mistake-log.md | Đấu với AI (`game-ended`, `scan-finished`), Phát hiện lỗi (qua Đấu với AI), Kiểm tra thành thạo, Giáo trình, Lưu trên máy, Phân tích sau ván (mềm), Luật cờ (mềm — xuất PGN), Màn hình chính (mềm), i18n (mềm) |
| 13 | i18n (inferred) | Meta | MVP | Approved | design/gdd/i18n.md | — |
| 14 | Màn hình chính & điều hướng (inferred) | UI | MVP | Approved | design/gdd/home-navigation.md | Kiểm tra thành thạo (mở khóa, bài kế tiếp), Giáo trình, Trình chạy bài học, Đấu với AI, Lưu trên máy (mềm — chờ kho mở lúc khởi động), i18n, Phân tích sau ván (mềm), Nhật ký lỗi (mềm) — UX flag: màn hình chính (gộp bề mặt của #11, #12) |
| 15 | Bản đồ thành thạo | UI | Vertical Slice | Not Started | — | Giáo trình, Kiểm tra thành thạo |
| 16 | Âm thanh phản hồi | Audio | MVP | Approved | design/gdd/feedback-audio.md | Bàn cờ (sự kiện `move-landed`), Trình chạy bài học (mềm), Kiểm tra thành thạo (mềm), Lưu trên máy (mềm — `settings`), Màn hình chính (mềm — nút loa), i18n (mềm) |
| 17 | Ôn tập ngắt quãng | Progression | Vertical Slice | Not Started | — | Kiểm tra thành thạo, Lưu trên máy, Nhật ký lỗi |
| 18 | Kho bài tập (Lichess puzzle) | Progression | Alpha | Not Started | — | Luật cờ, Giáo trình |
| 19 | Giải đấu | Gameplay | Vertical Slice | Not Started | — | Đấu với AI, Elo |
| 20 | Tài khoản & đồng bộ | Persistence | Alpha | Not Started | — | Lưu trên máy |
| 21 | Đấu online & ghép cặp | Gameplay | Alpha | Not Started | — | Luật cờ, Bàn cờ, Tài khoản |
| 22 | Elo | Progression | Alpha | Not Started | — | Đấu với AI, Đấu online (kết quả ván) |
| 23 | Bài xếp lớp | Progression | Full Vision | Not Started | — | Giáo trình, Trình chạy bài học, Kiểm tra thành thạo |
| 24 | Công cụ soạn bài (inferred) | Meta | Vertical Slice | Not Started | — | Bàn cờ, Giáo trình |
| 25 | Màn hình HLV | UI | Full Vision | Not Started | — | Nhật ký lỗi, Bản đồ thành thạo, Tài khoản |

> Giải đấu (19) ở Vertical Slice là bản đấu với bot; bản online cần Đấu online và
> Elo ở Alpha. Elo (22) được dùng ở VS chỉ ở dạng đọc (xếp hạt giống bot).

---

## Categories

| Category | Description | Systems here |
|----------|-------------|--------------|
| **Core** | Nền móng mọi hệ phụ thuộc | Luật cờ, Tích hợp Stockfish |
| **Gameplay** | Học và đấu | Phát hiện lỗi, Xem hậu quả, Trình chạy bài học, Đấu với AI, Phân tích sau ván, Giải đấu, Đấu online |
| **Progression** | Người học tiến bộ theo thời gian | Giáo trình, Thành thạo, Ôn tập, Kho bài tập, Elo, Bài xếp lớp |
| **Persistence** | Lưu và liên tục | Lưu trên máy, Tài khoản & đồng bộ |
| **UI** | Hiển thị cho người học | Bàn cờ, Màn hình chính, Bản đồ thành thạo, Màn hình HLV |
| **Audio** | Âm thanh | Âm thanh phản hồi |
| **Meta** | Ngoài vòng chính | Nhật ký lỗi & đo kiểm chứng, i18n, Công cụ soạn bài |

---

## Priority Tiers

| Tier | Definition | Target Milestone | Design Urgency |
|------|------------|------------------|----------------|
| **MVP** | Cần để kiểm chứng giả thuyết cốt lõi (xem hậu quả + dẫn về bài học) | Bản chơi thử đầu tiên, Bậc 1 | Design FIRST |
| **Vertical Slice** | Bậc 1–2 trọn vẹn: ôn tập, bản đồ thành thạo, giải với bot | Vertical slice | Design SECOND |
| **Alpha** | Steps bậc 1–6, tài khoản, đấu online, Elo | Alpha | Design THIRD |
| **Full Vision** | Yusupov, bài xếp lớp, màn hình HLV | Beta / Release | Design as needed |

---

## Dependency Map

### Foundation Layer (no dependencies)

1. Luật cờ — mọi hệ đọc trạng thái bàn và nước hợp lệ qua đây; phần lớn do thư viện lo.
2. Tích hợp Stockfish — hợp đồng là FEN (+ `moves` tùy chọn) vào, nước đi/đánh giá ra (UCI); phụ thuộc cứng Luật cờ (kiểm tra FEN, nước engine, PV, vị trí kết thúc).
3. Lưu dữ liệu trên máy — kho lưu chung cho tiến độ, lịch sử ván, nhật ký lỗi.
4. i18n — chuỗi giao diện và lời giảng đều đi qua đây.

### Core Layer (depends on foundation)

1. Bàn cờ tương tác — depends on: Luật cờ, Giáo trình (mềm — từ vựng vai trò `threat`/`safe`/`idea`)
2. Giáo trình & dữ liệu bài học — depends on: Luật cờ, i18n, Tích hợp Stockfish (mềm — tên mức sức mạnh)

### Feature Layer (depends on core)

1. Phát hiện chủ đề lỗi — depends on: Luật cờ, Tích hợp Stockfish, Giáo trình (danh mục chủ đề)
2. Xem hậu quả & tua lại — depends on: Luật cờ, Tích hợp Stockfish (mềm), Bàn cờ, Phát hiện lỗi, Giáo trình (mềm — refutations)
3. Trình chạy bài học — depends on: Bàn cờ, Giáo trình, Xem hậu quả
4. Kiểm tra thành thạo & mở khóa — depends on: Giáo trình, Trình chạy bài học, Lưu trên máy
5. Đấu với AI — depends on: Luật cờ, Tích hợp Stockfish, Bàn cờ, Phát hiện lỗi, Xem hậu quả
6. Phân tích sau ván — depends on: Giáo trình, Phát hiện lỗi, Đấu với AI, Xem hậu quả (mềm), Kiểm tra thành thạo
7. Nhật ký lỗi & đo kiểm chứng — depends on: Phát hiện lỗi, Kiểm tra thành thạo, Lưu trên máy, Luật cờ (mềm)
8. *(VS)* Ôn tập ngắt quãng — depends on: Kiểm tra thành thạo, Lưu trên máy, Nhật ký lỗi
9. *(VS)* Giải đấu — depends on: Đấu với AI, Elo
10. *(Alpha)* Kho bài tập — depends on: Luật cờ, Giáo trình
11. *(Alpha)* Tài khoản & đồng bộ — depends on: Lưu trên máy
12. *(Alpha)* Đấu online & ghép cặp — depends on: Luật cờ, Bàn cờ, Tài khoản
13. *(Alpha)* Elo — depends on: kết quả ván từ Đấu với AI và Đấu online
14. *(FV)* Bài xếp lớp — depends on: Giáo trình, Trình chạy bài học, Kiểm tra thành thạo

### Presentation Layer (depends on features)

1. Màn hình chính & điều hướng — depends on: Trình chạy bài học, Đấu với AI, i18n, Kiểm tra thành thạo
2. Âm thanh phản hồi — depends on: Bàn cờ
3. *(VS)* Bản đồ thành thạo — depends on: Giáo trình, Kiểm tra thành thạo
4. *(FV)* Màn hình HLV — depends on: Nhật ký lỗi, Bản đồ thành thạo, Tài khoản

### Polish Layer (depends on everything)

1. *(VS)* Công cụ soạn bài — depends on: Bàn cờ, Giáo trình

**Bottleneck:** Luật cờ (gần như mọi hệ), Giáo trình (9 hệ phụ thuộc), Phát hiện lỗi (4), Tích hợp Stockfish (3).
**Leaf (thiết kế muộn được):** Màn hình chính, Bản đồ thành thạo, Âm thanh, Bài xếp lớp, Công cụ soạn bài, Màn hình HLV.

---

## Recommended Design Order

Giáo trình đứng đầu dù ở layer Core: concept ghi "giáo trình trước tiên", đây là
bottleneck lớn nhất, còn Luật cờ / Lưu trên máy / i18n chủ yếu là bọc thư viện —
Giáo trình chỉ cần chúng ở dạng hợp đồng (FEN, mã chuỗi).

| Order | System | Priority | Layer | Agent(s) | Est. Effort |
|-------|--------|----------|-------|----------|-------------|
| 1 | Giáo trình & dữ liệu bài học | MVP | Core | game-designer, systems-designer | L |
| 2 | Luật cờ | MVP | Foundation | lead-programmer | S |
| 3 | Tích hợp Stockfish | MVP | Foundation | ai-programmer | M |
| 4 | Phát hiện chủ đề lỗi | MVP | Feature | ai-programmer, game-designer | L |
| 5 | Xem hậu quả & tua lại | MVP | Feature | game-designer, ux-designer | M |
| 6 | Bàn cờ tương tác | MVP | Core | ux-designer, lead-programmer | M |
| 7 | Trình chạy bài học | MVP | Feature | game-designer | M |
| 8 | Kiểm tra thành thạo & mở khóa | MVP | Feature | systems-designer | S |
| 9 | Đấu với AI | MVP | Feature | game-designer, ai-programmer | M |
| 10 | Phân tích sau ván | MVP | Feature | game-designer, ux-designer | M |
| 11 | Nhật ký lỗi & đo kiểm chứng | MVP | Feature | systems-designer | S |
| 12 | Lưu dữ liệu trên máy | MVP | Foundation | lead-programmer | S |
| 13 | i18n | MVP | Foundation | lead-programmer | S |
| 14 | Màn hình chính & điều hướng | MVP | Presentation | ux-designer | S |
| 15 | Âm thanh phản hồi | MVP | Presentation | sound-designer | S |
| 16 | Bản đồ thành thạo | Vertical Slice | Presentation | ux-designer | S |
| 17 | Ôn tập ngắt quãng | Vertical Slice | Feature | systems-designer | M |
| 18 | Công cụ soạn bài | Vertical Slice | Polish | tools-programmer | M |
| 19 | Giải đấu | Vertical Slice | Feature | systems-designer | L |
| 20 | Tài khoản & đồng bộ | Alpha | Feature | network-programmer | M |
| 21 | Kho bài tập | Alpha | Feature | systems-designer | M |
| 22 | Elo | Alpha | Feature | systems-designer | S |
| 23 | Đấu online & ghép cặp | Alpha | Feature | network-programmer | L |
| 24 | Bài xếp lớp | Full Vision | Feature | game-designer | M |
| 25 | Màn hình HLV | Full Vision | Presentation | ux-designer | M |

Effort: S = 1 phiên, M = 2–3 phiên, L = 4+ phiên (ước lượng thô).

---

## Circular Dependencies

- **Giáo trình ↔ Phát hiện lỗi**: lỗi cần mã chủ đề để dẫn về bài, bài học nhắc tới loại lỗi. Cắt: Giáo trình sở hữu danh mục chủ đề; Phát hiện lỗi sở hữu bảng loại lỗi → chủ đề và chỉ trỏ tới mã có trong danh mục. Giáo trình chỉ đọc bảng đó lúc build. Lúc chạy không có vòng.
- **Giải đấu ↔ Elo**: giải cần Elo để xếp hạt giống, Elo cập nhật từ kết quả. Cắt: Elo nhận kết quả từ ván đấu (Đấu với AI, Đấu online), không từ Giải đấu; Giải đấu chỉ đọc Elo.

---

## High-Risk Systems

| System | Risk Type | Risk Description | Mitigation |
|--------|-----------|-----------------|------------|
| Phát hiện chủ đề lỗi | Technical | Báo nhầm lỗi → mất niềm tin vào Pillar 2; engine cho nước tốt chứ không cho lý do | Định nghĩa chính xác 3 loại lỗi, bộ test vị trí, prototype sớm |
| Giáo trình & dữ liệu bài học | Scope | ~150–200 bài một người soạn và tự duyệt; cấu trúc sai kéo theo 9 hệ | Chốt schema sớm, Công cụ soạn bài ở VS |
| Tích hợp Stockfish | Technical | GPL; giảm sức đủ yếu cho người mới; hiệu năng WASM trên máy tính bảng | ADR giấy phép, đo hiệu năng trên thiết bị CLB. Giảm sức: đã có hướng — lớp MultiPV tự viết, mức `beginner-1…4` (Skill 0 của SF19 vẫn quá mạnh, đo 2026-12-02); còn hiệu chỉnh khi chơi thử |
| Xem hậu quả & tua lại | Design | Trẻ nhỏ có thể thấy bị phạt | Giọng điệu nhẹ, chơi thử sớm với học viên nhỏ |

---

## Progress Tracker

| Metric | Count |
|--------|-------|
| Total systems identified | 25 |
| Design docs started | 15 |
| Design docs reviewed | 1 |
| Design docs approved | 4 |
| MVP systems designed | 15/15 |
| Vertical Slice systems designed | 0/4 |

---

## Next Steps

- [ ] Review and approve this systems enumeration
- [ ] Design MVP-tier systems first (use `/design-system [system-name]`) — bắt đầu với Giáo trình
- [ ] Run `/design-review` on each completed GDD
- [ ] Run `/gate-check technical-setup` when MVP systems are designed
- [ ] Validate the highest-risk systems with `/vertical-slice` before committing to Production

> **UX Flag — Xem hậu quả & tua lại (#6):** hệ có giao diện riêng (thanh điều khiển, hộp câu hỏi, trạng thái chờ). Ở Pre-Production chạy `/ux-design` cho thành phần này trước khi viết epic.

> **UX Flag — Bàn cờ tương tác (#3):** thành phần dùng chung có giao diện (bàn, bộ chọn quân phong, lớp chú thích, khả năng tiếp cận bằng bàn phím và trình đọc màn hình chưa quyết). Ở Pre-Production chạy `/ux-design` cho thành phần này trước khi viết epic.

> **UX Flag — Màn hình chính & điều hướng (#14):** bảy màn (chờ, chặn, chính, bài học, ván, phân tích, người phụ trách); nút chính gợi ý bước kế, danh sách bài, lối phụ. Ở Pre-Production chạy `/ux-design` cho Màn hình chính trước khi viết epic; spec gộp bề mặt của #11 và thao tác xuất của #12.

> **UX Flag — Lưu dữ liệu trên máy (#11):** góp hai bề mặt (dòng báo nhẹ "có thể không được lưu", màn chặn tab khác). Gộp vào spec `/ux-design` của Màn hình chính, không viết spec riêng.

> **UX Flag — Kiểm tra thành thạo & mở khóa (#8):** góp nội dung cho màn tổng kết `check` (đạt / chưa đạt / chưa chấm được) và trạng thái bài trên danh sách bài. Ở Pre-Production chạy `/ux-design` cho các màn đó trước khi viết epic.
