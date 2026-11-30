const BASE='http://localhost:10000';
async function test(){
  console.log('Test: Create Unlimited Event');
  const ev=await fetch(BASE+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'TestEvent',capacity:1000})}).then(r=>r.json());
  console.log('Create:',ev.message,'- '+(ev.ok?'PASS':'FAIL'));
  const all=await fetch(BASE+'/api/events').then(r=>r.json());
  console.log('Total Events:',all.events.length,'Names:',all.events.map(e=>e.name).join(', '));
}
test();
