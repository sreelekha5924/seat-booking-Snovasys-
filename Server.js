const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const JWT_SECRET = process.env.JWT_SECRET || 'snovasys-secret-change-me';
const PORT = process.env.PORT || 10000;

async function init() {
  await pool.query(`CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, name TEXT, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS events(id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id), title TEXT NOT NULL, capacity INT NOT NULL, date TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW());
  CREATE TABLE IF NOT EXISTS holds(id SERIAL PRIMARY KEY, event_id INT REFERENCES events(id), user_id INT REFERENCES users(id), seats INT NOT NULL, status TEXT DEFAULT 'active', expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW());
  CREATE TABLE IF NOT EXISTS bookings(id SERIAL PRIMARY KEY, event_id INT REFERENCES events(id), user_id INT REFERENCES users(id), hold_id INT UNIQUE, seats INT NOT NULL, status TEXT DEFAULT 'confirmed', idempotency_key TEXT UNIQUE, created_at TIMESTAMPTZ DEFAULT NOW());`);
  console.log('DB ready');
}
init();

// Expire holds - G2
async function expireHolds() {
  await pool.query(`UPDATE holds SET status='expired' WHERE status='active' AND expires_at < NOW()`);
}
setInterval(expireHolds, 10000);

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}

// Auth
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email + password required' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const r = await pool.query('INSERT INTO users(name,email,password) VALUES($1,$2,$3) RETURNING id,email', [name || email.split('@')[0], email, hash]);
    res.json({ ok: true, user: r.rows[0] });
  } catch (e) { res.status(400).json({ error: 'Email already exists' }); }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const r = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  if (!r.rows[0]) return res.status(400).json({ error: 'User not found' });
  const ok = await bcrypt.compare(password, r.rows[0].password);
  if (!ok) return res.status(400).json({ error: 'Wrong password' });
  const token = jwt.sign({ id: r.rows[0].id, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// Events
app.post('/api/events', auth, async (req, res) => {
  const { title, capacity, date } = req.body;
  if (!title || !capacity) return res.status(400).json({ error: 'Title + capacity required' });
  const r = await pool.query('INSERT INTO events(user_id,title,capacity,date) VALUES($1,$2,$3,$4) RETURNING *', [req.user.id, title, parseInt(capacity), date || new Date()]);
  res.json(r.rows[0]);
});

app.get('/api/events', auth, async (req, res) => {
  await expireHolds();
  const r = await pool.query(`SELECT e.*, COALESCE((SELECT SUM(seats) FROM holds WHERE event_id=e.id AND status='active'),0) as held_seats, COALESCE((SELECT SUM(seats) FROM bookings WHERE event_id=e.id AND status='confirmed'),0) as booked_seats FROM events e ORDER BY e.id DESC`);
  const list = r.rows.map(e => ({ ...e, held_seats: parseInt(e.held_seats), booked_seats: parseInt(e.booked_seats), available: e.capacity - parseInt(e.held_seats) - parseInt(e.booked_seats) }));
  res.json(list);
});

// HOLD - G1: Row lock + Transaction, NO if-only check
app.post('/api/events/:id/hold', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await expireHolds();
    const ev = await client.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!ev.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Event not found' }); }
    const seats = parseInt(req.body.seats);
    if (!seats || seats < 1) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Seats >=1' }); }
    const used = await client.query(`SELECT COALESCE((SELECT SUM(seats) FROM holds WHERE event_id=$1 AND status='active'),0) + COALESCE((SELECT SUM(seats) FROM bookings WHERE event_id=$1 AND status='confirmed'),0) as used`, [req.params.id]);
    const available = ev.rows[0].capacity - parseInt(used.rows[0].used);
    if (seats > available) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Only ' + available + ' seats left' }); }
    const expires = new Date(Date.now() + 2 * 60 * 1000);
    const h = await client.query('INSERT INTO holds(event_id,user_id,seats,expires_at) VALUES($1,$2,$3,$4) RETURNING *', [req.params.id, req.user.id, seats, expires]);
    await client.query('COMMIT');
    res.json(h.rows[0]);
  } catch (e) { await client.query('ROLLBACK'); res.status(500).json({ error: e.message }); }
  finally { client.release(); }
});

// CONFIRM - G3 Idempotent + G4 Ownership + G1 Lock
app.post('/api/holds/:id/confirm', auth, async (req, res) => {
  const key = req.headers['idempotency-key'];
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await expireHolds();
    const existing = await client.query('SELECT * FROM bookings WHERE idempotency_key=$1', [key]);
    if (existing.rows[0]) { await client.query('COMMIT'); return res.json({ booking: existing.rows[0], reused: true }); }
    const hold = await client.query('SELECT * FROM holds WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!hold.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Hold not found' }); }
    if (hold.rows[0].user_id !== req.user.id) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Not your hold' }); }
    if (hold.rows[0].status !== 'active') { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Hold ' + hold.rows[0].status }); }
    // Lock event to prevent oversell on confirm
    await client.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [hold.rows[0].event_id]);
    const b = await client.query('INSERT INTO bookings(event_id,user_id,hold_id,seats,idempotency_key) VALUES($1,$2,$3,$4,$5) RETURNING *', [hold.rows[0].event_id, req.user.id, hold.rows[0].id, hold.rows[0].seats, key]);
    await client.query(`UPDATE holds SET status='confirmed' WHERE id=$1`, [hold.rows[0].id]);
    await client.query('COMMIT');
    res.json({ booking: b.rows[0] });
  } catch (e) { await client.query('ROLLBACK'); res.status(500).json({ error: e.message }); }
  finally { client.release(); }
});

app.post('/api/holds/:id/cancel', auth, async (req, res) => {
  const r = await pool.query(`UPDATE holds SET status='cancelled' WHERE id=$1 AND user_id=$2 AND status='active' RETURNING *`, [req.params.id, req.user.id]);
  if (!r.rows[0]) return res.status(403).json({ error: 'Not your hold or not active' });
  res.json({ ok: true });
});

app.post('/api/bookings/:id/cancel', auth, async (req, res) => {
  const r = await pool.query(`UPDATE bookings SET status='cancelled' WHERE id=$1 AND user_id=$2 AND status='confirmed' RETURNING *`, [req.params.id, req.user.id]);
  if (!r.rows[0]) return res.status(403).json({ error: 'Not your booking' });
  res.json({ ok: true });
});

app.get('/api/my-bookings', auth, async (req, res) => {
  await expireHolds();
  const holds = await pool.query(`SELECT h.*, e.title FROM holds h JOIN events e ON e.id=h.event_id WHERE h.user_id=$1 ORDER BY h.id DESC`, [req.user.id]);
  const bookings = await pool.query(`SELECT b.*, e.title FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=$1 ORDER BY b.id DESC`, [req.user.id]);
  res.json({ holds: holds.rows, bookings: bookings.rows });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, () => console.log('Live on ' + PORT));
