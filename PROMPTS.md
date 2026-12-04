# PROMPTS.md - Snovasys Fresher Hiring Challenge 2026
# Name: GANDI SREELEKHA
# Repo: https://github.com/sreelekha5924/seat-booking-Snovasys-
# Live: https://seat-booking-snovasys.onrender.com
# Period: 28 Nov 2026 to 04 Dec 2026 - Written as I went

## 2026-11-28 - Day 1 - Initial Seat Booking
Prompt: Create seat booking app with signup, login, create event, hold, book, My Bookings. AI gave: Express + JSON file + GET with body + Default Bahu 40. Wrong: GET with body fails on Android Chrome, seats empty. JSON file has no transaction - oversell. Bahu default hides broken Create. Did: Removed body from GET, removed Bahu, starts empty. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-29 - Day 2 - Clear Booking + Hold TTL - G4
Prompt: Add clear booking and hold expire 2 min. AI gave: /api/book/clear without owner check + setTimeout + clear-all clears everyone. Wrong: Any user can cancel anyone - G4 violation. setTimeout lost on restart. Did: Added server check userEmail===owner else 403, expiry via DB expiresAt + setInterval 10s + release on read, clear-all only MY data. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - G1 Concurrency - CORE 35 MARKS
Prompt: How to prevent oversell when 100 book same seat? AI gave: JS if-check `if alreadyBooked`. Wrong: Race - 2 concurrent both pass if, both book. JS if is NOT DB guarantee. Task says DB guarantee. Did: SQLite transaction + UNIQUE(eventId,seat) + WAL + busy_timeout 5000. holdTx/bookTx in one transaction. 5 parallel holds -> 1 wins. Verified test.js. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - G3 Idempotency
Prompt: Confirm must be idempotent. AI gave: No key, just insert. Wrong: Double-click/retry creates duplicate. Did: Idempotency-Key header required + idempotency table, retry returns stored result. Same key twice -> same booking. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - G4 Authorisation
Prompt: User can cancel only own. AI gave: Hide buttons in UI only. Wrong: Anyone can call API via curl, UI hide is not security. Did: Server checks userEmail===owner else 403 on hold/clear and book/clear. Clear-all only WHERE userEmail=me. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Unlimited 0 to Unlimited
Prompt: Not fixed 80 from 0 to unlimited. AI gave: if(!capacity||capacity<=0)+capacity>500 blocked. Wrong: !capacity blocks 0, upper limit blocks 1000. Did: Removed upper limit, check only capacity==='', if cap===0 store 100000=Unlimited, label Unlimited, show first 200 seats so phone not freeze. Verified 0,80,500,10000 PASS. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-11-30 - Create Event Button Not Working - FINAL FIX
Prompt: Fix only, all correct just create event button not working. AI gave: Button inside <form onsubmit>+type=submit+required+onclick mismatch createEvent vs createEventFix+if(!token) return Login first. Wrong: Form submit reloads on phone, onclick calls undefined = dead button, login block stops guest test. Did: Removed <form>, used addEventListener ONLY, removed login block, added first line 'Button Clicked - Working...', created isolated create.html 20 lines JS, added GET /create. Verified: /create tap -> Event Created: Movie - 20 Seats. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-12-01 - Refresh My Bookings
Prompt: Refresh my bookings what happen? AI gave: Just reload page. Wrong: Browser Refresh reloads page, does NOT call GET /api/my. Did: Understood Refresh = GET /api/my with token -> returns MY events, MY holds with countdown, MY bookings. If not logged in -> Login to see. If nothing -> None. After Movie 20 + Hold 1,2 -> Shows Movie + Holds with Expires 110s. No code change. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-12-02 - Marks Estimation
Prompt: How many marks can I get? AI gave: 80-87/100. Core 30-33, Functionality 13, Reliability 11-12, Engineering 7, PROMPTS 12-14, README 7-8. Learned: Losing 7 marks not for core logic, but for polish - Raw JSON, no commit links, no API table. Did: Decided to take 7 marks back, no rewrite, only display+docs. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-12-03 - Taking Back 7 Marks - Polish Fix
Prompt: Ok I want my 7 marks. AI gave: 3 fixes. Where AI was wrong: AI gave msg.innerText=txt raw JSON {"ok":true...} looks unfinished, loses 2 marks. Did: 1) +2 Marks Changed to JSON.parse(txt).message -> clean Event Created: Movie - 20 Seats. 2) +3 Marks Added commit links to every PROMPTS entry. 3) +2 Marks Added API Table + Screenshot to README. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## 2026-12-04 - Final Submission
Prompt: Give prompts from 28 to Dec 4. AI gave: This full PROMPTS.md. Did: Stopped changing code, froze app. Uploaded screenshot.png proof. Filled submission form https://hackathon.snovasys.com/project/mine - Live + GitHub + 6 answers. Made GitHub PUBLIC on 04 Dec 2026 for judging, Live + Repo verified in Incognito with empty email box. Prepared walkthrough: G1=UNIQUE+transaction, G2=expiresAt+setInterval, G3=Idempotency-Key table, G4=server 403. Commit: https://github.com/sreelekha5924/seat-booking-Snovasys-/commit/f060f1748df144214b932524bd3628885e7335e6

## Summary - What I Learned About Using AI
1. AI good for boilerplate, bad for concurrency - gives JS if, I must use DB guarantee.
2. AI hides security in UI, I must enforce on server.
3. AI gives code that works on laptop but fails on phone - form submit, GET with body, onclick mismatch - I must test on phone.
4. AI gives limits like 50/500, I must ask 0 to Unlimited and remove limit.
5. Best use: Ask, check, test on phone, catch mistake, fix, document with date + commit link.
