# Lưu dữ liệu trên máy

> **Status**: Approved (review 2026-12-08)
> **Creative Director Review (CD-GDD-ALIGN)**: skipped — Lean mode
> **Author**: mrtitoong + Claude
> **Last Updated**: 2026-12-30
> **Last Verified**: 2026-12-08
> **Implements Pillar**: Hạ tầng — phục vụ Pillar 3 (Lộ trình là xương sống: tiến độ không mất) và chỉ số kiểm chứng MVP

## Summary

Lưu dữ liệu trên máy là kho chung chia theo không gian tên, giữ tiến độ học và lịch sử ván
trong trình duyệt để không mất khi tải lại trang và để đo được tiêu chí kiểm chứng MVP qua
nhiều tuần. Hệ bọc bản ghi kèm phiên bản lược đồ, phát hiện dữ liệu hỏng, kho không dùng được
và tab trùng, chỉ báo cho người học một dòng nhẹ ở Màn hình chính, và giữ định dạng sẵn để
chuyển lên tài khoản ở Alpha.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `None (mềm: i18n, Màn hình chính)`

## Overview

Lưu dữ liệu trên máy là lớp hạ tầng giữ dữ liệu của ứng dụng trong trình duyệt của người
học, để tiến độ và lịch sử ván còn nguyên sau khi tải lại trang hay tắt máy. Hệ cung cấp một
**kho chung chia theo không gian tên**: mỗi hệ gọi đọc và ghi bản ghi của mình theo cặp
(không gian tên, khóa). MVP có `mastery` (Kiểm tra thành thạo), `mistakelog` (Nhật ký lỗi) và
`settings` (Âm thanh phản hồi, `feedback-audio.md`). Hình dạng từng bản ghi do hệ gọi sở hữu. Hệ này sở hữu: phong bì quanh bản ghi (phiên bản
lược đồ, thời điểm ghi); việc phát hiện kho không dùng được hoặc dữ liệu hỏng và báo lại cho
hệ gọi; cách xử lý khi ghi thất bại; và một định dạng đủ rõ để ở tầng Alpha, Tài khoản & đồng
bộ chuyển toàn bộ dữ liệu lên tài khoản mà không phải đoán. Dữ liệu không rời thiết bị trừ khi
người dùng tự xuất (Nhật ký lỗi). MVP có một hồ sơ duy nhất cho mỗi trình duyệt. Người học
không thao tác với hệ này; họ chỉ thấy kết quả của nó: bài đã đạt vẫn mở, ván cũ vẫn được
đếm. Thiếu hệ này, MVP không đo được tiêu chí kiểm chứng (5 ván trước và 5 ván sau khi học
bài, trải qua nhiều phiên) và người học mất tiến độ mỗi lần tải lại trang. Hệ **không** quyết
dữ liệu nào cần lưu, không gửi gì qua mạng và không có màn hình riêng.

*→ becomes an ADR: cơ chế lưu cụ thể của trình duyệt và hạn mức dung lượng (cả hai **NOT
SOURCEABLE** trong `docs/engine-reference/web/`).*

## Detailed Design

### Core Rules

**Kho và không gian tên**

1. **Không gian tên cố định.** MVP có `mastery` (Kiểm tra thành thạo), `mistakelog` (Nhật ký
   lỗi) và `meta` (hệ này: phiên bản lược đồ từng không gian tên, trạng thái tab, kết quả xin
   lưu lâu dài), và `settings` (Âm thanh phản hồi, khóa `audio`: cờ `muted`; thêm 2026-12-08,
   `feedback-audio.md` quy tắc 7). Đọc/ghi vào không gian tên lạ bị từ chối với lỗi `unknown-namespace` và ghi
   log. Hệ mới (Ôn tập, Tài khoản) đăng ký không gian tên của mình trong GDD của nó.
2. **Bản ghi.** Mỗi bản ghi định danh bằng (không gian tên, khóa); khóa là chuỗi (ví dụ
   `lessonId`, `gameId`). Giá trị là dữ liệu thuần chuyển được sang JSON, hình dạng do hệ gọi
   sở hữu. Hệ bọc nó trong **phong bì**: `v` (phiên bản lược đồ của không gian tên),
   `writtenAt` (thời điểm theo đồng hồ máy), `data`. Hệ không đọc hay kiểm tra bên trong
   `data`.
