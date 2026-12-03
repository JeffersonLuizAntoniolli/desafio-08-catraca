import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const start=Date.now();
const clean=s=>s.replace(/name="_csrf" value="[a-f0-9]+"/g,'name="_csrf" value="[REDACTED]"');
function emit(kind,data){console.log(JSON.stringify({kind,elapsedMs:Date.now()-start,...data}));}
class Browser {
 cookie=''; csrf='';
 async req(path,data){
  const r=await fetch('http://127.0.0.1:3000'+path,{method:data?'POST':'GET',redirect:'manual',headers:{cookie:this.cookie,...(data?{'Content-Type':'application/x-www-form-urlencoded'}:{})},body:data?new URLSearchParams({...data,_csrf:this.csrf}):undefined});
  for(const c of r.headers.getSetCookie())this.cookie=c.split(';')[0];
  const body=await r.text(); this.csrf=body.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1]||this.csrf;
  emit('http',{method:data?'POST':'GET',path,status:r.status,location:r.headers.get('location'),body:clean(body)});
  return {status:r.status,body,location:r.headers.get('location')};
 }
 async login(who){await this.req('/login');const email=who==='p'?'participante@example.test':`organizador.${who}@example.test`;assert.equal((await this.req('/login',{email,password:`Catraca-${who.toUpperCase()}-local-2026!`})).status,303);await this.req('/account');return this;}
}
async function api(path,body){const r=await fetch('http://127.0.0.1:3000/api/partner'+path,{method:body?'POST':'GET',headers:{'X-Api-Key':'catraca-partner-local-only','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const json=await r.json();emit('api',{path,status:r.status,body:json});return{status:r.status,body:json};}
const card=end=>'0'.repeat(12)+end;
async function buy(id,end='0001'){const r=await api(`/events/${id}/purchases`,{buyerEmail:'independent@example.test',cardNumber:card(end)});assert.equal(r.status,202);return r.body;}
async function wait(ticket,status,limit=5000){const at=Date.now();while(Date.now()-at<limit){const r=await api(`/tickets/${ticket.ticketId}`);if(r.body.status===status){emit('timing',{ticketId:ticket.ticketId,status,durationMs:Date.now()-at});return r.body;}await delay(150);}assert.fail(`Timeout ${status}`);}
function panel(r,expected){assert.equal(r.status,200);const values=Object.fromEntries([...r.body.matchAll(/data-metric="([^"]+)" data-value="(\d+)"/g)].map(m=>[m[1],Number(m[2])]));assert.deepEqual(values,expected);emit('panel',{values});}
const metrics=(c,p,i,a,r,f)=>({confirmed:c,pending:p,'check-ins':i,available:a,'revenue-cents':r,refunded:f});
const a=await new Browser().login('a'),b=await new Browser().login('b'),p=await new Browser().login('p'),visitor=new Browser();
const input={name:'Painel independente & <seguro>',startsAt:new Date(Date.now()+40*86400000).toISOString().slice(0,16),location:'Auditoria independente',capacity:'2',price:'100.00'};
const create=await a.req('/organizer/events',input);assert.equal(create.status,303);const path=create.location,id=path.split('/').at(-1);
assert.equal((await a.req(path+'/publish',{})).status,303);
const u=await p.req(`/events/${id}/purchases`,{cardNumber:card('0001')});assert.equal(u.status,303);const t1=(await api('/tickets/'+u.location.split('/').at(-1))).body,t2=await buy(id);panel(await a.req(path),metrics(0,2,0,0,0,0));await Promise.all([wait(t1,'confirmed'),wait(t2,'confirmed')]);
assert.equal((await a.req(path,{...input,capacity:'1'})).status,409);
assert.equal((await a.req(path,{...input,capacity:'3',price:'150.00'})).status,303);
const t3=await buy(id);await wait(t3,'confirmed');panel(await a.req(path),metrics(3,0,0,0,35000,0));
const checked=await a.req(path+'/check-in',{code:t1.code});assert.ok(checked.body.includes('Entrada liberada'));panel(checked,metrics(3,0,1,0,35000,0));
const repeated=await a.req(path+'/check-in',{code:t1.code});assert.ok(repeated.body.includes('Ingresso já utilizado'));panel(repeated,metrics(3,0,1,0,35000,0));
for(const [client,status]of [[b,404],[p,403],[visitor,401]]){const denied=await client.req(path);assert.equal(denied.status,status);assert.ok(!denied.body.includes('data-metric=')&&!denied.body.includes('Painel independente'));}
const i2={...input,name:'Cancelamento independente',capacity:'4',price:'70.25'},e2=await a.req('/organizer/events',i2);assert.equal(e2.status,303);const path2=e2.location,id2=path2.split('/').at(-1);await a.req(path2+'/publish',{});
const slowStart=Date.now(),slow=await buy(id2,'0003'),fast=await buy(id2),declined=await buy(id2,'0002');await Promise.all([wait(fast,'confirmed'),wait(declined,'declined')]);await a.req(path2+'/check-in',{code:fast.code});panel(await a.req(path2),metrics(1,1,1,2,7025,0));
const cancelAt=Date.now();assert.equal((await a.req(path2+'/cancel',{})).status,303);await wait(slow,'cancelled');await wait(fast,'refunded');const terminalMs=Date.now()-cancelAt;assert.ok(terminalMs<10000);assert.ok(Date.now()-slowStart<30000);panel(await a.req(path2),metrics(0,0,0,0,0,1));
assert.equal((await a.req(path2+'/publish',{})).status,409);assert.equal((await a.req(path2,i2)).status,409);
await delay(Math.max(0,slowStart+45500-Date.now()));assert.equal((await api('/tickets/'+slow.ticketId)).body.status,'cancelled');assert.equal((await api('/tickets/'+fast.ticketId)).body.status,'refunded');panel(await a.req(path2),metrics(0,0,0,0,0,1));
emit('result',{result:'PASS',criteria:['AC07-01','AC07-02','AC07-03','CF13','CF14','CF15','CF16','CF17'],terminalMs,lateObservationMs:Date.now()-slowStart,eventIds:[id,id2]});