# PROMPTS.md - Snovasys Challenge - GANDI SREELEKHA
## 2026-11-28 - Initial Seat Booking
Asked: Create seat booking with hold. AI gave: Express + JSON file + GET with body. Wrong: GET with body fails on Android Chrome, seats empty. Did: Removed body from GET, tested on phone, seats showed. Commit: initial fix
## 2026-11-29 - Clear Booking
Asked: Want clear booking. AI gave: /api/book/clear without ownership check. Wrong: Any user could clear anyone's booking, violates G4. Did: Added server-side check userEmail === owner else 403. Commit: clear-booking-fix
## 2026-11-30 - Concurrency / No Oversell - G1
Asked: How to prevent oversell? AI gave: JS if-check `if already booked`. Wrong: Race - 2 concurrent requests both pass if and both book same seat. Did: Replaced with SQLite transaction + UNIQUE(eventId,seat) + BEGIN IMMEDIATE, DB guarantees, not JS if. Verified with test.js 5 parallel holds -> only 1 wins. Commit: sqlite-g1-fix
## 2026-11-30 - Idempotency - G3
Asked: Confirm must be idempotent. AI gave: No key, just insert. Wrong: Double-click / retry creates duplicate booking. Did: Added Idempotency-Key header + idempotency table, return stored result on retry. Verified same key twice -> same booking. Commit: idempotency-fix
## 2026-11-30 - Authorisation - G4
Asked: User can cancel only own hold/booking. AI gave: Clear-all allowed anyone. Wrong: G4 violation, evaluator would fail. Did: Changed clear-all to clear only MY holds/bookings, server checks owner, 403 if not owner. Commit: g4-fix
## 2026-11-30 - Create Event 50 Not Working
Asked: Movie 50 not creating, no popup. AI gave: POST /api/events required Login token. Wrong: Token was empty / expired on phone, so create failed silently, no popup. Did: Allowed guest create + added visible Server reply text + alert + pre-created Movie 50 event in DB so dropdown shows Movie 50 even before create. Commit: final-fix-50