3. **Thao tác cho hệ gọi:** `loadAll(ns)` trả mọi bản ghi của không gian tên kèm danh sách
   khóa hỏng; `put(ns, key, data)` ghi đè cả bản ghi; `remove(ns, key)` xóa một bản ghi;
   `status()` trả trạng thái kho. `put` và `remove` trả `ok` hoặc `failed(lý do)`. Mỗi bản ghi
   được ghi trọn vẹn hoặc không ghi gì; MVP không có giao dịch nhiều bản ghi.
4. **Hệ không tự thử lại.** Ghi thất bại thì báo `failed` và chuyển sang `degraded`; giữ dữ
   liệu trong bộ nhớ và ghi lại ở lần thay đổi sau là việc của hệ gọi (Kiểm tra thành thạo,
   Nhật ký lỗi đã định). Cùng một khóa, lần ghi sau ghi đè lần trước theo thứ tự gọi. Hệ nhớ các khóa có lần ghi gần
   nhất thất bại; khóa ra khỏi danh sách khi một lần ghi khóa đó thành công (cross-review 2026-12-10, P4-10).
   **Ngoại lệ** (2026-12-30, LS-003): bản ghi kết quả xin lưu lâu dài trong `meta` (quy tắc 9)
   không phải tiến độ học; ghi nó thất bại thì chỉ ghi log, không chuyển `degraded`, lần mở
   sau xin lại.
5. **Dữ liệu hỏng.** Bản ghi không đọc được (không phân tích được, thiếu `v` hoặc `data`) bị
   loại khỏi kết quả `loadAll` và nằm trong danh sách khóa hỏng. Hệ **không xóa** nó (giữ để
   điều tra). Kiểm tra trường bên trong `data` là việc của hệ gọi.

**Phiên bản lược đồ**

6. Mỗi hệ gọi khai báo phiên bản lược đồ hiện tại của không gian tên mình và các bước nâng cấp
   `upgrade(từ v, data) → data`. Khi đọc:
   - **cùng phiên bản**: trả nguyên;
   - **cũ hơn**: chạy lần lượt các bước nâng cấp, trả dữ liệu đã nâng cấp và ghi lại ngay
     (ghi lại thất bại thì lần mở sau nâng cấp lại);
   - **mới hơn** (người dùng quay về bản ứng dụng cũ): không gian tên đó thành `read-only`;
     `loadAll` trả trạng thái `newer-version` và không trả bản ghi nào; mọi `put`/`remove` vào
     đó bị từ chối, để dữ liệu mới không bị ghi đè hỏng.

   Một bước nâng cấp ném lỗi thì bản ghi đó tính là hỏng (quy tắc 5).

**Khởi động, tab và lưu lâu dài**

7. **Mở kho.** Lúc khởi động hệ mở kho một lần và xác định trạng thái (bảng dưới). Hệ gọi chỉ
   `loadAll` sau khi kho mở xong. Quá `open_timeout_ms` (tạm 5000 ms; giá trị **NOT
   SOURCEABLE**, ADR lưu trữ chốt) mà chưa mở xong thì chuyển `unavailable`: Màn hình chính vẫn
   vào được, có dòng báo nhẹ (cross-review 2026-12-10, P4-11).
8. **Một tab ghi.** Tab mở kho đầu tiên là tab chính. Tab mở sau phát hiện tab chính đang
   chạy thì vào `other-tab`: không ghi gì và hiện màn chặn "Ứng dụng đang mở ở một tab khác.
   Hãy dùng tab đó, hoặc đóng nó rồi tải lại trang này." Khi tab chính đóng, tab `other-tab`
   **không** tự giành quyền; người dùng tải lại trang. Nút "Dùng ở tab này" (giành quyền ghi)
   là Open Question. Cơ chế phát hiện tab thuộc ADR (đề xuất: ADR-0005, Proposed).
   **Ngoại lệ** (ADR-0005, 2026-12-11): khi trình duyệt không có cơ chế khoá tab (ví dụ chạy
   qua http không an toàn), kho vẫn mở `ready` nhưng không bảo vệ tab; `meta` ghi
   `tabGuard: 'off'` và xuất kèm. Khi đó hai tab có thể ghi đè nhau.
