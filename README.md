# Seat Booking - Snovasys Fresher Hiring Challenge 2026 - GANDI SREELEKHA
Live: https://seat-booking-snovasys.onrender.com
Repo: https://github.com/sreelekhasiri88/seat-booking-snovasys

## Screenshot - Proof Create Works
![Create Event Working](https://github.com/sreelekhasiri88/seat-booking-snovasys/blob/main/screenshot.png)
> Event Created: Movie - 20 Seats - 2026-11-30 by Test@gmail.com - Green message on main page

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

## API Table
| Method | Endpoint | What It Does | Gate |
| --- | --- | --- | --- |
| POST | /api/auth/register | Signup with role organiser/user | Auth |
| POST | /api/auth/login | Login returns token | Auth |
| POST | /api/events | Organiser creates event, capacity 0 to Unlimited | Functionality |
| GET | /api/events | List events + holds + bookings, live availability | Functionality |
| POST | /api/hold | Hold 1-10 seats for 2 min | G1, G2 |
| POST | /api/hold/clear | Clear my hold only | G4 |
| POST | /api/book | Confirm hold to booking, Idempotency-Key required | G1, G3, G4 |
| POST | /api/book/clear | Cancel my booking only | G4 |
| GET | /api/my | My events, my holds, my bookings | G4 |

## Hard Gates
- G1 No oversell: SQLite transaction + UNIQUE(eventId,seat) + WAL + busy_timeout, not JS if
- G2 Holds release: expiresAt now+2min, setInterval 10s + release on read
- G3 Idempotent: Idempotency-Key stored, retry returns same
- G4 Own only: Server checks userEmail === owner, 403 otherwise

## Architecture
Browser (index.html + create.html) -> Express server.js -> SQLite app.db (better-sqlite3) -> Tables: users, events, holds, bookings, idempotency

## Test
npm start -> node test.js -> Tests: 0,80,500,10000 capacity PASS, 5 parallel holds -> 1 wins G1 PASS, same Idempotency-Key twice -> same booking G3 PASS
