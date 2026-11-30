const BASE='http://localhost:10000';
async function test(){
  let email='org'+Date.now()+'@test.com';
  await fetch(BASE+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Org',email:email,password:'123456',role:'organiser'})});
  let l=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email,password:'123456'})}).then(r=>r.json());
  let t=l.token;
  console.log('CREATE EVENT TEST');
  let ev=await fetch(BASE+'/api/events',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({name:'Concert-Test',capacity:20})}).then(r=>r.json());
  console.log('Create:',ev.message,'- '+(ev.ok?'PASS':'FAIL'));
  let evGuest=await fetch(BASE+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Guest-Test',capacity:10,createdBy:'organiser'})}).then(r=>r.json());
  console.log('Create Guest (no login) must PASS:',evGuest.ok?'PASS':'FAIL');
  let evId=ev.id;
  console.log('G1 CONCURRENT HOLD - 5 parallel same seat, only 1 wins');
  let res=await Promise.all([1,2,3,4,5].map(()=>fetch(BASE+'/api/hold',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({eventId:evId,seats:[5]})}).then(r=>r.json())));
  console.log('Wins:',res.filter(x=>x.ok).length,'Expected 1 - '+(res.filter(x=>x.ok).length===1?'PASS G1':'FAIL'));
  console.log('G3 IDEMPOTENT - same key twice, 1 booking');
  await fetch(BASE+'/api/hold',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify({eventId:evId,seats:[6]})});
  let key='test-'+Date.now();
  let b1=await fetch(BASE+'/api/book',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t,'Idempotency-Key':key},body:JSON.stringify({eventId:evId,seats:[6]})}).then(r=>r.json());
  let b2=await fetch(BASE+'/api/book',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t,'Idempotency-Key':key},body:JSON.stringify({eventId:evId,seats:[6]})}).then(r=>r.json());
  console.log('Same result:',b1.message===b2.message?'PASS G3':'FAIL');
}
test();