9. **Xin lưu lâu dài.** Ở lần mở đầu tiên, hệ xin trình duyệt giữ dữ liệu lâu dài (không tự
   xóa khi máy thiếu chỗ), để đợt đo 4 tuần không mất dữ liệu giữa chừng; kết quả ghi vào
   `meta` và xuất kèm. Bị từ chối thì hệ vẫn chạy bình thường. Khả năng hỗ trợ của từng trình
   duyệt và quy tắc tự xóa **NOT SOURCEABLE**, quyết ở ADR.

**Cảnh báo và giới hạn**

10. **Dòng báo nhẹ.** Khi trạng thái là `unavailable` hoặc `degraded`, hoặc có không gian tên
    `read-only`, Màn hình chính hiện một dòng không chặn: "Tiến độ lần này có thể không được
    lưu trên máy." Chữ lấy từ i18n. Chỉ ở Màn hình chính, không trong bài học hay ván đấu;
    biến mất khi trạng thái về `ready`. Không có nút, không có mã lỗi kỹ thuật.
11. **Không có nút xóa cho người học.** `remove` dành cho hệ gọi (Nhật ký lỗi bỏ ván cũ nhất).
    `clearAll()` chỉ cho kiểm thử và công cụ dev, không có lối vào từ giao diện ở MVP.
12. **Định dạng sẵn cho Alpha.** Mỗi bản ghi mang đủ (không gian tên, khóa, `v`, `writtenAt`,
    `data`) và không tham chiếu gì chỉ tồn tại trên máy này (ngoài `deviceId` do Nhật ký lỗi tự
    sinh), để Tài khoản & đồng bộ đọc toàn bộ kho và đẩy lên tài khoản mà không cần biết hình
    dạng `data`.
13. **Hệ này không làm:** không quyết dữ liệu nào cần lưu; không kiểm tra trường bên trong
    `data`; không gửi gì qua mạng; không mã hóa; không có hồ sơ học viên (một hồ sơ mỗi trình
    duyệt, Open Questions); không lưu ván đang chơi dở (Đấu với AI OQ 3: MVP không khôi phục);
    không lưu kết quả phân tích đầy đủ kèm PV (Phát hiện lỗi OQ 7: chỉ Nhật ký lỗi lưu bản tối
    giản của nó).

### States and Transitions

Trạng thái kho trong một tab:

| Trạng thái | Ý nghĩa | Chuyển sang |
|---|---|---|
| `opening` | Đang mở kho, chưa đọc được | `ready` khi mở được và là tab chính; `other-tab` khi tab khác đang giữ; `unavailable` khi không mở được hoặc quá `open_timeout_ms` |
| `ready` | Đọc và ghi bình thường | `degraded` khi một lần ghi thất bại |
| `degraded` | Đọc được, còn ít nhất một khóa có lần ghi gần nhất thất bại (ví dụ hết dung lượng) | `ready` khi mọi khóa đó đã ghi lại thành công (quy tắc 4; cross-review 2026-12-10, P4-10) |
| `unavailable` | Không có chỗ lưu (trình duyệt chặn, chế độ không lưu): `loadAll` trả rỗng, `put` luôn `failed` | Không đổi trong phiên; tải lại trang để thử lại |
| `other-tab` | Tab khác đang là tab chính; không ghi, hiện màn chặn | Không đổi trong phiên |

`read-only` là cờ theo từng không gian tên (quy tắc 6), độc lập với trạng thái kho.

### Interactions with Other Systems

| Hệ | Chiều | Dữ liệu | Ai sở hữu giao diện |
|---|---|---|---|
| Kiểm tra thành thạo | vào và ra | `loadAll('mastery')` khi khởi động; `put` theo `lessonId` khi bản ghi đổi; khai báo phiên bản và bước nâng cấp | Hệ này |
| Nhật ký lỗi & đo kiểm chứng | vào và ra | `loadAll('mistakelog')`; `put` theo `gameId` (hoặc khóa riêng); `remove` khi vượt `max_games`; danh sách khóa hỏng (cho `corruptEntries`); `status()` (cho cảnh báo "chưa lưu lâu dài" trong tệp xuất) | Hệ này |
| Âm thanh phản hồi (`feedback-audio.md`) | vào và ra | Không gian tên `settings`, khóa `audio` (cờ `muted`; `feedback-audio.md` quy tắc 7) (cross-review 2026-12-08, C-09) | Hệ này |
| Màn hình chính & điều hướng (`home-navigation.md`) | ra | `status()` và cờ `read-only` để hiện dòng báo nhẹ; màn chặn `other-tab` | Hệ này (nội dung), Màn hình chính (vị trí) |
| i18n (`i18n.md`) | vào | Chữ của dòng báo và màn chặn | i18n |
| Ôn tập ngắt quãng *(VS)*, Tài khoản & đồng bộ *(Alpha)* | ra | Không gian tên mới (tự đăng ký); đọc toàn bộ kho để chuyển lên tài khoản | Hệ này |

