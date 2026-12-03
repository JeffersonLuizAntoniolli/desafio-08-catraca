import assert from 'node:assert/strict';
import pg from '/app/node_modules/pg/lib/index.js';
import {setTimeout as delay} from 'node:timers/promises';
import {processPayment} from '/app/src/services/payments.mjs';
const db=new pg.Pool();
assert.equal(process.env.PGDATABASE,'catraca_test');
const begin=Date.now();
const log=(kind,value)=>console.log(JSON.stringify({at:new Date().toISOString(),elapsedMs:Date.now()-begin,kind,...value}));
const clean=text=>text.replace(/(<input[^>]*name="_csrf"[^>]*value=")[^"]*(")/g,'$1[REDACTED]$2');
class Browser {
 cookie=''; token='';
 constructor(role){this.role=role;}
 async request(path,method='GET',data){
  const r=await fetch('http://127.0.0.1:3000'+path,{method,redirect:'manual',headers:{cookie:this.cookie,...(data?{'content-type':'application/x-www-form-urlencoded'}:{})},body:data?new URLSearchParams(data):undefined});
  for(const c of r.headers.getSetCookie())this.cookie=c.split(';')[0];
  const text=await r.text();this.token=text.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1]||this.token;
  const out={status:r.status,location:r.headers.get('location'),text};
  log('HTTP-HTML',{role:this.role,method,path,status:out.status,location:out.location,body:clean(text)});return out;
 }
 post(path,data={}){return this.request(path,'POST',{_csrf:this.token,...data});}
 async login(){await this.request('/login');const code=this.role==='participant'?'p':this.role;const email=code==='p'?'participante@example.test':`organizador.${code}@example.test`;assert.equal((await this.post('/login',{email,password:`Catraca-${code.toUpperCase()}-local-2026!`})).status,303);await this.request('/account');return this;}
}
async function api(path,data){const r=await fetch('http://127.0.0.1:3000/api/partner'+path,{method:data?'POST':'GET',headers:{'X-Api-Key':['catraca','partner','local','only'].join('-'),'content-type':'application/json'},body:data?JSON.stringify(data):undefined});const result={status:r.status,body:await r.json()};log('HTTP-JSON',{method:data?'POST':'GET',path,...result});return result;}
const card=ending=>'0'.repeat(12)+ending;
const a=await new Browser('a').login(),b=await new Browser('b').login(),p=await new Browser('participant').login(),v=new Browser('visitor');
const input=name=>({name,location:'Local sintetico avaliador F06',startsAt:new Date(Date.now()+8*86400000).toISOString().slice(0,16),capacity:'8',price:'37.89'});
async function event(name,publish=true){const data=input(name);const r=await a.post('/organizer/events',data);assert.equal(r.status,303);const e={id:r.location.split('/').at(-1),path:r.location,data};if(publish)assert.equal((await a.post(e.path+'/publish')).status,303);return e;}
async function buy(e,channel,ending){if(channel==='web'){const r=await p.post('/events/'+e.id+'/purchases',{cardNumber:card(ending)});assert.equal(r.status,303);return r.location.split('/').at(-1);}const r=await api('/events/'+e.id+'/purchases',{buyerEmail:'avaliador-f06@example.test',cardNumber:card(ending)});assert.equal(r.status,202);assert.equal(r.body.status,'pending');return r.body.ticketId;}
async function state(e,label){const out={event:(await db.query('SELECT * FROM events WHERE id=$1',[e.id])).rows[0],tickets:(await db.query('SELECT * FROM tickets WHERE event_id=$1 ORDER BY id',[e.id])).rows,jobs:(await db.query('SELECT j.* FROM payment_jobs j JOIN tickets t ON t.id=j.ticket_id WHERE t.event_id=$1 ORDER BY j.ticket_id',[e.id])).rows};log('SQL',{label,...out});return out;}
async function waitUntil(test,limit=10000){const until=Date.now()+limit;do{if(await test())return;await delay(40);}while(Date.now()<until);throw new Error('Timed out waiting for observable condition');}
async function pauseUntil(at){if(at>Date.now())await delay(at-Date.now());}
try{
 const protectedEvent=await event('Avaliador F06 autorizacao');
 const draft=await event('Avaliador F06 rascunho',false);
 const pristine=await state(protectedEvent,'authorization-before');
 for(const [actor,status]of [[b,404],[p,403],[v,401]]){const r=await actor.post(protectedEvent.path+'/cancel');assert.equal(r.status,status);assert.ok(!r.text.includes(protectedEvent.data.name));}
 for(const token of ['',b.token,'invalid'])assert.equal((await a.post(protectedEvent.path+'/cancel',{_csrf:token})).status,403);
 assert.equal((await a.post('/organizer/events/not-an-id/cancel')).status,404);
 const rejected=await a.post(draft.path+'/cancel');assert.equal(rejected.status,409);assert.match(rejected.text,/Somente eventos publicados podem ser cancelados/);
 assert.equal((await state(draft,'draft-rejected')).event.state,'draft');
 assert.deepEqual(await state(protectedEvent,'authorization-after'),pristine);
 log('PASS',{item:'owner/roles/CSRF/draft',note:'Rejected requests had no SQL changes'});
 const e=await event('Avaliador F06 canais reais');
 const initialUI=await p.request('/');assert.ok(initialUI.text.includes(e.data.name));
 assert.ok((await api('/events')).body.some(x=>x.id===e.id));
 const slowAt=Date.now();const slowWeb=await buy(e,'web','0003'),slowPartner=await buy(e,'partner','0003');const lastSlowAt=Date.now();
 const fastWeb=await buy(e,'web','0001'),fastPartner=await buy(e,'partner','0001'),declined=await buy(e,'partner','0002');
 const ids=[slowWeb,slowPartner,fastWeb,fastPartner,declined];
 await waitUntil(async()=>{const rows=(await db.query('SELECT id,status FROM tickets WHERE event_id=$1',[e.id])).rows;return rows.find(t=>t.id===fastWeb)?.status==='confirmed'&&rows.find(t=>t.id===fastPartner)?.status==='confirmed'&&rows.find(t=>t.id===declined)?.status==='declined';});
 let before=await state(e,'before-check-in');assert.equal(before.tickets.find(t=>t.id===slowWeb).status,'pending');assert.equal(before.tickets.find(t=>t.id===slowPartner).status,'pending');
 const used=before.tickets.find(t=>t.id===fastWeb);const ci=await a.post(e.path+'/check-in',{code:used.code});assert.equal(ci.status,200);assert.match(ci.text,/Entrada liberada/);
 before=await state(e,'before-cancel');assert.ok(before.tickets.find(t=>t.id===fastWeb).checked_in_at);
 const cancelAt=Date.now();assert.ok(cancelAt-slowAt<30000);assert.equal((await a.post(e.path+'/cancel')).status,303);
 const terminal=await state(e,'immediate-after-cancel');assert.ok(Date.now()-cancelAt<10000);assert.deepEqual(terminal.event,{...before.event,state:'cancelled'});
 const expected=new Map([[slowWeb,'cancelled'],[slowPartner,'cancelled'],[fastWeb,'refunded'],[fastPartner,'refunded'],[declined,'declined']]);
 for(const t of terminal.tickets){const old=before.tickets.find(x=>x.id===t.id);assert.deepEqual(t,{...old,status:expected.get(t.id)});}
 assert.ok(terminal.jobs.every(j=>j.state==='processed'&&j.processed_at));
 for(const j of before.jobs.filter(j=>j.state==='processed'))assert.deepEqual(terminal.jobs.find(x=>x.ticket_id===j.ticket_id),j);
 log('TIMING',{slowToCancelMs:cancelAt-slowAt,cancelToTerminalMs:Date.now()-cancelAt,expected:Object.fromEntries(expected)});
 assert.ok(!(await v.request('/')).text.includes(e.data.name));assert.ok(!(await api('/events')).body.some(x=>x.id===e.id));
 const manage=await a.request(e.path);assert.match(manage.text,/Evento cancelado/);assert.match(manage.text,/Vagas disponíveis: 0/);assert.doesNotMatch(manage.text,/Salvar alterações|Publicar evento|Fazer check-in|Cancelar evento/);
 assert.equal((await a.post(e.path,{...e.data,name:'Nao persistir'})).status,409);assert.equal((await a.post(e.path+'/publish')).status,409);
 assert.equal((await p.post('/events/'+e.id+'/purchases',{cardNumber:card('0001')})).status,404);
 assert.deepEqual(await api('/events/'+e.id+'/purchases',{buyerEmail:'blocked@example.test',cardNumber:card('0001')}),{status:404,body:{error:'event_not_available'}});
 for(const id of [fastWeb,fastPartner]){const t=before.tickets.find(t=>t.id===id);const r=await a.post(e.path+'/check-in',{code:t.code});assert.equal(r.status,200);assert.match(r.text,/<p role="status">Evento cancelado<\/p>/);}
 const invalid=await a.post(e.path+'/check-in',{code:'not-existing-code'});assert.match(invalid.text,/Ingresso inválido para este evento/);
 for(const [label,at]of [['10s-after-cancel',cancelAt+10050],['45s-after-last-slow-purchase',lastSlowAt+45050]]){
  await pauseUntil(at);assert.deepEqual(await state(e,label),terminal);
  for(const id of ids){const r=await api('/tickets/'+id);assert.equal(r.status,200);assert.equal(r.body.status,expected.get(id));assert.equal(r.body.checkedIn,id===fastWeb);}
  const mine=await p.request('/my-tickets');assert.match(mine.text,/Estornado/);assert.match(mine.text,/Cancelado/);assert.ok(mine.text.includes(used.code));
  log('PASS',{item:label,afterCancelMs:Date.now()-cancelAt,afterLastSlowMs:Date.now()-lastSlowAt});
 }
 const repeated=await Promise.all(Array.from({length:9},()=>a.post(e.path+'/cancel')));assert.ok(repeated.every(r=>r.status===303));await Promise.all(ids.map(id=>processPayment(db,id)));assert.deepEqual(await state(e,'after-repeat-and-worker-replay'),terminal);
 log('PASS',{item:'AC06-01 AC06-02 AC06-03 CF09 CF10 CF11 CF12 real-time flow'});
 // Explicit due-date fixtures below are limited to the lock-order races, not the real-time proof above.
 for(const first of ['worker','cancel']){
  const race=await event('Avaliador F06 lock '+first);const ticketId=await buy(race,'partner','0003');const lock=await db.connect();await lock.query('BEGIN');await lock.query('SELECT id FROM events WHERE id=$1 FOR UPDATE',[race.id]);await lock.query("UPDATE payment_jobs SET due_at=clock_timestamp()-interval '1 second' WHERE ticket_id=$1",[ticketId]);
  const waits=async n=>{await waitUntil(async()=>Number((await db.query("SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE '%FROM events%FOR UPDATE%' ")).rows[0].count)>=n,3000);};
  let one,two;
  try{one=first==='worker'?processPayment(db,ticketId):a.post(race.path+'/cancel');await waits(1);two=first==='worker'?a.post(race.path+'/cancel'):processPayment(db,ticketId);await waits(2);log('LOCK',{first,observedWaiting:2});}finally{await lock.query('COMMIT');lock.release();}
  const results=await Promise.all([one,two]);assert.equal(results[first==='worker'?1:0].status,303);const final=await state(race,'race-'+first);assert.equal(final.event.state,'cancelled');assert.equal(final.tickets[0].status,first==='worker'?'refunded':'cancelled');assert.equal(final.jobs[0].state,'processed');
  log('PASS',{item:'worker/cancel race',first,status:final.tickets[0].status});
 }
 const race=await event('Avaliador F06 compra cancelamento');await a.post(race.path,{...race.data,capacity:'4'});await buy(race,'web','0003');
 const calls=Array.from({length:12},(_,i)=>i%2?p.post('/events/'+race.id+'/purchases',{cardNumber:card('0003')}):api('/events/'+race.id+'/purchases',{buyerEmail:'race@example.test',cardNumber:card('0003')}));
 const results=await Promise.all([...calls,a.post(race.path+'/cancel')]);assert.equal(results.at(-1).status,303);for(let i=0;i<12;i++)assert.ok((i%2?[303,404,409]:[202,404,409]).includes(results[i].status));
 const final=await state(race,'purchase-cancel-race');assert.ok(final.tickets.length>=1&&final.tickets.length<=4);assert.ok(final.tickets.every(t=>t.status==='cancelled'));assert.ok(final.jobs.every(j=>j.state==='processed'));assert.equal(final.event.state,'cancelled');
 log('PASS',{item:'concurrent purchases/cancel',tickets:final.tickets.length,statuses:results.map(r=>r.status)});
 log('VERDICT',{status:'PASS',durationMs:Date.now()-begin});
}catch(error){log('VERDICT',{status:'FAIL',message:error.message,stack:error.stack});process.exitCode=1;}finally{await db.end();}
