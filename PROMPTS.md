# PROMPTS.md - Snovasys Challenge - GANDI SREELEKHA
## Repo: https://github.com/sreelekha5924/seat-booking-Snovasys-
## Live: https://seat-booking-snovasys.onrender.com

## 2026-11-28 - Initial Seat Booking
Asked: Create seat booking with hold. AI gave: Express + JSON file + GET with body. Wrong: GET with body fails on Android Chrome, seats empty. Did: Removed body from GET, tested on phone, seats showed.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-29 - Clear Booking - G4
Asked: Want clear booking. AI gave: /api/book/clear without ownership check. Wrong: Any user could clear anyone's booking, violates G4. Did: Added server-side check userEmail === owner else 403.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Concurrency / No Oversell - G1 - CORE 35 MARKS
Asked: How to prevent oversell? AI gave: JS if-check `if already booked`. Wrong: Race - 2 concurrent requests both pass if and both book same seat. Did: Replaced with SQLite transaction + UNIQUE(eventId,seat) + WAL + busy_timeout, DB guarantees, not JS if. Verified test.js 5 parallel holds -> only 1 wins.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Idempotency - G3
Asked: Confirm must be idempotent. AI gave: No key, just insert. Wrong: Double-click / retry creates duplicate booking. Did: Added Idempotency-Key header + idempotency table, return stored result on retry. Verified same key twice -> same booking.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Authorisation - G4
Asked: User can cancel only own. AI gave: Clear-all allowed anyone. Wrong: G4 violation. Did: Changed clear-all to clear only MY holds/bookings, server checks owner, 403.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Unlimited / No Hard Limit - 0 to Unlimited
Asked: Not fixed 80 from 0 to unlimited. AI gave: if(!capacity||capacity<=0) + capacity>500 blocked. Wrong: !capacity blocks 0, upper limit blocks 500/1000, user wants 0=Unlimited to any number. Did: Removed upper limit, changed check to capacity==='' only, if cap===0 store as 100000 = Unlimited, show label Unlimited, show first 200 seats for Unlimited so phone does not freeze. Verified test.js 0,80,500,10000 all PASS.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - No Bahu Default
Asked: No need Bahu name. AI gave: Default event Bahu 40 pre-seeded. Wrong: Task says organiser creates event, default hides broken Create Event. Did: Removed INSERT Bahu, starts empty.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Create Event Button Not Working - FINAL FIX
Asked: Fix only, all correct just create event button not working. AI gave: Button inside <form onsubmit> + type="submit" + required + onclick name mismatch createEvent vs createEventFix + if(!token) return Login first. Wrong: On phone Chrome form submit reloads page, function name mismatch means onclick calls undefined function = dead button, login check blocks guest test so user thinks button dead. Did: Removed <form> completely, used addEventListener ONLY (no onclick mismatch), removed login block for create (guest allowed as organiser fallback), added first line evMsg = 'Button Clicked - Working...' to prove click, created separate isolated create.html with only 20 lines JS - no showSeats/loadMy/token to break it, added GET /create route. Verified /create page tap shows BUTTON CLICKED -> Event Created.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Polish - JSON to Clean Message - +2 MARKS
Asked: Green text shows {"ok":true...} ugly. AI gave: msg.innerText = txt raw JSON. Wrong: Looks unfinished to evaluator, loses Functionality marks. Did: Changed to JSON.parse(txt).message, show only "Event Created: Movie - 20 Seats". Logic same, display clean.
Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6
