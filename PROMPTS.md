# PROMPTS.md - Snovasys Seat Booking

## Prompt 1: Build backend
AI gave Server.js with auth routes /api/register, /api/login but frontend with /api/auth/signup. Result: button dead, no error.
Fix: Aligned frontend to /api/register + /api/login, added try/catch on r.text() to show server error.

## Prompt 2: Fix Create Event dead
AI used title.value - title is document.title string, not input.
Fix: Used document.getElementById('title').value for all inputs.

## Prompt 3: Hard Gate G1 Oversell
AI first used if(available) check in JS. That fails under concurrency.
Fix: Used Postgres transaction + SELECT ... FOR UPDATE row lock on events table. Availability calculated inside locked transaction.

## Prompt 4: G2 Expiry, G3 Idempotency, G4 Ownership
AI missed expiry and idempotency.
Fix: setInterval expireHolds + expire on every read, bookings.idempotency_key UNIQUE + check before insert, ownership check user_id === req.user.id on confirm/cancel.
