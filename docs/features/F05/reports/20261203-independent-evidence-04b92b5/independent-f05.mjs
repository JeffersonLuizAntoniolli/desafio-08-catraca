import assert from 'node:assert/strict';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
assert.equal(process.env.PGDATABASE,'catraca_test');
const db = new pg.Pool();
const started=Date.now();
function log(label,data){ console.log(JSON.stringify({label,...data})); }
class Browser {
  cookie=''; token='';
  async send(path, body, options={}) {
    const headers={cookie:this.cookie,...options.headers};
    if(body!==undefined) headers['content-type']=options.json?'application/json':'application/x-www-form-urlencoded';
    const r=await fetch('http://127.0.0.1:3000'+path,{method:body===undefined?'GET':'POST',redirect:'manual',headers,
      body:body===undefined?undefined:options.json?JSON.stringify(body):new URLSearchParams(body)});
    for(const c of r.headers.getSetCookie())this.cookie=c.split(';')[0];
    const html=await r.text();
    this.token=html.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1]||this.token;
    return {status:r.status,html,location:r.headers.get('location'),title:html.match(/<title>(.*?)<\/title>/)?.[1],message:html.match(/<p role="status">(.*?)<\/p>/)?.[1]};
  }
  async login(who){await this.send('/login'); assert.equal((await this.send('/login',{_csrf:this.token,email:who==='p'?'participante@example.test':`organizador.${who}@example.test`,password:`Catraca-${who.toUpperCase()}-local-2026!`})).status,303);await this.send('/account');return this;}
}
async function create(a,name){const r=await a.send('/organizer/events',{_csrf:a.token,name,startsAt:new Date(Date.now()+10*86400000).toISOString().slice(0,19),location:'Sala independente',capacity:'8',price:'43.21'});assert.equal(r.status,303);const path=r.location;assert.equal((await a.send(path+'/publish',{_csrf:a.token})).status,303);return {path,id:path.split('/').at(-1),name};}
async function readTicket(id){return (await db.query('SELECT id,event_id,code,status,price_cents,checked_in_at FROM tickets WHERE id=$1',[id])).rows[0];}
async function buy(p,event,end){const r=await p.send('/events/'+event.id+'/purchases',{_csrf:p.token,cardNumber:'0'.repeat(12)+end});assert.equal(r.status,303);return readTicket(r.location.split('/').at(-1));}
async function settled(t,status){while(Date.now()-started<15000){const r=await readTicket(t.id);if(r.status===status)return r;await sleep(100);}throw Error('Worker timeout');}
async function check(a,e,code,label,expected,options={}){const r=await a.send(e.path+'/check-in',{_csrf:a.token,code,...options.body},options);assert.equal(r.status,options.status||200,label);if(expected)assert.equal(r.message,expected,label);log(label,{status:r.status,bodyExcerpt:r.message?`<p role="status">${r.message}</p>`:r.title});return r;}
async function invariant(event){return (await db.query("SELECT count(*)::int total,count(*) FILTER(WHERE status='confirmed')::int confirmed,count(*) FILTER(WHERE status IN('pending','confirmed'))::int occupied,count(*) FILTER(WHERE checked_in_at IS NOT NULL)::int checked,sum(price_cents)::int prices FROM tickets WHERE event_id=$1",[event.id])).rows[0];}
try {
 const a=await new Browser().login('a'),b=await new Browser().login('b'),p=await new Browser().login('p'),visitor=new Browser();
 const event=await create(a,'Avaliação F05 privada '+randomUUID()),other=await create(a,'Outro evento independente');
 const success=await buy(p,event,'0001'),declined=await buy(p,event,'0002'),foreign=await buy(p,other,'0001'),pending=await buy(p,event,'0003');
 const management=await a.send(event.path);
 assert.equal(management.status,200);assert.ok(management.html.includes('action="'+event.path+'/check-in"'));assert.match(management.html,/<label for="code">Código do ingresso<\/label>/);assert.match(management.html,/id="code" name="code"/);assert.match(management.html,/<button type="submit">Fazer check-in<\/button>/);
 log('Gestão HTML',{status:200,formAction:event.path+'/check-in',codeLabel:'Código do ingresso',csrfPresent:!!a.token});
 await check(a,event,pending.code,'Pending real','Ingresso não confirmado');
 await settled(success,'confirmed');await settled(declined,'declined');
 const before=await invariant(event);
 for(const [who,client,status] of [['organizador B',b,404],['participante',p,403],['visitante',visitor,401]]){
   for(const code of [success.code,randomUUID()]){const r=await check(client,event,code,'Bloqueio '+who,null,{status});for(const privateValue of [event.name,success.code,'Entrada liberada','Ingresso inválido para este evento'])assert.ok(!r.html.includes(privateValue));}
 }
 await check(a,event,success.code,'CSRF ausente',null,{status:403,body:{_csrf:''}});
 await check(a,event,success.code,'CSRF de outra sessão',null,{status:403,body:{_csrf:b.token}});
 await check(a,event,success.code,'Origin externo',null,{status:403,headers:{origin:'https://attacker.invalid'}});
 await check(a,{path:'/organizer/events/'+randomUUID()},success.code,'Evento inexistente',null,{status:404});
 await check(a,{path:'/organizer/events/invalid'},success.code,'Evento malformado',null,{status:404});
 for(const [label,code] of [['Vazio',''],['Inexistente',randomUUID()],['Outro evento',foreign.code],['SQL injection',"' OR 1=1 --"],['XSS','<script>alert(1)</script>']]){const r=await check(a,event,code,label,'Ingresso inválido para este evento');assert.ok(!r.html.includes('<script>alert(1)</script>'));}
 await check(a,event,{code:success.code},'Objeto JSON','Ingresso inválido para este evento',{json:true});
 await check(a,event,[success.code,foreign.code],'Array JSON','Ingresso inválido para este evento',{json:true});
 await check(a,event,declined.code,'Declined real','Ingresso não confirmado');
 assert.deepEqual(await invariant(event),before);log('SQL antes da concorrência',{...before,noMutationAfterDenied:true});
 const original=await readTicket(success.id),raceStart=Date.now();
 const results=await Promise.all(Array.from({length:30},()=>a.send(event.path+'/check-in',{_csrf:a.token,code:success.code})));
 assert.ok(results.every(r=>r.status===200));const released=results.filter(r=>r.message==='Entrada liberada').length,used=results.filter(r=>r.message==='Ingresso já utilizado').length;
 assert.equal(released,1);assert.equal(used,29);log('30 POST concorrentes',{http200:30,released,alreadyUsed:used,durationMs:Date.now()-raceStart});
 const checked=await readTicket(success.id);assert.ok(checked.checked_in_at);assert.deepEqual({...checked,checked_in_at:null},original);
 await check(a,event,success.code,'Repetição','Ingresso já utilizado');assert.deepEqual(await readTicket(success.id),checked);
 const after=await invariant(event);assert.deepEqual(after,{...before,checked:1});log('SQL depois da concorrência',{...after,status:checked.status,checkedIn:!!checked.checked_in_at,timestampStable:true,priceCents:checked.price_cents});
 const own=await p.send('/my-tickets/'+success.id);assert.equal(own.status,200);assert.ok(own.html.includes('Status: <strong>Confirmado</strong>'));assert.ok(own.html.includes(success.code));log('Meus ingressos após entrada',{status:own.status,bodyExcerpt:'Status: <strong>Confirmado</strong>',codePreserved:true});
 // Fixtures de estados futuros: não alegam cancelamento integrado F06.
 await db.query("UPDATE tickets SET status='refunded' WHERE id=$1",[success.id]);
 await check(a,event,success.code,'Refuned usado: status precede uso','Ingresso não confirmado');
 await db.query("UPDATE events SET state='cancelled' WHERE id=$1",[event.id]);
 for(const [label,code,expected] of [['Cancelado + inexistente',randomUUID(),'Ingresso inválido para este evento'],['Cancelado + outro evento',foreign.code,'Ingresso inválido para este evento'],['Cancelado + refunded + usado',success.code,'Evento cancelado'],['Cancelado + pending',pending.code,'Evento cancelado'],['Cancelado + declined',declined.code,'Evento cancelado']])await check(a,event,code,label,expected);
 const cancelled=await a.send(event.path);assert.equal(cancelled.status,200);assert.ok(cancelled.html.includes('Evento cancelado'));assert.ok(!cancelled.html.includes('action="'+event.path+'/check-in"'));log('Gestão cancelada',{status:200,bodyExcerpt:'Evento cancelado',checkInFormAbsent:true});
 assert.deepEqual(await readTicket(success.id),{...checked,status:'refunded'});assert.equal((await readTicket(pending.id)).checked_in_at,null);assert.equal((await readTicket(declined.id)).checked_in_at,null);assert.equal((await readTicket(foreign.id)).checked_in_at,null);
 assert.equal((await a.send('/logout',{_csrf:a.token})).status,303);await check(a,other,foreign.code,'Sessão após logout',null,{status:401});assert.equal((await readTicket(foreign.id)).checked_in_at,null);
 log('VERDICT',{result:'PASS',durationMs:Date.now()-started});
} finally {await db.end();}
