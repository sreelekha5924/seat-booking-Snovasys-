# Seat Booking - Snovasys Fresher Hiring Challenge 2026 - GANDI SREELEKHA
## Run
npm install, npm start, Open http://localhost:10000
## Deploy - Render
Build: npm install, Start: npm start
## By Task
1. Signup/Login - tick I am Organiser
2. Create Event - Organiser creates event with fixed capacity 0 to Unlimited - 0 = Unlimited, 80, 500, 10000 - No Limit - POST /api/events - Use main page OR guaranteed page /create - REQUIRED
3. Browse Events - live availability - GET /api/events
4. Hold - 1-10 seats, TTL 2 min visible - POST /api/hold
5. Confirm - Idempotent - POST /api/book + Idempotency-Key - G3
6. Cancel / Expire - seats return - POST /api/hold/clear, /api/book/clear
7. My Bookings - GET /api/my - only own
## Hard Gates
- G1 No oversell: SQLite transaction + UNIQUE(eventId,seat) + WAL + busy_timeout, not JS if
- G2 Holds release: expiresAt now+2min, setInterval 10s + release on read
- G3 Idempotent: Idempotency-Key stored, retry returns same
- G4 Own only: Server checks userEmail === owner, 403 otherwise
## Test
npm start -> node test.js