**→ becomes an ADR:** cơ chế lưu của trình duyệt, cách bảo đảm ghi trọn vẹn từng bản ghi, cách
phát hiện tab khác, và xin lưu lâu dài.

*`systems-designer`, `gameplay-programmer` và `engine-programmer` không được tham vấn — Lean
mode. Xem lại thủ công trước khi vào production.*

## Edge Cases

*Formulas không có: hệ không định nghĩa quy tắc số nào (không ngưỡng, không tốc độ, không hạn
mức). `max_games` thuộc Nhật ký lỗi; hạn mức dung lượng thật **NOT SOURCEABLE**, thuộc ADR.*

**Dung lượng và ghi**

- **If kho đầy giữa phiên** (`put` thất bại vì hết dung lượng): trả `failed(quota)`, chuyển
  `degraded`, Màn hình chính hiện dòng báo nhẹ. Hệ gọi giữ dữ liệu trong bộ nhớ (quy tắc 4).
  Lần ghi sau thành công thì về `ready`.
- **If một bản ghi đơn lẻ quá lớn để ghi**: như kho đầy; bản ghi cũ cùng khóa còn nguyên (ghi
  trọn vẹn hoặc không ghi gì).
- **If `put` được gọi khi `opening`**: trả `failed(not-ready)`, ghi log; hệ gọi phải chờ mở
  xong (quy tắc 7). Không chuyển `degraded`.
- **If `put`/`remove` trong `other-tab` hoặc vào không gian tên `read-only`**: trả
  `failed(other-tab)` / `failed(read-only)`, không ghi gì.
- **If nâng cấp thành công nhưng ghi lại thất bại**: vẫn trả dữ liệu đã nâng cấp, chuyển
  `degraded`; lần mở sau nâng cấp lại từ bản cũ. Các bước nâng cấp phải cho cùng kết quả khi
  chạy lại trên cùng đầu vào.

**Phiên bản và dữ liệu hỏng**

- **If một không gian tên có cả bản ghi cũ hơn và mới hơn phiên bản ứng dụng**: chỉ cần một bản
  ghi mới hơn là cả không gian tên thành `read-only`; không trả một phần (phần còn lại có thể
  tham chiếu bản ghi mới).
- **If thiếu bước nâng cấp cho một khoảng phiên bản**: bản ghi đó tính là hỏng (quy tắc 5).
- **If bản ghi trong `meta` hỏng hoặc mất**: hệ tạo lại `meta`; phiên bản thật nằm trong `v`
  của từng bản ghi nên không mất thông tin; kết quả xin lưu lâu dài được xin lại.

**Tab**

- **If tab chính bị đóng đột ngột** (crash, tắt máy): lần mở sau **không** được kẹt ở
  `other-tab`; tab chính đã chết không còn tính là đang chạy. Cơ chế thuộc ADR; đây là yêu cầu
  cứng.
- **If hai tab mở gần như cùng lúc**: đúng một tab thành tab chính, không bao giờ hai; tab kia
  vào `other-tab` (trừ khi `tabGuard: 'off'`, quy tắc 8).
- **If tab chính bị ẩn hoặc chạy nền lâu**: vẫn là tab chính.

**Dữ liệu biến mất ngoài ý muốn**

- **If người dùng xóa dữ liệu trình duyệt hoặc trình duyệt tự xóa**: lần mở sau thấy kho rỗng
  và không có `meta`, coi như lần dùng đầu. Hệ không phân biệt được với học viên mới: mọi bài
  khóa lại, dữ liệu đo mất, `deviceId` mới. Đây là lý do của quy tắc 9; nhắc xuất dữ liệu
  định kỳ trong đợt đo là Open Question.
- **If trình duyệt ở chế độ ẩn danh hoặc xóa dữ liệu khi đóng**: hệ có thể không phát hiện
  được (**NOT SOURCEABLE**); trạng thái `ready`, dữ liệu mất khi đóng. Chấp nhận ở MVP.
