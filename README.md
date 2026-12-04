# Seat Booking - Snovasys Fresher Hiring Challenge 2026

**Name:** GANDI SREELEKHA
**Repo:** https://github.com/sreelekha5924/seat-booking-Snovasys-
**Live:** https://seat-booking-snovasys.onrender.com

## Proof
Event Created: Movie - 20 Seats - 2026-11-30 by organiser@test.com

![Screenshot](screenshot.png)

## Features
- Signup, Login
- Create Event - Capacity 0 = Unlimited, 80, 500, 10000 - No Limit
- Hold Seat - Expires in 2 min
- Book Seat - Idempotent, No Oversell
- My Bookings - My Holds + My Bookings only
- Clear Booking - Only Own Booking

## G1 Concurrency - CORE
SQLite Transaction + UNIQUE(eventId, seat) + WAL + busy_timeout 5000
5 parallel holds -> 1 wins, others fail. No oversell.

## G2 Hold TTL
expiresAt in DB + setInterval 10s + release on read. setTimeout NOT used.

## G3 Idempotency
Idempotency-Key header required + idempotency table. Same key twice -> same booking, no duplicate.

## G4 Authorisation
Server checks userEmail === owner else 403 on hold/clear and book/clear. UI hide is NOT security.

## API Table
| Method | Endpoint | Use |
| --- | --- | --- |
| POST | /api/auth/signup | Signup |
| POST | /api/auth/login | Login |
| POST | /api/events | Create Event |
| GET | /api/events | List Events |
| POST | /api/hold | Hold Seat |
| POST | /api/book | Book Seat |
| GET | /api/my | My Bookings |
| POST | /api/book/clear | Clear My Booking |

## Test
- Capacity 0, 80, 500, 10000 PASS
- 5 parallel holds -> 1 wins PASS
- Same Idempotency-Key twice -> same booking PASS
- Other user cancel -> 403 PASS
