const BASE='http://localhost:10000';
async function test(){
  console.log('Test 1: Concurrent Hold - Same Seat - Only 1 should win');
  const l1=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'a@test.com',password:'123456'})}).then(r=>r.json()).catch(()=>({}));
  let t=l1.token;
  if(!t){ await fetch(BASE+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'A',email:'a@test.com',password:'123456'})}); const l=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'a@test.com',password:'123456'})}).then(r=>r.json()); t=l.token; }
  const results=await Promise.all([1,2,3,4,5].map(()=>fetch(BASE+'/api/hold',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({eventId:'bahu-1',seats:[10]})}).then(r=>r.json())));
  const ok=results.filter(x=>x.ok).length; console.log('Hold wins:',ok,'Expected: 1 - '+(ok===1?'PASS G1':'FAIL'));
  console.log('Test 2: Idempotent Confirm - Same Key Twice - Only 1 Booking');
  await fetch(BASE+'/api/hold/clear',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({eventId:'bahu-1',seats:[11]})});
  await fetch(BASE+'/api/hold',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({eventId:'bahu-1',seats:[11]})});
  const key='test-'+Date.now();
  const b1=await fetch(BASE+'/api/book',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t,'Idempotency-Key':key},body:JSON.stringify({eventId:'bahu-1',seats:[11]})}).then(r=>r.json());
  const b2=await fetch(BASE+'/api/book',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t,'Idempotency-Key':key},body:JSON.stringify({eventId:'bahu-1',seats:[11]})}).then(r=>r.json());
  console.log('Book1:',b1.message,'Book2:',b2.message,'Expected same - '+(b1.message===b2.message?'PASS G3':'FAIL'));
}
test();