- **If xin lưu lâu dài bị từ chối hoặc không hỗ trợ**: ghi kết quả vào `meta` (xuất kèm),
  không báo người học, chạy bình thường.

**Đồng hồ và lách luật**

- **If đồng hồ máy sai hoặc lùi giờ**: `writtenAt` ghi nguyên giá trị đồng hồ trả về. Hệ không
  dùng `writtenAt` cho logic nào; nó chỉ phục vụ chuyển lên tài khoản (Alpha) và điều tra.
- **If người dùng sửa tay dữ liệu trong trình duyệt** (ví dụ để mở khóa bài): hệ không chống.
  Chấp nhận ở MVP: không có điểm số hay phần thưởng để gian lận; dữ liệu sửa sai cấu trúc rơi
  vào trường hợp hỏng. Rủi ro lệch số liệu đo nhỏ ở quy mô CLB.
- **If `clearAll()` bị gọi**: xóa mọi không gian tên kể cả `meta`; chỉ xảy ra trong kiểm thử
  hoặc công cụ dev (không có lối vào từ giao diện).

## Dependencies

**Hệ này phụ thuộc:**

| Hệ | Mức | Dùng gì | Thiếu thì |
|---|---|---|---|
| i18n (`i18n.md`) | Mềm | Chữ của dòng báo nhẹ và màn chặn `other-tab` | Chữ trống, giao diện ẩn chữ (`i18n.md` quy tắc 6) |
| Màn hình chính & điều hướng (`home-navigation.md`) | Mềm | Chỗ đặt dòng báo nhẹ | Kho vẫn chạy; người học không thấy cảnh báo |

Không phụ thuộc cứng hệ nào: đây là tầng nền.

**Hệ phụ thuộc vào hệ này:**

| Hệ | Mức | Dùng gì |
|---|---|---|
| Kiểm tra thành thạo | **Cứng** | Không gian tên `mastery`: `loadAll`, `put`, bước nâng cấp |
| Nhật ký lỗi & đo kiểm chứng | **Cứng** | Không gian tên `mistakelog`: `loadAll`, `put`, `remove`, danh sách khóa hỏng, `status()` |
| Âm thanh phản hồi (`feedback-audio.md`) | Mềm | Không gian tên `settings`, khóa `audio` (`muted`). Thiếu thì `muted` chỉ nhớ trong phiên (cross-review 2026-12-08, C-09) |
| Màn hình chính & điều hướng (`home-navigation.md`) | Mềm | `status()`, cờ `read-only`, màn chặn `other-tab` |
| Ôn tập ngắt quãng *(VS)* | Cứng (dự kiến) | Không gian tên mới |
| Tài khoản & đồng bộ *(Alpha)* | Cứng (dự kiến) | Đọc toàn bộ kho để chuyển lên tài khoản (quy tắc 12) |

**Không phụ thuộc:** Đấu với AI, Phát hiện chủ đề lỗi, Phân tích sau ván (không lưu trực tiếp;
bản ghi ván đi qua Nhật ký lỗi); Luật cờ, Tích hợp Stockfish, Giáo trình (dữ liệu bài học đóng
gói trong ứng dụng, không nằm trong kho này).

## Visual/Audio Requirements

- **Không âm thanh** nào, kể cả khi ghi thất bại.
- **Dòng báo nhẹ:** tông trung tính như chữ thông tin phụ; không đỏ, không biểu tượng cảnh báo
  gắt, không nhấp nháy (người học là trẻ em; concept đặt giọng nhẹ nhàng). Biểu tượng thông tin
  trung tính là tùy chọn, art bible quyết (chưa có art bible).
- **Màn chặn `other-tab`:** chỉ chữ trên nền của ứng dụng; không minh họa ở MVP.

## Game Feel

- Người học không cảm nhận được hệ này: ghi chạy nền, không chặn thao tác, không có vòng quay
  chờ khi ghi.
- Mở kho xong trước khi Màn hình chính hiện tiến độ: không được thoáng hiện "mọi bài khóa" rồi
  mới đổi sang tiến độ thật. Trạng thái chờ lúc mở là việc của Màn hình chính. Thời gian mở kho
  tối đa là `open_timeout_ms` (quy tắc 7; giá trị tạm 5000 ms, **NOT SOURCEABLE**, chốt ở ADR).

## UI Requirements

