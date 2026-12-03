import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pool} from './src/db/pool.mjs';
import {initializeDatabase, seedAccounts} from './src/db/setup.mjs';
assert.equal(process.env.PGDATABASE,'catraca_test');
const started=Date.now();
const log = x => console.log(JSON.stringify(x));
const count=async()=>Number((await pool.query('SELECT count(*) FROM users')).rows[0].count);
class Client {
 cookie='';
 async req(path,method='GET',data) {
  const r=await fetch('http://127.0.0.1:3000'+path,{method,redirect:'manual',headers:{cookie:this.cookie,...(data?{'content-type':'application/x-www-form-urlencoded'}:{})},body:data?new URLSearchParams(data):undefined});
  const b=await r.text();
  for(const c of r.headers.getSetCookie())this.cookie=c.split(';')[0];
  log({kind:'HTTP',method,path,status:r.status,location:r.headers.get('location'),body:b.replace(/name="_csrf" value="[a-f0-9]+"/g,'name="_csrf" value="[REDACTED]"')});
  return {status:r.status,body:b,csrf:b.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1]};
 }
 async login(email,password){const f=await this.req('/login');assert.equal((await this.req('/login','POST',{_csrf:f.csrf,email,password})).status,303);}
}
try {
 log({kind:'context',date:new Date().toISOString(),database:process.env.PGDATABASE,scope:'independent evaluator; disposable database',node:process.version});
 const seedRows=async()=>(await pool.query('SELECT id,email,role,password_hash FROM users WHERE email=ANY($1) ORDER BY email',[seedAccounts.map(a=>a.email)])).rows;
 const before=await seedRows(), n=await count();
 const fingerprint=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 await initializeDatabase(pool); await initializeDatabase(pool);
 const after=await seedRows(); assert.deepEqual(after,before); assert.equal(after.length,3);assert.equal(await count(),n);
 log({kind:'seed',runs:2,seedCount:after.length,totalBefore:n,totalAfter:await count(),stable: true,fingerprint:fingerprint(after),rows:after.map(({password_hash,...x})=>x)});
 const ui=(await pool.query('SELECT name,email,role FROM users WHERE email=$1',['independent-ui-f01@example.test'])).rows;
 assert.equal(ui.length,1);assert.equal(ui[0].role,'participant');log({kind:'ui-account-db',rows:ui});
 for(const a of seedAccounts){const c=new Client();await c.login(a.email,a.password); const r=await c.req('/account');assert.equal(r.status,200);assert.match(r.body,new RegExp(a.role==='organizer'?'Organizador':'Participante'));assert.equal((await c.req('/organizer')).status,a.role==='organizer'?200:403);}
 const c=new Client(), f=await c.req('/register');
 const valid={_csrf:f.csrf,name:'Independent HTTP',email:'independent-http-f01@example.test',password:'Discardable-F01-2026!'};
 for(const input of [{name:''},{email:'invalido'},{password:'1234567'},{password:'x'.repeat(129)},{role:'organizer'}]){const beforeCount=await count();assert.equal((await c.req('/register','POST',{...valid,...input})).status,422);assert.equal(await count(),beforeCount);log({kind:'invalid-no-write',field:Object.keys(input)[0],users:beforeCount});}
 assert.equal((await c.req('/register','POST',valid)).status,303);const createdCount=await count();
 assert.equal((await c.req('/register','POST',{...valid,email:valid.email.toUpperCase()})).status,409);assert.equal(await count(),createdCount);
 const row=(await pool.query('SELECT email,role FROM users WHERE email=$1',[valid.email])).rows;assert.deepEqual(row,[{email:valid.email,role:'participant'}]);log({kind:'registration-db',rows:row,duplicateNoWrite:true});
 await c.login(valid.email,valid.password);const a=await c.req('/account');assert.equal(a.status,200);const oldCookie=c.cookie;
 assert.equal((await c.req('/logout','POST',{_csrf:a.csrf})).status,303);c.cookie=oldCookie;assert.equal((await c.req('/account')).status,401);log({kind:'logout-old-cookie',revoked:true});
 const visitor=new Client(), participant=new Client();await participant.login('participante@example.test','Catraca-P-local-2026!');
 for(const path of ['/organizer','/organizer/events','/organizer/events/qualquer-id','/organizer/events/qualquer-id/publish'])for(const method of ['GET','POST','PATCH','DELETE'])for(const [client,status] of [[visitor,401],[participant,403]]){const r=await client.req(path,method);assert.equal(r.status,status);assert.doesNotMatch(r.body,/organizador\.[ab]@example\.test/);}
 log({kind:'summary',status:'PASS',items:['AC01-01','AC01-02','AC01-03'],durationMs:Date.now()-started});
}finally{await pool.end();}
