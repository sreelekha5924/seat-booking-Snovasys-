const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const DB_FILE = path.join(__dirname, 'db.json');
let db = { users: [], events: [], bookings: [], holds: {} };
if (fs.existsSync(DB_FILE)) { try { db = JSON.parse(fs.readFileSync(DB_FILE)); } catch(e){} }

if(!db.events.find(e=>e.name==='Bahu')){
  db.events.push({id:'bahu-1', name:'Bahu', capacity:40, createdBy:'system'});
}
function save(){ fs.writeFileSync(DB_FILE, JSON.stringify(db)); }
save();

function hash(p){ return crypto.createHash('sha256').update(p).digest('hex'); }
function makeToken(email){ return Buffer.from(email + ':' + Date.now()).toString('base64'); }
function getUser(req){
  const t = (req.headers.authorization || '').replace('Bearer ','');
  if(!t) return null;
  try{ const email = Buffer.from(t,'base64').toString().split(':')[0]; return db.users.find(u=>u.email===email); }catch(e){ return null; }
}
function clearExpired(){
  const now = Date.now(); let changed=false;
  for(let k in db.holds){ if(db.holds[k].expiresAt < now){ delete db.holds[k]; changed=true; } }
  if(changed) save();
}
setInterval(clearExpired, 30000);

app.post('/api/auth/register', (req,res)=>{
  const {name,email,password} = req.body;
  if(!email || !password) return res.json({ok:false,error:'Email & Password required'});
  if(db.users.find(u=>u.email===email)) return res.json({ok:false,error:'User already exists, please Login'});
  db.users.push({name,email,password:hash(password),role:'admin'});
  save(); return res.json({ok:true,token:makeToken(email),message:'Registered'});
});
app.post('/api/auth/login', (req,res)=>{
  const {email,password} = req.body;
  const u = db.users.find(x=>x.email===email && x.password===hash(password));
  if(!u) return res.json({ok:false,error:'Wrong Email or Password'});
  return res.json({ok:true,token:makeToken(email),message:'Logged in'});
});
app.get('/api/events', (req,res)=>{ clearExpired(); res.json({ok:true,events:db.events,holds:db.holds,bookings:db.bookings}); });
app.post('/api/hold', (req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  clearExpired();
  const {eventId,seat} = req.body;
  const key=eventId+'_'+seat;
  if(db.bookings.find(b=>b.eventId===eventId && b.seat==seat)) return res.json({ok:false,error:'Already Booked'});
  if(db.holds[key]) return res.json({ok:false,error:'Already on Hold by someone'});
  db.holds[key]={user:u.email,expiresAt:Date.now()+5*60*1000};
  save(); res.json({ok:true,message:'Seat '+seat+' on Hold for 5 min'});
});
app.post('/api/hold/clear', (req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const {eventId,seat} = req.body;
  if(eventId && seat){ delete db.holds[eventId+'_'+seat]; }
  else { for(let k in db.holds){ if(db.holds[k].user===u.email) delete db.holds[k]; } }
  save(); res.json({ok:true,message:'Hold Cleared'});
});
app.post('/api/holds/clear-all', (req,res)=>{
  db.holds={}; save(); res.json({ok:true,message:'All Holds Cleared'});
});
app.post('/api/book', (req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const {eventId,seat} = req.body;
  const key=eventId+'_'+seat;
  if(db.bookings.find(b=>b.eventId===eventId && b.seat==seat)) return res.json({ok:false,error:'Already Booked'});
  if(db.holds[key] && db.holds[key].user!==u.email) return res.json({ok:false,error:'On Hold by other user'});
  delete db.holds[key];
  db.bookings.push({eventId,seat,user:u.email,at:new Date().toISOString()});
  save(); res.json({ok:true,message:'Booked Seat '+seat});
});
// NEW - CLEAR BOOKING - Cancel one booked seat
app.post('/api/book/clear', (req,res)=>{
  const u=getUser(req); if(!u) return res.json({ok:false,error:'Login first'});
  const {eventId,seat} = req.body;
  if(eventId && seat){
    const idx = db.bookings.findIndex(b=>b.eventId===eventId && b.seat==seat);
    if(idx===-1) return res.json({ok:false,error:'Seat '+seat+' is not Booked'});
    db.bookings.splice(idx,1);
  } else {
    // Clear my bookings only
    db.bookings = db.bookings.filter(b=>b.user!==u.email);
  }
  save(); res.json({ok:true,message:'Booking Cleared - Seat '+ (seat||'')});
});
// NEW - CLEAR ALL BOOKINGS
app.post('/api/book/clear-all', (req,res)=>{
  db.bookings=[]; save(); res.json({ok:true,message:'All Bookings Cleared'});
});
app.get('/', (req,res)=>res.sendFile(path.join(__dirname,'index.html')));
const PORT=process.env.PORT||10000;
app.listen(PORT, ()=>console.log('Live on '+PORT+' DB ready'));
