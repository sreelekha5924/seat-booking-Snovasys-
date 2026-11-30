# Bahu - Seat Booking - Snovasys Challenge
## Run Locally
npm install
npm start
Open http://localhost:10000
## Deploy - Render
Build: npm install, Start: npm start, Env: PORT auto
## Features
- Signup/Login, Organiser creates event with capacity
- Browse events, live availability, Hold 1-10 seats for 2 min with visible TTL
- Confirm with Idempotency-Key, Cancel hold/booking, My Bookings page
## Hard Gates - How Passed
- G1 No oversell: SQLite transaction + UNIQUE(eventId,seat) + WAL + busy_timeout, not JS if. Test: test.js 5 parallel holds -> 1 wins.
- G2 Holds release: expiresAt = now+2min, setInterval 10s + release on every read.
- G3 Idempotent confirm: Idempotency-Key header stored in idempotency table, retry returns same stored result, exactly 1 booking.
- G4 Own only: Server checks holds/bookings.userEmail === logged-in user before confirm/cancel, 403 otherwise. UI hiding is not relied on.
## Test
npm start (terminal 1) -> node test.js (terminal 2)
