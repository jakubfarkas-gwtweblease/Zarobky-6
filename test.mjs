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
  for(const path of ['','?skuska','index.html','app.js','style.css','storage.js','core.js','mesto.jpg','hory.jpg','more.jpg','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']){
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

test('Rýchle zdieľanie, výber obrázka a nezávislé päťsekundové vrátenie',async()=>{
  let now=at(75)
  const nodes=new Map(),storage=new Map(),shares=[],timers=new Map()
  const node=()=>({isConnected:true,open:false,classList:{toggle(){},contains(){return false}},children:[],
    close(){this.open=false},showModal(){this.open=true},append(el){
      this.children.push(el)
      el.remove=()=>this.children.splice(this.children.indexOf(el),1)
    }})
  const get=sel=>{if(!nodes.has(sel))nodes.set(sel,node());return nodes.get(sel)}
  const jpg='data:image/jpeg;base64,SGVsbG8='
  const env={document:{querySelector:get,createElement:name=>name==='canvas'?{
    getContext:()=>({drawImage(){}}),toDataURL:()=>jpg}:node(),body:node(),addEventListener(){}},
    URL:{createObjectURL:()=>'blob:sample',revokeObjectURL(){}},
    Image:class{naturalWidth=1920;naturalHeight=1280;async decode(){}},
    window:{scrollTo(){}},location:{search:'?skuska'},navigator:{share:async v=>shares.push(v.text)},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    setTimeout:(f,n)=>{timers.set(f,now+n);return f},clearTimeout:f=>timers.delete(f),
    Date:class extends Date{static now(){return now}},structuredClone,save:async d=>{
      assert.ok(validData(d))
      return d
    }}
  const core=file('core.js','utf8').replace(/^export /gm,'')
  const app=file('app.js','utf8').split('\n\nconst $=sel=>').at(-1).split('\nboot()\n')[0]
  const ui=vm.runInNewContext(core+'\nconst $=sel=>'+app+'\n;({act,order,init(d){data=d;render()}})',env)
  const w={...make('wait',10,null),svc:'bistro',arrive:at(15),comp:50}
  ui.init({...empty(),orders:[w,make('second',20,null),make('done',0,5)]})
  const main=()=>get('#main').innerHTML
  const quick=()=>get('.quick').innerHTML
  const bars=get('#undos').children
  assert.equal((quick().match(/<button/g)||[]).length,2)
  assert.ok(quick().includes('>Nič</button>')&&quick().includes('>Double</button>'))
  assert.equal((main().match(/data-act="orderShare"/g)||[]).length,3)
  assert.equal((main().match(/data-act="delete"/g)||[]).length,3)
  await ui.act('nothing','')
  await ui.act('activeShare','')
  await ui.act('orderShare','wait')
  assert.equal(shares[0],'Zatiaľ nič')
  assert.ok(shares[1].includes('Bistro')&&shares[1].includes('Bolt'))
  assert.ok(shares[2].includes('Bistro')&&!shares[2].includes('Bolt'))
  await ui.act('pictures','')
  assert.equal((get('#dialog').innerHTML.match(/data-act="picture"/g)||[]).length,4)
  for(const key of ['mesto','hory','more','none']){
    await ui.act('picture',key)
    assert.equal(storage.get('zarobky6-obrazok-test'),key)
    assert.ok(main().includes(key==='none'?'Vybrať obrázok':key+'.jpg'))
  }
  await ui.act('pictures','')
  const input=get('#ownPhoto')
  input.files=[{}]
  await input.onchange({target:input})
  assert.equal(storage.get('zarobky6-obrazok-test'),jpg)
  assert.ok(main().includes(jpg))
  await ui.act('picture','none')
  assert.ok(!main().includes(jpg))
  await ui.act('deliver','wait')
  assert.equal(ui.order('wait').end,now)
  assert.equal(ui.order('wait').leave,now)
  assert.ok(!get('#dialog').open)
  assert.equal(bars.length,1)
  assert.equal([...timers.values()][0],now+5000)
  now+=200
  await ui.act('deliver','second')
  assert.equal(bars.length,2)
  now+=4799
  await ui.act('undo','wait')
  assert.deepEqual(ui.order('wait'),w)
  assert.equal(bars.length,1)
  now+=201
  await ui.act('undo','second')
  assert.ok(ui.order('second').end)
  assert.equal(bars.length,0)
  await ui.act('delete','wait')
  assert.equal(ui.order('wait'),undefined)
  await ui.act('undo','wait')
  assert.deepEqual(ui.order('wait'),w)
  await ui.act('tab','hist')
  assert.ok(main().includes('data-act="orderShare"')&&main().includes('data-act="delete"'))
  await ui.act('delete','done')
  assert.ok(!ui.order('done'))
  await ui.act('undo','done')
  assert.equal(ui.order('done').end,at(5))
  await ui.act('tab','stats')
  assert.equal((quick().match(/<button/g)||[]).length,2)
  await ui.act('delete','wait')
  now+=5000
  for(const [fn,at] of timers)if(at<=now)fn()
  assert.equal(bars.length,0)
  assert.ok(!ui.order('wait'))
})
