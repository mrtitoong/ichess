<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Board pointer spike (ADR-0009 "Verification before Accepted")

**Status:** items 1 and 2 concluded 2026-12-18; **item 3 (club tablet) waiting for the owner's device run.**

`index.html` implements ADR-0009 §2 as written (listeners on the root `<svg>`, children `pointer-events: none`,
`touch-action: none`, `user-select: none`, `-webkit-touch-callout: none`, `contextmenu` suppressed; primary mouse button
only; extra pointers ignored; `setPointerCapture` in `try/catch`; one gesture ends exactly once; `lostpointercapture` sends
`cancel` only while a gesture is active; rect cached at `pointerdown` and re-read after `scroll` (window, capture phase) or
`resize`; `ResizeObserver` cancels an active gesture; F1 mapping with the `xMidYMid meet` offset) and §4 (reduced motion =
0 ms slide that still emits `move-played` and `move-landed`). It is a stand-in for the future `view/pointer.ts`, not that code.

## Items 1 and 2: Playwright, real Chrome 159.0.8154.108 (mouse)
Run from the repo root: `SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/board-pointer-spike/run-mouse.mjs`

| Check | Result |
|---|---|
| A: drag off the board, then outside the window (-40, -40), release there | moves keep arriving (3 off the board, 6 total, last at board coords (-0.87, -2.30)); one end, `up` at `none` |
| B: drop below the board inside the window | one end, `up` at `none`; piece back on its square |
| C: right-button press and drag | no gesture (`ignored mouse button 2`), no end |
| D: wheel-scroll the page 120 px mid-drag, then release on c5 at its new screen position | end `up` at `c5` |
| E: normal drop e2 -> e4 | exactly one end (`up` at `e4`); the `lostpointercapture` that follows is ignored |
| Item 2: `reducedMotion: 'reduce'` (Playwright context option) | `matchMedia` true; slide duration 0, `move-landed` after 0 ms, events `move-played`, `move-landed` |
| Item 2 control: `no-preference` | `matchMedia` false; duration 250, landed after 251 ms, same two events |
| Negative control `?nocapture` | the release outside the window never reaches the board: no end at all (gesture stuck) |
| Negative control `?noreread` | the same scroll-then-drop lands on `c7` instead of `c5` |

WebKit: not run (Playwright's WebKit is not installed; ADR-0009 says "where available").

## Item 3: club tablet, touch and pen (owner, manual)
1. On the PC, from the repo root: `node prototypes/board-pointer-spike/serve-lan.mjs`. It prints `http://<PC IP>:4822/`.
   Allow Node through the Windows firewall if asked. The tablet must be on the same Wi-Fi.
2. Open that address on the tablet (Chrome; Safari on iPadOS too if one becomes available).
3. Do each step and note the result. The counters at the top track most of them.

| # | Step | Pass when | ADR / GDD |
|---|---|---|---|
| T1 | Drag the round piece to the green square **20 times** (finger) | "Đúng ô" >= 19 of 20 drops | AC 35 |
| T2 | Watch the counter "Nhấc <=100 ms" during T1 | >= 19 of the lifts counted | AC 37 |
| T3 | During every drag, check whether the page moves | "Trang cuộn khi kéo" stays 0 | AC 30 |
| T4 | Start a drag with one finger, touch the board with a second finger, finish the drag | "Ngón thứ hai bị bỏ qua" goes up; the drag finishes normally | AC 21 |
| T5 | Start a drag, then do an OS gesture (swipe from the edge / pull the notification shade) | the piece returns; "Hủy" goes up | AC 22 |
| T6 | Long-press the board (finger), then long-press the piece | no menu, no callout, no text selection; "Menu/chọn chữ" stays 0 | Edge Cases |
| T7 | Repeat T1 (5 drags are enough) and T6 with a pen, if the tablet has one | same as above | AC 35, Edge Cases |
| T8 | Turn on the OS "reduce motion" / "remove animations" setting, reload, tap "Thử trượt quân" | top line shows `reduced motion: true`; the piece jumps at once | Item 2 on the device |

4. Tap "Sao chép kết quả" and paste the text (it includes the browser's user agent), plus the tablet model, OS version
   and anything you saw in T4 to T6. Without this device evidence ADR-0009 stays Proposed.

## Files
`index.html` (the page), `run-mouse.mjs` (items 1 and 2), `serve-lan.mjs` (item 3).
