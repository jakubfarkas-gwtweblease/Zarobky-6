// Peňažné hodnoty sú v centoch, časové údaje v milisekundách.
export const services = {bolt:'Bolt', wolt:'Wolt', bistro:'Bistro'}
export const keys = Object.keys(services)
export const mins = 60000, hour = 60 * mins
export const pad = x => String(x).padStart(2,'0')
export const money = n => (n/100).toFixed(2).replace('.',',') + ' €'
export const worth = o => o.amount + o.comp
export const sum = (list, fn=worth) => list.reduce((t,o)=>t+fn(o),0)
export const date = t => {
  const d=new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
}
export const hm = t => { const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes()) }
export const day = t => new Date(date(t)+'T00:00:00').getTime()
export function add(t,n) {const d=new Date(t);return d.setDate(d.getDate()+n)}
export const weekday=t=>(new Date(t).getDay()+6)%7
export const span=t=>{
  const n=Math.max(0,Math.round(t/mins))
  return n>=60?`${Math.floor(n/60)} h ${pad(n%60)} min`:n+' min'
}
export const watch=t=>{
  const s=Math.floor(Math.max(0,t)/1000)
  return (s>=3600?pad(Math.floor(s/3600))+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)
}
export const limits = {bolt:15*mins,bistro:7*mins}
export const estimate=t=>Math.max(0,Math.min(200,20*Math.floor((t-limits.bistro)/mins)))
export function period(kind,t) {
  let a=day(t), b=add(a,1), prev=add(a,-1)
  if(kind==='week'){a=add(a,-weekday(a)); b=add(a,7); prev=add(a,-7)}
  if(kind==='month'){
    const d=new Date(a)
    a=d.setDate(1);b=d.setMonth(d.getMonth()+1);prev=d.setMonth(d.getMonth()-2)
  }
  if(kind==='all')return {a:0,b:8640000000000000,prev:0}
  return {a,b,prev}
}
export const inRange=(t,a,b)=>t>=a&&t<b
export function merge(ranges){
  const merged=[]
  for(const [a,b] of ranges.filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0])){
    const last=merged.at(-1)
    if(last && a<=last[1]) last[1]=Math.max(last[1],b)
    else merged.push([a,b])
  }
  return merged
}
export const lengthOf=ranges=>sum(ranges,([a,b])=>b-a)
export const clip=(ranges,a,b)=>ranges.map(([s,e])=>[Math.max(a,s),Math.min(b,e)]).filter(([s,e])=>e>s)
export function intersection(xs,ys) {
  const spans=[]
  let i=0,j=0
  while(i<xs.length && j<ys.length){
    const [a,b]=xs[i], [c,d]=ys[j]
    if(d>a&&b>c)spans.push([Math.max(a,c),Math.min(b,d)])
    if(b<=d)i++
    else j++
  }
  return spans
}
export const intervals=(shifts,now)=>merge(shifts.flatMap(s=>s.parts.map(([a,b])=>[a,b??now])))
export const drops=list=>sum(list,o=>o.double?2:1)
export function work(data,a,b,now) {
  const shifts=clip(intervals(data.shifts,now),a,b)
  const busy=clip(merge(data.orders.map(o=>[o.start,o.end??now])),a,b)
  const waiting=clip(merge(data.orders.filter(o=>o.arrive).map(o=>[o.arrive,o.leave??now])),a,b)
  const total=lengthOf(shifts)
  const active=lengthOf(intersection(shifts,busy))
  const wait=lengthOf(intersection(shifts,waiting))
  const earned=sum(data.orders.filter(o=>o.end&&shifts.some(([s,e])=>o.end>=s&&o.end<=e&&o.end<b)))
  return {tracked:total,active,wait,ride:active-wait,idle:total-active,earned,
    allWait:lengthOf(waiting),rate:total?Math.round(earned*hour/total):null}
}
export function stats(data,a,b,now){
  const done=data.orders.filter(o=>o.end&&inRange(o.end,a,b))
  const total=sum(done)
  const byDay=new Map(), hours=Array(24).fill(0), grid=Array.from({length:7},()=>Array(24).fill(0))
  const byService=keys.map(k=>{
    const os=done.filter(o=>o.svc===k)
    const gross=sum(os), duration=lengthOf(merge(os.map(o=>[o.start,o.end])))
    return {k,gross,n:os.length,drops:drops(os),duration,avg:os.length?Math.round(gross/os.length):0,
      rate:duration?Math.round(gross*hour/duration):null,comp:sum(os,o=>o.comp)}
  })
  let best=null, bestHour=0
  for(const o of done){
    const d=day(o.end), h=new Date(o.end).getHours(), value=worth(o)
    byDay.set(d,(byDay.get(d)||0)+value)
    hours[h]+=value
    grid[weekday(d)][h]+=value
    if(hours[h]>hours[bestHour])bestHour=h
    if(!best||worth(o)>worth(best))best=o
  }
  const days=[...byDay.keys()].sort((x,y)=>x-y)
  const record=days.reduce((x,y)=>x==null||byDay.get(y)>byDay.get(x)?y:x,null)
  return {done,total,byDay,days,record,byService,hours,grid,best,bestHour,comp:sum(done,o=>o.comp),
    avg:done.length?Math.round(total/done.length):0,avgDay:days.length?Math.round(total/days.length):0,
    duration:done.length?sum(done,o=>o.end-o.start)/done.length:0,drops:drops(done),...work(data,a,b,now)}
}
export const newId=()=>crypto.randomUUID()
export function cents(value) {
  const s=String(value).trim().replace(',','.')
  return /^\d{1,6}(?:\.\d{0,2})?$/.test(s)?Math.round(Number(s)*100):NaN
}
const stamp=t=>Number.isSafeInteger(t)&&t>=946684800000&&t<=Date.now()+mins
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)
const optional=t=>t===null||stamp(t)
export function validOrder(o){
  return o&&validId(o.id)&&keys.includes(o.svc)&&Number.isSafeInteger(o.amount)&&o.amount>0&&o.amount<1e8&&
    Number.isSafeInteger(o.comp)&&o.comp>=0&&o.comp<1e8&&typeof o.double==='boolean'&&
    stamp(o.start)&&optional(o.end)&&(!o.end||o.end>=o.start)&&
    optional(o.arrive)&&optional(o.leave)&&(!o.arrive||o.arrive>=o.start)&&
    (!o.leave||(o.arrive&&o.leave>=o.arrive))&&(!o.end||!o.arrive||(o.leave&&o.leave<=o.end))&&
    [null,'skipped','accepted','custom'].includes(o.resolution)
}
export function validData(data){
  if(!data||data.schema!==6||!Array.isArray(data.orders)||!Array.isArray(data.shifts))return false
  if(!data.orders.every(validOrder)||new Set(data.orders.map(o=>o.id)).size!==data.orders.length)return false
  let last=0
  for(const s of data.shifts){
    if(!s||!validId(s.id)||!Array.isArray(s.parts)||!s.parts.length||!optional(s.end))return false
    for(const p of s.parts){
      if(!Array.isArray(p)||p.length!==2||!stamp(p[0])||p[0]<last||!optional(p[1])||p[1]&&p[1]<p[0])return false
      last=p[1]??Infinity
    }
    if(s.end&&s.end<last)return false
    last=s.end??Infinity
  }
  return true
}
export const empty=()=>({schema:6,orders:[],shifts:[],rev:0})
const cols=['Datum','Sluzba','Suma','Kompenzacia','Prijate','Dorucene','Trvanie_min','Cakanie_prichod','Cakanie_odchod','Cakanie_stav','Dvojita','ID']
export function exportCSV(orders){
  const iso=t=>t?new Date(t).toISOString():''
  const rows=orders.map(o=>[date(o.start),services[o.svc],(o.amount/100).toFixed(2),(o.comp/100).toFixed(2),
    iso(o.start),iso(o.end),o.end?Math.round((o.end-o.start)/mins):'',iso(o.arrive),iso(o.leave),o.resolution||'',o.double?1:0,o.id])
  return '\uFEFF'+[cols,...rows].map(row=>row.map(v=>'"'+v+'"').join(';')).join('\r\n')
}
function splitRow(s,separator) {
  let quoted=false,word='',row=[]
  for(let i=0;i<s.length;i++){
    if(s[i]==='"'){
      if(quoted && s[i+1]==='"'){word+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&s[i]===separator){row.push(word.trim());word=''}
    else word+=s[i]
  }
  if(quoted)throw Error('Chybné úvodzovky v súbore.')
  return [...row,word.trim()]
}
const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function prepareCSV(text,existing){
  const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).filter(l=>l.trim())
  if(!lines.length)throw Error('Prázdny súbor.')
  const sep=lines[0].includes(';')?';':','
  const header=splitRow(lines.shift(),sep).map(norm)
  if(!['sluzba','suma','prijate','dorucene'].every(h=>header.includes(h)))throw Error('Chýbajú stĺpce. Vyber export CSV zo Zárobkov.')
  const signature=o=>[o.svc,o.start,o.amount].join('|')
  const ids=new Set(existing.map(o=>o.id)), seen=new Set(existing.map(signature))
  const add=[],bad=[]
  let duplicate=0,ignored=0,excluded=0
  lines.forEach((line,i)=>{
    try{
      const row=splitRow(line,sep)
      const get=name=>row[header.indexOf(name)]||''
      const time=name=>get(name)?Date.parse(get(name)):null
      const svc=norm(get('sluzba')), amount=cents(get('suma'))
      if(['prepitne','sprepitne'].includes(svc)&&Number.isFinite(amount)){
        ignored++;excluded+=amount;return
      }
      const o={id:get('id')||newId(),svc,amount,comp:cents(get('kompenzacia')||0),
        start:time('prijate'),end:time('dorucene'),arrive:time('cakanie_prichod'),leave:time('cakanie_odchod'),
        resolution:get('cakanie_stav')||null,double:get('dvojita')==='1'}
      if(!validOrder(o)) {bad.push(i+2);return}
      if(ids.has(o.id)||seen.has(signature(o))){duplicate++;return}
      ids.add(o.id);seen.add(signature(o));add.push(o)
    }catch{bad.push(i+2)}
  })
  return {add,duplicate,bad,ignored,excluded}
}