- **Hai bề mặt**, nội dung do hệ này sở hữu, vị trí do Màn hình chính quyết: (1) dòng báo nhẹ,
  khóa i18n `storage.warning.unsaved`; (2) màn chặn `other-tab`, khóa `storage.other-tab.message`.
- Không nút, không mã lỗi kỹ thuật; câu ngắn, dễ đọc cho trẻ; qua i18n (MVP chỉ tiếng Việt).
- Màn chặn che toàn bộ ứng dụng để không thao tác nào trong tab đó dẫn tới ghi.
- **UX:** gộp hai bề mặt này vào spec `/ux-design` của Màn hình chính, không viết spec riêng.

## Cross-References

| GDD | Tham chiếu | Ở đâu trong GDD này |
|---|---|---|
| `mastery-check.md` | Core Rule 12 (không gian tên `mastery`, khóa `lessonId`); Edge Cases lưu trữ (cảnh báo thuộc hệ này); OQ 3, 8 | Quy tắc 1, 3, 4, 10; Interactions; Dependencies |
| `mistake-log.md` | Core Rule 8 (`mistakelog`, `max_games`, thử lại ở lần sau); Edge Cases (`corruptEntries`, hai tab, không dùng được); OQ 3, 6 | Quy tắc 1, 3–5, 8; AC 26–27 |
| `ai-opponent.md` | OQ 3 (không khôi phục ván dở ở MVP) | Quy tắc 13 |
| `mistake-detection.md` | OQ 7 (kết quả phân tích không lưu qua phiên) | Quy tắc 13 |
| `post-game-analysis.md` | OQ 1 (xem lại ván cũ ở tầng sau) | Open Questions |
| `game-concept.md` | MVP mục 5 (lưu trên máy, chuyển lên tài khoản ở Alpha); tiêu chí đo 4 tuần | Overview; quy tắc 9, 12 |

## Acceptance Criteria

Nhãn: **[Unit]** Vitest với kho giả tiêm vào (giả lập hết dung lượng, hỏng, tab khác);
**[Int]** Playwright trên trình duyệt thật; **[UI]** ảnh chụp lưu ở `production/qa/evidence/`.
Không có công thức (Formulas không có), nên tiêu chí lấy từ Detailed Design và Edge Cases.

**Không gian tên, bản ghi, thao tác (quy tắc 1–3)**

1. **[Unit]** **GIVEN** kho `ready`, **WHEN** `put('mastery','L1',{a:1})` rồi `loadAll('mastery')`, **THEN** `put` trả `ok`; `loadAll` trả đúng một bản ghi khóa `L1`, `data` = `{a:1}`, kèm `v` = phiên bản đã khai báo và một `writtenAt`.
2. **[Unit]** **GIVEN** kho `ready`, **WHEN** `put('foo','k',{})` và `loadAll('foo')`, **THEN** cả hai bị từ chối với `unknown-namespace`, có một dòng log, `mastery` không đổi.
3. **[Unit]** **GIVEN** `L1` có `{a:1}`, **WHEN** `put('mastery','L1',{a:2})` rồi `put('mastery','L1',{a:3})`, **THEN** `loadAll` trả `{a:3}`.
4. **[Unit]** **GIVEN** `L1` và `L2` tồn tại, **WHEN** `remove('mastery','L1')`, **THEN** trả `ok`, `loadAll` chỉ còn `L2`.
5. **[Unit]** **GIVEN** kho giả làm hỏng lần ghi giữa chừng, **WHEN** `put('mastery','L1',{a:2})` khi `L1` có `{a:1}`, **THEN** trả `failed`; lần `loadAll` sau trả `{a:1}` (không có dữ liệu nửa vời).

**Ghi thất bại và trạng thái (quy tắc 4, bảng trạng thái)**

6. **[Unit]** **GIVEN** `ready` và kho giả báo hết dung lượng, **WHEN** `put`, **THEN** trả `failed(quota)`, `status()` = `degraded`, hệ không tự ghi lại (kho giả nhận đúng 1 lần ghi).
7. **[Unit]** **GIVEN** `degraded` do khóa K1, **WHEN** `put` K1 thành công, **THEN** `status()` = `ready`. **GIVEN** K1 và K2 cùng ghi thất bại, **WHEN** chỉ `put` K2 thành công, **THEN** `status()` vẫn `degraded` (cross-review 2026-12-10, P4-10).
8. **[Unit]** **GIVEN** kho giả không mở được, **WHEN** khởi động, **THEN** `status()` = `unavailable`, `loadAll` trả rỗng, mọi `put` trả `failed`, không ném ngoại lệ.
9. **[Unit]** **GIVEN** `opening`, **WHEN** `put`, **THEN** trả `failed(not-ready)`, trạng thái không thành `degraded`.

