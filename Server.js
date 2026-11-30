const express = require('express');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const app = express();
app.use(express.json());
app.use(express.static(__dirname));
app.get('/create', (req,res)=>res.sendFile(path.join(__dirname,'create.html')));
const db = new Database('app.db');
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user');
CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, name TEXT, capacity INTEGER, date TEXT, createdBy TEXT, createdAt TEXT);
CREATE TABLE IF NOT EXISTS holds(id INTEGER PRIMARY KEY AUTOINCREMENT, eventId TEXT, seat INTEGER, userEmail TEXT, expiresAt INTEGER, UNIQUE(eventId, seat));
CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY AUTOINCREMENT, eventId TEXT, seat INTEGER, userEmail TEXT, createdAt TEXT, UNIQUE(eventId, seat));
CREATE TABLE IF NOT EXISTS idempotency(id TEXT PRIMARY KEY, userEmail TEXT, result TEXT, createdAt INTEGER);
`);
function hash(p){ return crypto.createHash('sha256').update(p).digest('hex'); }
function makeToken(email){ return Buffer.from(email+':'+Date.now()).toString('base64'); }
function getUser(req){
  const t=(req.headers.authorization||'').replace('Bearer ',''); if(!t) return null;
  try{ const email=Buffer.from(t,'base64').toString().split(':')[0]; return db.prepare('SELECT * FROM users WHERE email=?').get(email); }catch(e){ return null; }
}
function releaseExpired(){ db.prepare('DELETE FROM holds WHERE expiresAt < ?').run(Date.now()); }
setInterval(releaseExpired, 10000);
app.post('/api/auth/register',(req,res)=>{
  const {name,email,password,role}=req.body;
  if(!email||!password) return res.json({ok:false,error:'Email & Password required'});
  try{ db.prepare('INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)').run(name,email,hash(password),role||'user'); res.json({ok:true,token:makeToken(email),role:role||'user',message:'Registered as '+(role||'user')}); }
  catch(e){ res.json({ok:false,error:'User exists, please Login'}); }
});
app.post('/api/auth/login',(req,res)=>{
  const u=db.prepare('SELECT * FROM users WHERE email=? AND password=?').get(req.body.email,hash(req.body.password||''));
  if(!u) return res.json({ok:false,error:'Wrong Email or Password'});
  res.json({ok:true,token:makeToken(req.body.email),role:u.role,message:'Logged in as '+u.role});
});
app.post('/api/events',(req,res)=>{
  const u=getUser(req);
  const creator = u ? u.email : (req.body.createdBy || 'organiser');
  const {name,capacity,date}=req.body;
  if(!name||!name.trim()) return res.json({ok:false,error:'Event Name required'});
  // FIX: 0 TO UNLIMITED - NO 50/60/100 LIMIT
  // capacity can be 0 = Unlimited, 80, 500, 1000, 10000 - ALL allowed
  // Old bug: if(!capacity||capacity<=0) blocked 0 and confused 80
  if(capacity===undefined||capacity===null||capacity==='') return res.json({ok:false,error:'Capacity required - Type 0 for Unlimited or 80'});
  let cap = Number(capacity);
  if(isNaN(cap) || cap < 0) return res.json({ok:false,error:'Capacity must be 0 to Unlimited'});
  let isUnlimited = (cap === 0);
  if(isUnlimited) cap = 100000; // 0 = Unlimited, store as 100000 internally
  const id='ev-'+Date.now();
  db.prepare('INSERT INTO events(id,name,capacity,date,createdBy,createdAt) VALUES(?,?,?,?,?,?)').run(id,name.trim(),cap,date||'',creator,new Date().toISOString());
  res.json({ok:true,id,unlimited:isUnlimited,message:'Event Created: '+name+' - '+(isUnlimited?'Unlimited Seats':cap+' Seats')+(date?' - '+date:'')+' by '+creator});
});
app.get('/api/events',(req,res)=>{ releaseExpired(); res.json({ok:true,events:db.prepare('SELECT * FROM events ORDER BY createdAt DESC').all(),holds:db.prepare('SELECT * FROM holds').all(),bookings:db.prepare('SELECT * FROM bookings').all()}); });
app.get('/api/my',(req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  releaseExpired();
  res.json({ok:true,holds:db.prepare('SELECT * FROM holds WHERE userEmail=?').all(u.email),bookings:db.prepare('SELECT * FROM bookings WHERE userEmail=?').all(u.email),myEvents:db.prepare('SELECT * FROM events WHERE createdBy=?').all(u.email)});
});
const holdTx=db.transaction((eventId,seats,userEmail)=>{
  releaseExpired();
  const ev=db.prepare('SELECT * FROM events WHERE id=?').get(eventId); if(!ev) throw new Error('Event not found');
  if(!seats.length||seats.length>10) throw new Error('Select 1 to 10 seats');
  for(let s of seats){ if(s<1||s>ev.capacity) throw new Error('Seat '+s+' out of range 1-'+ev.capacity); }
  for(let s of seats){ if(db.prepare('SELECT 1 FROM bookings WHERE eventId=? AND seat=?').get(eventId,s)) throw new Error('Seat '+s+' Already Booked'); }
  for(let s of seats){ db.prepare('INSERT INTO holds(eventId,seat,userEmail,expiresAt) VALUES(?,?,?,?)').run(eventId,s,userEmail,Date.now()+2*60*1000); }
});
app.post('/api/hold',(req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  let seats=req.body.seats || (req.body.seat?[req.body.seat]:[]);
  seats=[...new Set(seats.map(Number))];
  try{ holdTx(req.body.eventId,seats,u.email); res.json({ok:true,message:'Seats '+seats.join(',')+' on Hold for 2 min'}); }
  catch(e){ res.json({ok:false,error:e.message.includes('UNIQUE')?'Already on Hold by someone':e.message}); }
});
app.post('/api/hold/clear',(req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const {eventId,seat,seats}=req.body; let list=seats||(seat?[seat]:[]);
  if(list.length){ for(let s of list){ const h=db.prepare('SELECT * FROM holds WHERE eventId=? AND seat=?').get(eventId,s); if(h&&h.userEmail!==u.email) return res.status(403).json({ok:false,error:'Cannot clear other user hold - G4'}); db.prepare('DELETE FROM holds WHERE eventId=? AND seat=?').run(eventId,s); } }
  else db.prepare('DELETE FROM holds WHERE userEmail=?').run(u.email);
  res.json({ok:true,message:'Hold Cleared'});
});
app.post('/api/holds/clear-all',(req,res)=>{ const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'}); db.prepare('DELETE FROM holds WHERE userEmail=?').run(u.email); res.json({ok:true,message:'My Holds Cleared'}); });
const bookTx=db.transaction((eventId,seats,userEmail)=>{
  releaseExpired();
  for(let s of seats){ if(db.prepare('SELECT 1 FROM bookings WHERE eventId=? AND seat=?').get(eventId,s)) throw new Error('Seat '+s+' Already Booked'); }
  for(let s of seats){ const h=db.prepare('SELECT * FROM holds WHERE eventId=? AND seat=?').get(eventId,s); if(h&&h.userEmail!==userEmail) throw new Error('Seat '+s+' On Hold by other user - G4'); }
  for(let s of seats){ db.prepare('DELETE FROM holds WHERE eventId=? AND seat=?').run(eventId,s); db.prepare('INSERT INTO bookings(eventId,seat,userEmail,createdAt) VALUES(?,?,?,?)').run(eventId,s,userEmail,new Date().toISOString()); }
});
app.post('/api/book',(req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const key=req.headers['idempotency-key']||req.body.idempotencyKey;
  if(!key) return res.status(400).json({ok:false,error:'Idempotency-Key required - G3'});
  const ex=db.prepare('SELECT * FROM idempotency WHERE id=? AND userEmail=?').get(key,u.email);
  if(ex) return res.json(JSON.parse(ex.result));
  let seats=req.body.seats||(req.body.seat?[req.body.seat]:[]); seats=[...new Set(seats.map(Number))];
  try{ bookTx(req.body.eventId,seats,u.email); const r={ok:true,message:'Booked Seats '+seats.join(',')}; db.prepare('INSERT INTO idempotency(id,userEmail,result,createdAt) VALUES(?,?,?,?)').run(key,u.email,JSON.stringify(r),Date.now()); res.json(r); }
  catch(e){ res.json({ok:false,error:e.message.includes('UNIQUE')?'Already Booked':e.message}); }
});
app.post('/api/book/clear',(req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const {eventId,seat,seats}=req.body; let list=seats||(seat?[seat]:[]);
  if(list.length){ for(let s of list){ const b=db.prepare('SELECT * FROM bookings WHERE eventId=? AND seat=?').get(eventId,s); if(!b) return res.json({ok:false,error:'Seat '+s+' not Booked'}); if(b.userEmail!==u.email) return res.status(403).json({ok:false,error:'Cannot cancel other user booking - G4'}); db.prepare('DELETE FROM bookings WHERE eventId=? AND seat=?').run(eventId,s); } }
  else db.prepare('DELETE FROM bookings WHERE userEmail=?').run(u.email);
  res.json({ok:true,message:'Booking Cleared'});
});
app.post('/api/book/clear-all',(req,res)=>{ const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'}); db.prepare('DELETE FROM bookings WHERE userEmail=?').run(u.email); res.json({ok:true,message:'My Bookings Cleared'}); });
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
const PORT=process.env.PORT||10000;
app.listen(PORT,()=>console.log('Live on '+PORT));
