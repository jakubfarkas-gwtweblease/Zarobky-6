import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import vm from 'node:vm'
import {mins,day,add,date,period,estimate,prepareCSV,exportCSV,work,stats,empty,validData} from './core.js'
const t=new Date('2026-10-10T12:00:00').getTime()
const at=n=>t+n*mins
const make=(id,start,end,amount=600)=>({id,svc:'bolt',start:at(start),end:end==null?null:at(end),amount,comp:0,double:false,arrive:null,leave:null,resolution:null})
const base={...empty(),orders:[make('a',0,45),make('b',5,15,400),make('c',20,30,500),make('d',50,null,800)],
  shifts:[{id:'one',parts:[[t,at(45)],[at(50),null]],end:null}]}
test('Rozpracované objednávky neovplyvnia zárobok',()=>{
  const s=stats(base,day(t),add(day(t),1),at(65))
  assert.equal(s.total,1500);assert.equal(s.avg,500);assert.equal(s.rate,1500)
  assert.equal(s.byService[0].duration,45*mins)
})
test('Pauza ani súbeh sa nepočítajú dvakrát',()=>{
  assert.equal(work(base,t,at(45),at(45)).idle,0)
  const d=structuredClone(base)
  d.orders[0].arrive=at(2);d.orders[0].leave=at(15)
  d.orders[1].arrive=at(8);d.orders[1].leave=at(14)
  const w=work(d,t,at(66),at(65))
  assert.equal(w.tracked,60*mins);assert.equal(w.wait,13*mins);assert.equal(w.ride,47*mins)
  assert.equal(w.idle,0)
})
test('Starý export 5.0, BOM, desatinná čiarka, vynechané riadky a opakovaný import',()=>{
  const header='"Datum";"Sluzba";"Suma";"Kompenzacia";"Prijate";"Dorucene";"Trvanie_min";"Cakanie_prichod";"Cakanie_odchod";"Cakanie_stav";"Dvojita"'
  const r='"2026-10-10";"Bistro";"7,25";"1.50";"2026-10-10T10:00:00.000Z";"2026-10-10T10:30:00.000Z";"30";"2026-10-10T10:03:00.000Z";"2026-10-10T10:20:00.000Z";"custom";"1"'
  const p=prepareCSV(['\ufeff'+header,r,r,'2026-10-10;Prepitne;1.50;0.00;;;;;;;',';Bolt;6;0;chyba;'].join('\r\n'),[])
  assert.equal(p.add.length,1);assert.equal(p.duplicate,1);assert.equal(p.ignored,1);assert.equal(p.excluded,150)
  assert.equal(p.bad.length,1)
  const data={...empty(),orders:p.add}
  const s=stats(data,day(t),add(day(t),1),t)
  assert.equal(s.total,875);assert.equal(s.drops,2);assert.equal(s.comp,150)
  assert.equal(s.rate,null);assert.equal(s.allWait,17*mins)
  assert.equal(prepareCSV(header+'\n'+r,p.add).add.length,0)
  assert.deepEqual(prepareCSV(exportCSV(p.add),[]).add,p.add)
})
test('Prechod cez polnoc a hranice mesiaca',()=>{
  const mid=day(t)
  const d={...empty(),orders:[{...make('x',1,2),start:mid-mins,end:mid+mins}]}
  assert.equal(stats(d,add(mid,-1),mid,t).total,0)
  assert.equal(stats(d,mid,add(mid,1),t).total,600)
  const month=period('month',new Date('2026-01-31T12:00:00').getTime())
  assert.equal(date(month.prev),'2025-12-01')
  assert.equal(date(month.b),'2026-02-01')
})
test('Kontrola zálohy, časov, súm a identifikátorov',()=>{
  assert.ok(validData(base))
  assert.ok(!validData({...base,orders:[make('a',4,3)]}))
  assert.ok(!validData({...base,orders:[make('a',1,2,-5)]}))
  assert.ok(!validData({...base,orders:[make('<script>',1,2)]}))
  assert.ok(!validData({...base,orders:[make('x',1,2),make('x',2,3)]}))
  assert.ok(!validData({...base,shifts:[...base.shifts,...base.shifts]}))
  assert.equal(estimate(8*mins-1),0);assert.equal(estimate(8*mins),20);assert.equal(estimate(40*mins),200)
})
test('Nové spustenie bez prístupu na sieť po inštalácii',async()=>{
  const scope='https://example.test/Zarobky-6/',events={},cache=new Map()
  const env={URL,Request,self:{registration:{scope},clients:{claim(){}},addEventListener:(k,fn)=>events[k]=fn},
    caches:{keys:()=>[],open:async()=>({addAll:async requests=>requests.forEach(r=>cache.set(r.url,file(new URL(r.url).pathname.split('/').pop()||'index.html'))),match:url=>cache.get(url)})},
    fetch:()=>{throw Error('Bez siete')}}
  const code=file('sw.js','utf8')
  vm.runInNewContext(code,env)
  await events.install({waitUntil:p=>p})
  await events.activate({waitUntil:p=>p})
  vm.runInNewContext(code,{...env})
  for(const path of ['','?skuska','index.html','app.js','style.css','storage.js','core.js','jazda.svg','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']){
    let result
    events.fetch({request:new Request(scope+path),respondWith:p=>result=p})
    assert.deepEqual(await result,file(path.split('?')[0]||'index.html'))
  }
})
test('Kontrola spustiteľnosti všetkých modulov',async()=>{
  const {execFileSync}=await import('node:child_process')
  for(const path of ['app.js','core.js','storage.js','sw.js']){
    execFileSync(process.execPath,['--input-type=module','--check'],{input:file(path)})
  }
})