**Dữ liệu hỏng (quy tắc 5)**

10. **[Unit]** **GIVEN** `mastery` có `L1` hợp lệ, `L2` là chuỗi không phân tích được, `L3` thiếu `v`, **WHEN** `loadAll('mastery')`, **THEN** trả `L1` và danh sách khóa hỏng `[L2, L3]`; `L2`, `L3` vẫn còn trong kho giả.

**Phiên bản (quy tắc 6)**

11. **[Unit]** **GIVEN** `mastery` khai báo `v` = 2 với bước 1→2 thêm `b:0`, kho có `L1` ở `v` = 1, **WHEN** `loadAll`, **THEN** trả `L1` có `b:0`, và kho giả nhận một lần ghi `L1` ở `v` = 2.
12. **[Unit]** **GIVEN** ứng dụng `v` = 2, kho có `L1` ở `v` = 3, **WHEN** `loadAll('mastery')`, **THEN** trả `newer-version` và không bản ghi nào; `put('mastery', …)` và `remove` trả `failed(read-only)`; `L1` trong kho vẫn `v` = 3, không đổi; `mistakelog` vẫn ghi được.
13. **[Unit]** **GIVEN** `L1` ở `v` = 1 và `L2` ở `v` = 3, ứng dụng `v` = 2, **WHEN** `loadAll`, **THEN** cả không gian tên `read-only`, không trả bản ghi nào.
14. **[Unit]** **GIVEN** bản ghi `v` = 1, ứng dụng `v` = 3, chỉ khai báo bước 2→3, **WHEN** `loadAll`, **THEN** bản ghi đó nằm trong danh sách khóa hỏng.
15. **[Unit]** **GIVEN** nâng cấp thành công nhưng ghi lại thất bại, **WHEN** `loadAll`, **THEN** vẫn trả dữ liệu đã nâng cấp, `status()` = `degraded`; mở lại với cùng đầu vào cho cùng kết quả.

**Tab (quy tắc 7–8)**

16. **[Int]** **GIVEN** ứng dụng mở ở tab A, **WHEN** mở tab B, **THEN** B hiện màn chặn `other-tab`; trong 60 giây thao tác ở B (nếu được), kho không nhận lần ghi nào (so ảnh chụp dữ liệu kho trước/sau).
17. **[Int]** **GIVEN** tab A là tab chính và bị đóng, **WHEN** tải lại tab B, **THEN** B thành `ready`. **GIVEN** tab A bị dừng đột ngột (đóng tiến trình trang), **WHEN** mở tab mới, **THEN** tab mới không kẹt ở `other-tab`.
18. **[Int]** **GIVEN** không tab nào mở, **WHEN** mở hai tab cùng lúc (20 lần lặp; số lần là ước lượng), **THEN** mỗi lần có đúng một tab `ready` và một tab `other-tab`.

**Lưu lâu dài, cảnh báo, giới hạn (quy tắc 9–12)**

19. **[Unit]** **GIVEN** lần mở đầu tiên, trình duyệt giả trả "từ chối", **WHEN** khởi động, **THEN** hệ xin lưu lâu dài đúng một lần, `meta` ghi "từ chối", `status()` = `ready`; **WHEN** mở lần hai, **THEN** không xin lại (trừ khi `meta` mất).
20. **[UI]** **GIVEN** trạng thái lần lượt `unavailable`, `degraded`, và `read-only` ở một không gian tên, **WHEN** mở Màn hình chính, **THEN** có đúng một dòng báo nhẹ (khóa i18n), không nút, không mã lỗi; màn bài học và màn ván đấu không có dòng này (3 ảnh). **GIVEN** trạng thái về `ready`, **THEN** dòng biến mất.
21. **[UI]** **GIVEN** `other-tab`, **THEN** màn chặn hiện đúng nội dung quy tắc 8 qua i18n (ảnh).
22. **[Int]** **GIVEN** bản build production, **WHEN** duyệt mọi màn MVP, **THEN** không có lối vào `clearAll` hay nút xóa dữ liệu nào.
23. **[Unit]** **GIVEN** kho có bản ghi ở `mastery` và `mistakelog`, **WHEN** đọc toàn bộ kho ở dạng thô, **THEN** mỗi bản ghi có đủ không gian tên, khóa, `v`, `writtenAt`, `data` và đọc được mà không cần mã của hệ gọi.
24. **[Int]** **GIVEN** ứng dụng chạy, **WHEN** theo dõi yêu cầu mạng qua một phiên học bài, chơi một ván và xuất dữ liệu, **THEN** hệ này không gửi yêu cầu mạng nào.

