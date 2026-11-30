# PROMPTS.md - Snovasys Challenge - GANDI SREELEKHA
## 2026-11-28 - Initial Seat Booking
Asked: Create seat booking with hold. AI gave: Express + JSON file + GET with body. Wrong: GET with body fails on Android Chrome, seats empty. Did: Removed body from GET, tested on phone, seats showed. Commit: initial fix
## 2026-11-29 - Clear Booking
Asked: Want clear booking. AI gave: /api/book/clear without ownership check. Wrong: Any user could clear anyone's booking, violates G4. Did: Added server-side check userEmail === owner else 403. Commit: clear-booking-fix
## 2026-11-30 - Concurrency / No Oversell - G1
Asked: How to prevent oversell? AI gave: JS if-check `if already booked`. Wrong: Race - 2 concurrent requests both pass if and both book same seat. Did: Replaced with SQLite transaction + UNIQUE(eventId,seat) + BEGIN IMMEDIATE, DB guarantees, not JS if. Verified with test.js 5 parallel holds -> 1 wins. Commit: sqlite-g1-fix
## 2026-11-30 - Idempotency - G3
Asked: Confirm must be idempotent. AI gave: No key, just insert. Wrong: Double-click / retry creates duplicate booking. Did: Added Idempotency-Key header + idempotency table, return stored result on retry. Verified same key twice -> same booking. Commit: idempotency-fix
## 2026-11-30 - Authorisation - G4
Asked: User can cancel only own hold/booking. AI gave: Clear-all allowed anyone. Wrong: G4 violation, evaluator would fail. Did: Changed clear-all to clear only MY holds/bookings, server checks owner, 403 if not owner. Commit: g4-fix
## 2026-11-30 - Unlimited Seats
Asked: Don't give 50 or 60 limit, give unlimited. AI gave: capacity check capacity>500 blocked. Wrong: Hard limit 500 prevented large events. Did: Removed upper limit, only check capacity>0, now any number works. Commit: unlimited-fix
## 2026-11-30 - No Bahu Name
Asked: No need Bahu name. AI gave: Default event Bahu 40 pre-seeded in DB. Wrong: User wants empty start, own event names only. Did: Removed INSERT Bahu line, app starts with No Events, user creates own event. Commit: no-bahu-fix
