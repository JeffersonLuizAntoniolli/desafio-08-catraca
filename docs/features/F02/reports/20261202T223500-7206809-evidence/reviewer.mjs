import assert from 'node:assert/strict';
import pg from 'pg';
const db = new pg.Pool();
assert.equal(process.env.PGDATABASE, 'catraca_test');
const log = (kind,data) => console.log(JSON.stringify({kind,...data}));
const sql = async (q,args=[]) => { const r=await db.query(q,args); log('SQL',{query:q,args,rows:r.rows}); return r.rows; };
class Client {
  cookie='';
  constructor(label){this.label=label;}
  async req(path,method='GET',data){
    const r=await fetch('http://127.0.0.1:3000'+path,{method,redirect:'manual',headers:{cookie:this.cookie,...(data?{'content-type':'application/x-www-form-urlencoded'}:{})},body:data?new URLSearchParams(data):undefined});
    for(const c of r.headers.getSetCookie())this.cookie=c.split(';')[0];
    const body=await r.text();
    const result={status:r.status,location:r.headers.get('location'),body,csrf:body.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1]};
    log('HTTP',{client:this.label,method,path,status:result.status,location:result.location,body:body.replace(/name="_csrf" value="[^"]+"/g,'name="_csrf" value="[REDACTED]"')});
    return result;
  }
  async login(who){const form=await this.req('/login');assert.equal((await this.req('/login','POST',{_csrf:form.csrf,email:who==='p'?'participante@example.test':`organizador.${who}@example.test`,password:`Catraca-${who.toUpperCase()}-local-2026!`})).status,303);return this;}
}
try{
 const a=await new Client('A').login('a'),b=await new Client('B').login('b'),p=await new Client('P').login('p'),v=new Client('visitor');
 const valid={name:'Evidência independente F02',startsAt:new Date(Date.now()+14*86400000).toISOString().slice(0,16),location:'Local exclusivo A',capacity:'7',price:'91.23'};
 const form=await a.req('/organizer/events');
 const created=await a.req('/organizer/events','POST',{_csrf:form.csrf,...valid,state:'published',owner_id:'forjado'});
 assert.equal(created.status,303);const path=created.location,id=path.split('/').at(-1);
 const query='SELECT e.*,u.email FROM events e JOIN users u ON u.id=e.owner_id WHERE e.id=$1';
 const [initial]=await sql(query,[id]);assert.equal(initial.state,'draft');assert.equal(initial.email,'organizador.a@example.test');assert.equal(initial.price_cents,9123);
 assert.ok(!(await v.req('/')).body.includes(valid.name));
 const management=await a.req(path);assert.equal(management.status,200);
 const updated={...valid,name:'Evento editado independente F02',price:'112,34',capacity:'9'};
 const edited=await a.req(path,'POST',{_csrf:management.csrf,...updated});assert.equal(edited.status,303);assert.equal(edited.location,path);
 const [snapshot]=await sql(query,[id]);assert.equal(snapshot.price_cents,11234);assert.equal(snapshot.capacity,9);
 for(const input of [{name:''},{location:' '},{startsAt:'2000-01-01T12:00'},{capacity:'0'},{capacity:'1.5'},{price:'0'},{price:'-2'}]){
  const before=(await sql('SELECT count(*) FROM events'))[0].count;
  for(const target of ['/organizer/events',path])assert.equal((await a.req(target,'POST',{_csrf:management.csrf,...updated,...input})).status,422);
  assert.equal((await sql('SELECT count(*) FROM events'))[0].count,before);
  assert.deepEqual((await sql(query,[id]))[0],snapshot);
 }
 const blist=await b.req('/organizer/events');assert.equal(blist.status,200);assert.ok(!blist.body.includes(updated.name));
 const pform=await p.req('/account');
 for(const [client,expected,csrf] of [[b,404,blist.csrf],[p,403,pform.csrf],[v,401,'invalid']]){
  if(client!==b)assert.equal((await client.req('/organizer/events')).status,expected);
  for(const [url,method] of [[path,'GET'],[path,'POST'],[path+'/publish','POST']]){
   const r=await client.req(url,method,method==='POST'?{_csrf:csrf,...valid}:undefined);assert.equal(r.status,expected);assert.ok(!r.body.includes(updated.name));assert.ok(!r.body.includes(updated.location));assert.ok(!r.body.includes(id));
  }
 }
 assert.deepEqual((await sql(query,[id]))[0],snapshot);
 assert.equal((await a.req(path+'/publish','POST',{_csrf:management.csrf})).status,303);
 assert.equal((await a.req(path)).status,200);
 const published=await v.req('/');assert.equal(published.status,200);assert.ok(published.body.includes(updated.name));assert.ok(published.body.includes('112,34'));
 assert.equal((await sql(query,[id]))[0].state,'published');
 await sql("UPDATE events SET state='cancelled' WHERE id=$1 RETURNING id,state",[id]);
 assert.ok(!(await v.req('/')).body.includes(updated.name));
 assert.equal((await a.req(path,'POST',{_csrf:management.csrf,...valid})).status,409);
 assert.equal((await a.req(path+'/publish','POST',{_csrf:management.csrf})).status,409);
 log('RESULT',{verdict:'PASS',criteria:['AC02-01','AC02-02','AC02-03','AC02-04','CF01'],fixture:'cancelled via SQL; no F06 implementation'});
} finally {await db.end();}