**Liên hệ thống**

25. **[Int]** **GIVEN** Kiểm tra thành thạo thật với kho thật trong trình duyệt, **WHEN** người học đạt bài 1, tải lại trang, mở Màn hình chính, **THEN** bài 1 vẫn `passed`, bài 2 vẫn `open`.
26. **[Int]** **GIVEN** Nhật ký lỗi thật, kho đã có `max_games` ván, **WHEN** một ván mới kết thúc rồi tải lại trang, **THEN** kho vẫn có `max_games` ván, ván cũ nhất đã bị `remove`, `droppedGames` tăng 1.
27. **[Int]** **GIVEN** kho có `L1` hợp lệ và một bản ghi `mistakelog` hỏng, **WHEN** khởi động với Kiểm tra thành thạo và Nhật ký lỗi thật, **THEN** tiến độ `L1` còn, tệp xuất có `corruptEntries` = 1, không có ngoại lệ.
28. **[Unit]** (cross-review 2026-12-10, P4-11) **GIVEN** kho giả không bao giờ trả kết quả mở, **WHEN** quá `open_timeout_ms`, **THEN** `status()` = `unavailable`, `loadAll` trả rỗng và Màn hình chính rời trạng thái chờ.

*Không kiểm thử được:* quy tắc 9 có thật sự chống trình duyệt tự xóa hay không (phụ thuộc
trình duyệt, **NOT SOURCEABLE**; AC 19 chỉ kiểm tra việc xin và ghi kết quả); chế độ ẩn danh
(đã chấp nhận không phát hiện được); phần lớn quy tắc 13 là phạm vi, chỉ AC 22 và 24 kiểm tra
được. AC 16–18 phụ thuộc cơ chế phát hiện tab do ADR chọn.

## Open Questions

| # | Câu hỏi | Ai quyết | Khi nào |
|---|---|---|---|
| 1 | Máy dùng chung ở CLB: có cần nhiều hồ sơ học viên trên một trình duyệt? (thay Kiểm tra thành thạo OQ 3, Nhật ký lỗi OQ 3) | Người dùng / Tài khoản & đồng bộ | Trước đợt đo ở CLB |
| 2 | Nút "Dùng ở tab này" để giành quyền ghi | Hệ này | Vertical Slice |
| 3 | Nhắc người phụ trách xuất dữ liệu định kỳ trong đợt đo 4 tuần (chống mất khi trình duyệt xóa) | Người dùng / Nhật ký lỗi | Trước đợt đo |
| 4 | ADR: cơ chế lưu, ghi trọn vẹn từng bản ghi, phát hiện tab (kể cả tab chết), xin lưu lâu dài, hạn mức dung lượng; chốt lại `max_games` của Nhật ký lỗi | ADR Lưu trên máy (đề xuất: ADR-0005, Proposed; `max_games` giữ 200 đến khi đo trên máy CLB) | Trước khi code |
| 5 | Nút xóa/đặt lại dữ liệu cho người dùng (CLB đổi máy cho học viên khác) | Hệ này / Màn hình chính | Vertical Slice |
| 6 | Có phát hiện được chế độ ẩn danh để cảnh báo không (**NOT SOURCEABLE**) | ADR (đề xuất ở ADR-0005, Proposed: không phát hiện được một cách tin cậy; chấp nhận ở MVP) | Trước khi code |
| 7 | Chuyển lên tài khoản khi cả máy và tài khoản đều có dữ liệu: gộp hay chọn một | Tài khoản & đồng bộ | Alpha |
| 8 | Xem lại ván cũ cần lưu bản ghi đầy đủ kèm PV (Phân tích sau ván OQ 1): không gian tên mới, dung lượng | Phân tích sau ván / hệ này | Vertical Slice |
