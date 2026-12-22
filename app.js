import {services,keys,mins,hour,money,worth,sum,hm,date,day,add,weekday,span,watch,limits,estimate,period,
  inRange,lengthOf,intervals,drops,work,stats,newId,cents,validOrder,validData,exportCSV,prepareCSV,pad} from './core.js'
import {connect,save,fetchState} from './storage.js'

const $=sel=>document.querySelector(sel)
const el=$('#main'), dlg=$('#dialog'), toast=$('#toast')
const paths={
  bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
  wolt:'M4 8h16l1 13H3z M9 10V6a3 3 0 0 1 6 0v4',
  bistro:'M4 3v6q0 3 3 3t3-3V3M7 3v18 M19 21V3c-3 1-5 5-5 11h5',
  play:'M6 4v16l14-8z',pause:'M8 5v14m8-14v14',stop:'M5 5h14v14H5z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
  gear:'M10 3V2h4l.6 2.5 2 .9L19 4l2 3-1.5 2.3.6 1.7L22 12v3l-2.6.7-1.1 1.6.6 2.4-3 1.6-2-1.7h-3l-2 1.7-3-1.6.6-2.4-1.1-1.6L2 15v-3l2.5-1 .6-1.7L3.5 7l2-3L8 5.4l2-.9zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
  photo:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  share:'M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2',
  clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l3 2',
  check:'M4 12l5 5L20 6', close:'M6 6l12 12M6 18 18 6',back:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
  chart:'M4 20v-6m8 6V9m8 11V4',cal:'M3 5h18v16H3zM8 3v5m8-5v5M3 11h18',
  file:'M12 15V3m-5 7 5 5 5-5M4 15v5h16v-5',plus:'M5 12h14M12 5v14',
  route:'M7 18h10a3 3 0 1 0 0-6H7a3 3 0 1 1 0-6h10M7 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',more:'M5 12h.2M12 12h.2M19 12h.2',
  bag:'M3 7l9-4 9 4-9 4zM3 7v10l9 5 9-5V7m-9 4v11M8 5l9 4v4',
  arrow:'M4 12h16m-6-6 6 6-6 6',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
  del:'M2 12l6-8h14v16H8zM11 9l6 6m0-6-6 6',pulse:'M2 12h5l3-8 4 16 3-8h5'
}
const icon=(k,n=21)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="${['play','stop'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='more'?4:2.1}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const btn=(a,t,c='',id='',aria='')=>`<button type="button" class="${c}" data-act="${a}" data-id="${id}" ${aria?'aria-label="'+aria+'"':''}>${t}</button>`
const ib=(a,k,title,id='',c='')=>btn(a,icon(k),'round '+c,id,title)
const line=(label,v)=>`<div class="line"><span>${label}</span><b>${v}</b></div>`
const stat=(l,v)=>`<div class="metric"><span>${l}</span><strong>${v}</strong></div>`
const title=(t,r='')=>`<div class="heading"><h2>${t}</h2>${r}</div>`
const badge=k=>`<span class="badge ${k}">${icon(k,19)}</span>`
const cap=s=>s[0].toUpperCase()+s.slice(1)
const fmt=(t,opt={day:'numeric',month:'short'})=>new Date(t).toLocaleDateString('sk-SK',opt)
const long=t=>cap(fmt(t,{weekday:'long',day:'numeric',month:'long'}))
const local=t=>date(t)+'T'+hm(t)+':'+pad(new Date(t).getSeconds())
const human=t=>date(t)===date(Date.now())?'Dnes':date(t)===date(add(Date.now(),-1))?'Včera':fmt(t,{day:'numeric',month:'numeric',year:'numeric'})
const byNewest=(a,b)=>(b.end||b.start)-(a.end||a.start)
const rate=n=>n===null?'—':money(n)
let data,tab='home',kind='week',cursor=day(Date.now()),historyDay=cursor,monthCursor=cursor
let pending=false,offline=false,registration,refreshing=false,sunny=false,review,editId,inputs,toastTimer
let drawnAt=0
const pictures=new Map([['mesto','Bratislava'],['hory','Tatry'],['more','More'],['none','Bez obrázka']])
const pictureKey='zarobky6-obrazok'+(location.search==='?skuska'?'-test':'')
const ownPicture=value=>typeof value==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)
let picture='none',pictureSrc=''
try{
  const saved=localStorage.getItem(pictureKey)
  if(pictures.has(saved))picture=saved
  else if(ownPicture(saved)){picture='own';pictureSrc=saved}
}catch{}
try{sunny=localStorage.getItem('zarobky6-sun')==='1'}catch{}
const shift=()=>data.shifts.at(-1)?.end===null?data.shifts.at(-1):null
const running=s=>s?.parts.at(-1)[1]===null
const openOrders=()=>data.orders.filter(o=>!o.end).sort((a,b)=>a.start-b.start)
const completed=t=>data.orders.filter(o=>o.end&&date(o.end)===date(t)).sort(byNewest)
const order=id=>data.orders.find(o=>o.id===id)
const elapsed=(s,now)=>lengthOf(intervals([s],now))
const findOverlap=o=>data.orders.some(x=>x.id!==o.id&&x.start<(o.end||Infinity)&&(x.end||Infinity)>o.start)
const undos=new Map()
function dismissUndo(id){
  const u=undos.get(id)
  if(!u)return
  clearTimeout(u.timer)
  u.bar.remove()
  undos.delete(id)
}
function offerUndo(before,removed){
  const id=before.id
  dismissUndo(id)
  if(!toast.classList.contains('error'))toast.hidden=true
  const bar=document.createElement('div')
  bar.className='undoBar'
  const message=(removed?'Vymazané':'Doručené')+' · '+services[before.svc]+' '+money(worth(before))
  bar.innerHTML=`<span>${message}</span>`+btn('undo','Vrátiť','',id)
  const list=$('#undos')
  list.append(bar)
  list.scrollTop=list.scrollHeight
  const timer=setTimeout(()=>dismissUndo(id),5000)
  undos.set(id,{before,removed,until:Date.now()+5000,timer,bar})
}
async function undoOrder(id){
  const u=undos.get(id)
  if(!u||Date.now()>=u.until)return dismissUndo(id)
  if(u.removed?order(id):!order(id)?.end)return dismissUndo(id)
  if(await change(d=>{
    if(u.removed)d.orders.push(u.before)
    else Object.assign(d.orders.find(x=>x.id===id),u.before)
  }))dismissUndo(id)
}
function notify(msg,error=false){
  clearTimeout(toastTimer)
  toast.hidden=false
  toast.className=error?'error':''
  toast.textContent=msg
  if(error)toast.insertAdjacentHTML('beforeend',ib('hide','close','Zavrieť'))
  else toastTimer=setTimeout(()=>toast.hidden=true,2300)
}
function warn(msg){
  if(dlg.open){const node=$('#err');node.textContent=msg;node.hidden=false;node.scrollIntoView({block:'nearest'})}
  else notify(msg,true)
}
function sheet(heading,body,cls=''){
  dlg.className=cls
  dlg.innerHTML=`<div class="modalTitle"><h2 id="modalHeading">${heading}</h2>${ib('close','close','Zavrieť')}</div><div class="modalBody"><div id="err" role="alert" hidden></div>${body}</div>`
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
}
function close(){dlg.close();dlg.innerHTML=''}
async function change(mutator,msg='',backup=false){
  if(pending)return false
  pending=true
  try{
    const next=structuredClone(data)
    mutator(next)
    data=await save(next,backup)
    if(backup)for(const id of undos.keys())dismissUndo(id)
    close()
    render()
    if(msg)notify(msg)
    return true
  }catch(e){warn(e.message||'Zmenu sa nepodarilo uložiť.');return false}
  finally{pending=false}
}
async function patch(id,changes,msg){
  const ok=await change(d=>Object.assign(d.orders.find(o=>o.id===id),changes),msg)
  if(ok)dismissUndo(id)
  return ok
}
function render(){
  document.body.classList.toggle('sunny',sunny)
  $('#tools').innerHTML=ib('sun','sun',sunny?'Vypnúť slnečný režim':'Zapnúť slnečný režim','',sunny?'on':'')+
    ib('settings','gear','Nastavenia')
  $('#tabs').innerHTML=[['home','Dnes','pulse'],['hist','História','cal'],['stats','Štatistiky','chart']].map(([k,t,i])=>
    btn('tab',icon(i,17)+t,tab===k?'selected':'',k)).join('')
  $('.quick').innerHTML=btn('nothing',icon('share',18)+'Nič','soft')+btn('activeShare',icon('share',18)+'Double','soft')
  $('#dock').innerHTML=keys.map(k=>btn('add',icon(k,25)+services[k],k,k,'Pridať '+services[k])).join('')
  drawnAt=Date.now()
  el.innerHTML=tab==='home'?home(drawnAt):tab==='stats'?analytics(drawnAt):historyView()
}
function live(now){
  const done=completed(now), active=openOrders(),s=shift()
  const today=sum(done)
  const w=work(data,day(now),add(day(now),1),now)
  const recent=sum(data.orders.filter(o=>o.end&&o.end>now-hour&&o.end<=now))
  return `<section class="hero">
    ${picture==='none'?btn('pictures',icon('photo',23)+'Vybrať obrázok','choosePicture'):
      `<div class="sky" style="background-image:url(${picture==='own'?pictureSrc:picture+'.jpg'})"></div>`+btn('pictures','','choosePicture filled','','Zmeniť obrázok')}
    <div class="topline">${long(now)}</div>
    <div class="total" style="--digits:${money(today).length}">${money(today)}</div>
    <div class="sub">${active.length?'Po doručení <b>'+money(today+sum(active))+'</b>':done.length?icon('check',16)+' Všetko doručené':'Dnešný zárobok'}</div>
    <div class="metrics">${stat('Za hodinu',rate(w.rate))}${stat('Posledných 60 min',money(recent))}${stat('Doručenia',drops(done))}</div>
  </section>
  <section class="shift card">
    <span class="timerIcon ${s?(running(s)?'go':'rest'):''}">${icon('clock',24)}</span>
    <div class="grow"><small>${s?(running(s)?'Na smene':'Pauza'):w.tracked?'Dnes odpracované':'Smena'}</small>
    <b id="shiftTime">${s?watch(elapsed(s,now)):w.tracked?span(w.tracked):'00:00'}</b></div>
    ${s?btn('pause',icon(running(s)?'pause':'play',16)+(running(s)?'Pauza':'Pokračovať'),'soft')+ib('finish','stop','Ukončiť smenu','','end'):btn('start',icon('play',17)+'Začať smenu','primary')}
  </section>`
}
function home(now){
  const active=openOrders(),done=completed(now)
  const unresolved=data.orders.filter(o=>o.end&&o.leave&&!o.resolution&&qualifies(o))
  return `<div id="live">${live(now)}</div>`+
    (active.length?title('Na doručenie',`<b>${active.length} · ${money(sum(active))}</b>`)+active.map(o=>activeCard(o,now)).join(''):'')+
    (unresolved.length?btn('unresolved',icon('clock')+'Čakajúce kompenzácie · '+unresolved.length+icon('next'),'attention full'):'')+
    (done.length?title('Doručené',btn('report','Denný súhrn '+icon('next',16),'link',date(now)))+
      `<section class="card list">${done.slice(0,12).map(row).join('')}</section>`+
      (done.length>12?btn('tab','Všetky doručenia','link full','hist'):''):'')+
    (!done.length&&!active.length?`<section class="startHint card">
       <div class="miniRoute">${icon('bag',27)}</div>
       <div><h2>${shift()?'Čakáš na objednávku':'Prvá objednávka'}</h2><p>Ťukni dole na Bolt, Wolt alebo Bistro a zadaj sumu.</p></div>
      </section>${!data.orders.length?btn('csvIn',icon('file',19)+'Importovať pôvodné CSV','link full import'):''}`:'')
}
const qualifies=o=>o.svc==='bistro'?estimate(o.leave-o.arrive)>0:o.svc==='bolt'&&o.leave-o.arrive>=limits.bolt
function timerText(o,now){
  const n=now-o.arrive,more=n-limits[o.svc]
  return more<0?'Do limitu '+watch(-more):o.svc==='bistro'?'Odhad '+money(estimate(n)):'Limit uplynul'
}
function orderLine(o,now){
  const label=services[o.svc]+(o.double?' · 2×':'')
  const time=o.end?hm(o.start)+' – '+hm(o.end)+' · '+span(o.end-o.start):
    (date(o.start)!==date(now)?human(o.start)+' · ':'')+hm(o.start)+` · <span data-clock="${o.start}">${watch(now-o.start)}</span>`
  const info=`<span class="orderInfo"><span class="orderTitle"><b>${label}</b><b class="cash">${money(worth(o))}</b></span>
    <small>${time}</small>${o.end&&o.comp?'<small>z toho '+money(o.comp)+'</small>':''}</span>`
  return `<div class="orderLine">${btn('detail',badge(o.svc)+info+icon('next',15),'orderDetail',o.id)}
    ${ib('orderShare','share','Zdieľať objednávku '+label,o.id,'shareOrder')}
    ${ib('delete','trash','Vymazať objednávku '+label,o.id,'removeOrder')}</div>`
}
function activeCard(o,now){
  const wait=o.arrive&&!o.leave
  return `<article class="card order ${o.svc}">
    ${orderLine(o,now)}
    ${wait?`<div class="waiting"><strong data-clock="${o.arrive}">${watch(now-o.arrive)}</strong><b data-wait="${o.id}">${timerText(o,now)}</b></div>`:''}
    <div class="actions">
    ${!o.arrive&&limits[o.svc]?btn('arrive',icon('clock',18)+'Čakám','soft',o.id):wait?btn('leave','Odchod','soft',o.id):btn('comp','+ Komp.','soft',o.id)}
    ${btn('deliver',icon('check',19)+'Doručené','primary',o.id)}
    </div></article>`
}
function row(o){return orderLine(o,Date.now())}

const weekNames=['Po','Ut','St','Št','Pi','So','Ne']
const monthName=t=>cap(fmt(t,{month:'long',year:'numeric'}))
const selectPeriod=(value,next)=>`<div class="picker">${ib('prev','back','Predchádzajúce obdobie')}<b>${value}</b>${next?ib('next','next','Nasledujúce obdobie'):'<span></span>'}</div>`
function historyView(){
  const {a,b}=period('month',monthCursor)
  const {byDay,total}=stats(data,a,b,Date.now())
  const max=Math.max(1,...byDay.values())
  let boxes=weekNames.map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(weekday(a))
  for(let t=a;t<b;t=add(t,1)){
    const n=byDay.get(t)||0
    boxes+=`<button data-act="pickDay" data-id="${date(t)}" class="${t===historyDay?'picked':''} ${t===day(Date.now())?'now':''}" style="--level:${n?(.12+n/max*.46):0}" aria-label="${long(t)}, ${money(n)}">${new Date(t).getDate()}<small>${n?Math.round(n/100)+'€':''}</small></button>`
  }
  const done=completed(historyDay)
  const shifts=data.shifts.filter(s=>s.parts[0][0]<add(historyDay,1)&&(s.end||Date.now())>=historyDay)
  return selectPeriod(monthName(a),b<=Date.now())+`<section class="card calendar"><div class="days">${boxes}</div>
    ${line('Za mesiac',money(total))}</section>`+
    title(human(historyDay),btn('report',money(sum(done))+icon('next',16),'link',date(historyDay)))+
    (shifts.length?`<section class="card list">${shifts.map(s=>btn('shiftDetail',icon('clock')+`<b class="grow">Smena ${hm(s.parts[0][0])} – ${s.end?hm(s.end):'teraz'}</b>${span(elapsed(s,Date.now()))}`+icon('next',16),'entry',s.id)).join('')}</section>`:'')+
    (done.length?`<section class="card list">${done.map(row).join('')}</section>`:'<p>V tento deň nemáš dokončené objednávky.</p>')+
    btn('addPast',icon('plus',18)+'Doplniť objednávku','link full',date(historyDay))
}
function timeBreakdown(w){
  if(!w.tracked)return '<p>Po spustení smeny tu uvidíš čas jazdy, čakania a prestojov. Staré CSV neobsahuje odpracované hodiny.</p>'
  const parts=[['Na rozvoze',w.ride,'#0860cf'],['Pri reštaurácii',w.wait,'#ff912a'],['Bez objednávky',w.idle,'#9aa9bd']]
  return `<div class="bar">${parts.map(([,v,c])=>`<i style="width:${100*v/w.tracked}%;background:${c}"></i>`).join('')}</div>`+
    parts.map(([n,v,c])=>line(`<i class="dot" style="background:${c}"></i>${n}`,span(v))).join('')
}
function graph(s,a,b){
  let buckets=[],t=a
  if(kind==='all'){
    if(!s.days.length)return ''
    t=period('month',s.days[0]).a
    while(t<=s.days.at(-1)){
      const until=period('month',t).b
      buckets.push([t,fmt(t,{month:'short',year:'2-digit'}),sum(s.days.filter(d=>inRange(d,t,until)),d=>s.byDay.get(d))])
      t=until
    }
  }else{
    while(t<b){buckets.push([t,kind==='week'?weekNames[weekday(t)]:new Date(t).getDate(),s.byDay.get(t)||0]);t=add(t,1)}
  }
  const high=Math.max(1,...buckets.map(e=>e[2]))
  return `<div class="plot">${buckets.map(([t,label,n])=>btn(kind==='all'?'pickMonth':'goHistory',
    `<small>${n?Math.round(n/100):''}</small><i class="${n===high?'peak':''}" style="height:${n?Math.max(4,n/high*87):3}px"></i>${label}`,'column',date(t),fmt(t)+' '+money(n))).join('')}</div>`
}
function heat(s){
  const max=Math.max(...s.grid.flat(),1)
  const first=Math.min(9,Math.max(0,s.hours.findIndex(v=>v>0)-1))
  const last=Math.max(20,s.hours.findLastIndex(v=>v>0))
  const hrs=Array.from({length:last-first+1},(_,i)=>i+first)
  const head='<span></span>'+hrs.map(h=>'<small>'+(h%2===0?h:'')+'</small>').join('')
  return `<div class="heat" style="--n:${hrs.length}">${head}${s.grid.map((r,i)=>'<b>'+weekNames[i]+'</b>'+hrs.map(h=>
    `<button type="button" data-act="cell" data-id="${i}-${h}-${r[h]}" style="--level:${r[h]?.18+.82*r[h]/max:0}" aria-label="${weekNames[i]} ${h} h, ${money(r[h])}"></button>`).join('')).join('')}</div>
    <p id="cellText">Tmavšia modrá znamená vyšší zárobok. Ťukni na políčko pre presnú sumu.</p>`
}
function analytics(now){
  const {a,b,prev}=period(kind,cursor),s=stats(data,a,b,now)
  const past=sum(data.orders.filter(o=>o.end&&inRange(o.end,prev,a)))
  const compare=kind==='week'?'Predošlý týždeň':'Predošlý mesiac'
  const diff=s.total-past
  const label=kind==='week'?fmt(a)+' – '+fmt(add(b,-1),{day:'numeric',month:'short',year:'numeric'}):monthName(a)
  return `<div class="filters">${[['week','Týždeň'],['month','Mesiac'],['all','Všetko']].map(([k,t])=>btn('range',t,kind===k?'selected':'',k)).join('')}</div>`+
    (kind!=='all'?selectPeriod(label,b<=now):'')+
    `<section class="card report">
    <small>Za doručené objednávky</small><strong class="big">${money(s.total)}</strong>
    ${kind==='all'?'':`<p>${compare} · ${money(past)} ${past?`<b class="${diff<0?'minus':'plus'}">${diff>=0?'+':''}${Math.round(100*diff/past)} %</b>`:''}</p>`}
    ${graph(s,a,b)}
    <div class="metrics">${stat('Objednávky',s.done.length)}${stat('Doručenia',s.drops)}${stat('Na objedn.',money(s.avg))}</div>
    </section>
    <section class="card report"><h2>Čas na smene</h2>
    <div class="metrics pair">${stat('Odpracované',span(s.tracked))}${stat('Za hodinu',rate(s.rate))}</div>
    ${timeBreakdown(s)}
    ${s.tracked?line('Počas smien',money(s.earned))+'<p>Hodinovka zahŕňa doručenia počas meraných smien. Pauzy sa odpočítajú.</p>':''}</section>
    ${s.done.length?`<section class="card report"><h2>Podľa platformy</h2>
    <div class="bar platforms">${s.byService.map(x=>`<i class="${x.k}" style="width:${100*x.gross/s.total}%"></i>`).join('')}</div>
    ${s.byService.map(x=>`<div class="serviceRow">${badge(x.k)}<div class="grow"><b>${services[x.k]} · ${x.n}×</b><small>${money(x.avg)} / obj.</small></div><div class="right"><b>${money(x.gross)}</b><small>${rate(x.rate)} / h</small></div></div>`).join('')}
    <p>Hodinovka platformy vychádza z času od prijatia po doručenie. Prekryvy v rámci platformy sa počítajú raz.</p></section>
    <section class="card report"><h2>Kedy zarábaš najviac</h2>${heat(s)}
      ${line('Najsilnejšia hodina',pad(s.bestHour)+':00 – '+pad(s.bestHour)+':59')}
      ${line('Spolu v tejto hodine',money(s.hours[s.bestHour]))}
      <p>Podľa času doručenia v zvolenom období.</p></section>
    <section class="card report"><h2>Rekordy a priemery</h2>
      ${line('Najlepší deň · '+fmt(s.record),money(s.byDay.get(s.record)))}
      ${line('Najvyššia suma · '+services[s.best.svc],money(worth(s.best)))}
      ${line('Priemer za aktívny deň',money(s.avgDay))}
      ${line('Priemerné doručenie',span(s.duration))}
      ${line('Dvojité objednávky',s.drops-s.done.length)}
      ${line('Kompenzácie v súčte',money(s.comp))}
      ${line('Čakanie pri reštaurácii',span(s.allWait))}
    </section>`:''}`
}
function dailyText(t){
  const s=stats(data,day(t),add(day(t),1),Date.now())
  return [long(t), 'Doručené spolu '+money(s.total),'Objednávky '+s.done.length+' · doručenia '+s.drops,
    'Z toho kompenzácie '+money(s.comp),...s.byService.filter(x=>x.n).map(x=>services[x.k]+' '+x.n+'× · '+money(x.gross)),
    'Priemer na objednávku '+money(s.avg),...(s.tracked?['Odpracované '+span(s.tracked)+' · '+rate(s.rate)+'/h','Bez objednávky '+span(s.idle)]:[]),
    'Čakanie pri reštaurácii '+span(s.allWait),'',...s.done.sort(byNewest).map(orderText)].join('\n')
}
function orderText(o){
  return services[o.svc]+(o.double?' 2×':'')+' · '+money(worth(o))+(o.comp?' (z toho kompenzácia '+money(o.comp)+')':'')+
    '\nPrijatá '+hm(o.start)+' · '+(o.end?'doručená '+hm(o.end)+' ('+span(o.end-o.start)+')':'na ceste')+
    (o.arrive?'\nČakanie '+watch((o.leave||Date.now())-o.arrive):'')
}
async function share(text){
  try{
    if(navigator.share){await navigator.share({text});return}
    await navigator.clipboard.writeText(text)
    close();notify('Text je v schránke.')
  }catch(e){if(e.name!=='AbortError')sheet('Skopíruj text','<pre>'+text+'</pre>')}
}
function choosePicture(){
  const cards=[...pictures].map(([key,name])=>{
    const preview=key==='none'?`<span>${icon('photo',28)}</span>`:`<img src="${key}.jpg" alt="">`
    return `<button type="button" data-act="picture" data-id="${key}" aria-pressed="${key===picture}">${preview}${name}</button>`
  })
  sheet('Vybrať obrázok','<div class="pictures">'+cards.join('')+'</div>'+
    btn('ownPicture',icon('photo')+'Vybrať z fotiek','primary full')+
    '<input type="file" id="ownPhoto" accept="image/*" hidden>')
  $('#ownPhoto').onchange=usePhoto
}
function setPicture(value){
  const own=ownPicture(value)
  if(!own&&!pictures.has(value))return
  picture=own?'own':value
  pictureSrc=own?value:''
  close();render()
  try{localStorage.setItem(pictureKey,value)}catch{notify('Výber sa nepodarilo uložiť.')}
}
async function usePhoto(event){
  const input=event.target,file=input.files[0]
  if(!file)return
  input.value=''
  const url=URL.createObjectURL(file)
  try{
    const img=new Image()
    img.src=url
    await img.decode()
    if(!input.isConnected||!dlg.open)return
    const scale=Math.min(1,768/Math.max(img.naturalWidth,img.naturalHeight))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    const result=canvas.toDataURL('image/jpeg',.84)
    if(!ownPicture(result))throw Error()
    setPicture(result)
  }catch{if(input.isConnected&&dlg.open)warn('Fotku sa nepodarilo otvoriť. Skús inú.')}
  finally{URL.revokeObjectURL(url)}
}
function menu(list){
  return list.map(([act,k,t,id])=>btn(act,icon(k)+`<span class="grow">${t}</span>`+icon('next',17),'entry',id)).join('')
}

let padState
function keypad(svc,o=null){
  padState={svc,o,raw:'',double:false}
  sheet(badge(svc)+' '+(o?'Kompenzácia':services[svc]),
    `<div class="readout" id="amount">0,00 €</div>
      ${o?`<p class="center">${services[svc]} · ${money(o.amount)}${o.comp?' + '+money(o.comp):''}</p>
         <div class="toggle">${btn('mode','Pripočítať','selected','add')}${btn('mode','Nahradiť','','replace')}</div>`:
         btn('double',icon('check',18)+'Dvojitá objednávka','double full')}
      <div class="keys">${['1','2','3','4','5','6','7','8','9',',','0','del'].map(k=>btn('digit',k==='del'?icon('del',25):k,'',k,k==='del'?'Zmazať číslicu':'')).join('')}</div>
      ${btn('saveAmount',o?'Uložiť':'Zapísať','full submit '+svc)}
      ${o?.comp?btn('clearComp','Odstrániť kompenzáciu','link full danger',o.id):''}`,'keypad')
  syncPad()
}
function syncPad(){
  const {raw,o,mode}=padState
  const n=cents(raw),ok=n>0
  $('#amount').textContent=(raw||'0,00')+' €'
  const saveBtn=$('[data-act=saveAmount]')
  saveBtn.disabled=!ok
  saveBtn.textContent=o?'Uložiť spolu '+money((mode==='replace'?0:o.comp)+(n||0)):'Zapísať'+(ok?' '+money(n):'')
}
function digit(k){
  let x=padState.raw
  if(k==='del')x=x.slice(0,-1)
  else if(k===','){if(!x.includes(','))x=(x||'0')+','}
  else if(!x.includes(',')&&x.length<5||x.includes(',')&&x.split(',')[1].length<2)x=x==='0'?k:x+k
  padState.raw=x
  syncPad()
}
function create(svc,amount,double=false){
  return {id:newId(),svc,amount,comp:0,double,start:Date.now(),end:null,arrive:null,leave:null,resolution:null}
}
async function saveAmount(){
  const {svc,o,raw,double,mode}=padState
  const n=cents(raw)
  if(!(n>0))return
  if(o)return patch(o.id,{comp:(mode==='replace'?0:o.comp)+n,resolution:'custom'},'Kompenzácia uložená')
  const s=shift(),t=Date.now()
  if(await change(d=>{
    if(!s)d.shifts.push({id:newId(),parts:[[t,null]],end:null})
    else if(!running(s))d.shifts.at(-1).parts.push([t,null])
    d.orders.push(create(svc,n,double))
  },!s?'Objednávka pridaná · smena začala':!running(s)?'Smena pokračuje':'Objednávka pridaná')){
    navigate('home')
  }
}
function detail(o){
  sheet(badge(o.svc)+services[o.svc]+(o.double?' · 2×':''),
    `<b class="big">${money(worth(o))}</b>${line('Prijatá',human(o.start)+' · '+hm(o.start))}
      ${o.end?line('Doručená',human(o.end)+' · '+hm(o.end)):''}
      ${o.arrive?line('Čakanie od '+hm(o.arrive),watch((o.leave||Date.now())-o.arrive)):''}
      ${findOverlap(o)?'<p>Súbežne s ďalšou objednávkou.</p>':''}
      ${line('Základ',money(o.amount))}${line('Kompenzácia',money(o.comp))}
      ${o.leave&&!o.resolution&&qualifies(o)?btn('resolve','Vyhodnotiť čakanie','attention full',o.id):''}
      ${menu([['comp','plus','Kompenzácia',o.id],['edit','edit','Upraviť objednávku',o.id],
        ['orderShare','share','Zdieľať objednávku',o.id],...(o.end?[['reopen','back','Vrátiť medzi aktívne',o.id]]:[]),['delete','trash','Vymazať objednávku',o.id]])}`)
}
function resolveWait(o){
  const n=estimate(o.leave-o.arrive)
  sheet('Čakanie · '+services[o.svc],`<b class="big">${watch(o.leave-o.arrive)}</b>
    <p>${o.svc==='bistro'?'Odhad podľa nastavenia 7 minút a 0,20 € za ďalšiu celú minútu, najviac 2 €.':'Uplynulo 15 minút. Ak ti priznali kompenzáciu, pridaj jej sumu.'}</p>
    ${o.comp?line('Už zapísané',money(o.comp)):''}
    ${o.svc==='bistro'&&n?btn('applyWait','Pripočítať '+money(n),'primary full',o.id):''}
    ${btn('comp','Vlastná suma','soft full',o.id)}${btn('skip','Nepridať','link full',o.id)}`)
}
const timeField=(name,label,t)=>`<label>${label}<input type="datetime-local" step="1" id="${name}" value="${t?local(t):''}"></label>`
function edit(o,fresh=false){
  editId=fresh?'':o.id
  inputs=o
  sheet(fresh?'Doplniť objednávku':'Upraviť objednávku',
    `<label>Platforma<select id="service">${keys.map(k=>`<option value="${k}" ${o.svc===k?'selected':''}>${services[k]}</option>`).join('')}</select></label>
    <div class="split"><label>Suma (€)<input type="text" inputmode="decimal" id="base" value="${o.amount?o.amount/100:''}"></label>
    <label>Kompenzácia (€)<input type="text" inputmode="decimal" id="extra" value="${o.comp/100}"></label></div>
    <label class="inline"><input id="two" type="checkbox" ${o.double?'checked':''}>Dvojitá objednávka</label>
    ${timeField('begin','Prijatá',o.start)}${timeField('ended','Doručená · pri aktívnej nechaj prázdne',o.end)}
    ${o.arrive?timeField('arrival','Príchod',o.arrive)+timeField('departure','Odchod',o.leave):''}
    ${btn('saveEdit','Uložiť','full primary')}`)
}
const readTime=(sel,was)=>{
  const raw=$(sel)?.value
  if(!raw)return null
  const n=new Date(raw).getTime()
  return was&&Math.floor(n/1000)===Math.floor(was/1000)?was:n
}
async function saveEdit(){
  const o={...inputs,amount:cents($('#base').value),comp:cents($('#extra').value||0),double:$('#two').checked,
    svc:$('#service').value,start:readTime('#begin',inputs.start),end:readTime('#ended',inputs.end),
    arrive:readTime('#arrival',inputs.arrive),leave:readTime('#departure',inputs.leave)}
  if(!o.arrive||!limits[o.svc]){o.arrive=null;o.leave=null;o.resolution=null}
  if(o.comp!==inputs.comp)o.resolution='custom'
  if(!validOrder(o))return warn('Skontroluj sumu a poradie časov. Časy nesmú byť v budúcnosti.')
  if(editId)return patch(editId,o,'Zmeny uložené')
  await change(d=>d.orders.push(o),'Objednávka doplnená')
}
function shiftDetail(s){
  const start=s.parts[0][0],now=s.end||Date.now()
  const w=work({...data,shifts:[s]},start,now+1,now)
  const on=data.orders.filter(o=>o.end&&s.parts.some(([a,b])=>o.end>=a&&o.end<=(b||now)))
  const report=['Smena · '+long(start),hm(start)+' – '+hm(now),'Zárobok '+money(w.earned),'Na hodinu '+rate(w.rate),
    'Odpracované '+span(w.tracked),'Pauzy '+span(now-start-w.tracked),'Doručenia '+drops(on),'Kompenzácie '+money(sum(on,o=>o.comp))]
  sheet('Smena · '+human(start),`<b class="big">${money(w.earned)}</b>${line('Za hodinu',rate(w.rate))}
    ${line('Doručenia',drops(on))}${line('Odpracované',span(w.tracked))}${line('Pauzy',span(now-start-w.tracked))}
    ${timeBreakdown(w)}${s.parts.map(([a,b])=>line(fmt(a),hm(a)+' – '+(b?hm(b):'teraz'))).join('')}
    ${btn('shareText',icon('share')+'Zdieľať súhrn','primary full')}<pre hidden>${report.join('\n')}</pre>`)
}
function settings(){
  sheet('Nastavenia',`<p id="offline">${offline?'✓ Pripravené aj bez internetu':'Offline režim zatiaľ nie je pripravený'}</p>
    ${menu([['pictures','photo','Vybrať obrázok'],['csvIn','file','Importovať CSV'],['csvOut','share','Exportovať CSV'],['backup','file','Uložiť úplnú zálohu'],['restore','route','Obnoviť zo zálohy'],['recovery','back','Lokálne kópie'],['refresh','pulse',registration?.waiting?'Nainštalovať aktualizáciu':'Skontrolovať aktualizácie']])}
    <p>Prvá nová objednávka spustí smenu alebo ukončí pauzu. Časy smien sa do CSV neukladajú. Na prenos všetkých údajov použi úplnú zálohu.</p>
    <p>Záznamy zostávajú v tomto zariadení. Pred vymazaním dát alebo výmenou telefónu si ulož zálohu do Súborov.</p><small>Zárobky 6.1</small>`)
}
function download(body,type,ext){
  const link=document.createElement('a')
  link.download='zarobky-'+date(Date.now())+'.'+ext
  link.href=URL.createObjectURL(new Blob([body],{type}))
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function previewCSV(text){
  review=prepareCSV(text,data.orders)
  const {add,bad,duplicate,ignored,excluded}=review
  const done=add.filter(o=>o.end)
  sheet('Kontrola CSV',line('Nové objednávky',add.length)+line('Z toho na doručenie',add.length-done.length)+
    line('Doručené spolu',money(sum(done)))+line('V tom kompenzácie',money(sum(done,o=>o.comp)))+
    line('Vynechané duplicity',duplicate)+line('Chybné riadky',bad.length)+
    (bad.length?'<p>Skontroluj riadky '+bad.slice(0,12).join(', ')+'.</p>':'')+
    (ignored?`<p>Samostatné príplatky zo starej verzie vynechám, aby sa peniaze nezapočítali dvakrát. Riadky: ${ignored} · ${money(excluded)}.</p>`:'')+
    '<p>Doplnia sa len nové objednávky. Pôvodné záznamy sa nezmenia. CSV neobsahuje odpracované hodiny.</p>'+
    (add.length?btn('import','Importovať · '+add.length,'full primary'):'<p>Nie sú tu žiadne nové objednávky.</p>'))
}
function reviewRestore(d){
  if(!validData(d))throw Error('Túto zálohu sa nepodarilo overiť.')
  review=d
  sheet('Obnoviť údaje?',line('Objednávky',d.orders.length)+line('Smeny',d.shifts.length)+line('Doručené spolu',money(sum(d.orders.filter(o=>o.end))))+
   '<p>Obnovenie nahradí aktuálne objednávky a smeny. Terajšie údaje zostanú v lokálnej kópii pred obnovou.</p>'+btn('replace','Nahradiť aktuálne údaje','primary full'))
}
$('#file').onchange=async e=>{
  const f=e.target.files[0]
  if(!f)return
  e.target.value=''
  try{
    if(f.size>20e6)throw Error('Vyber súbor menší ako 20 MB.')
    const raw=await f.text()
    if(e.target.dataset.kind==='csvIn') previewCSV(raw)
    else reviewRestore(JSON.parse(raw))
  }catch(err){warn(err instanceof SyntaxError?'Neplatný súbor zálohy.':err.message)}
}

function navigate(k){
  tab=k
  if(k==='hist')historyDay=monthCursor=day(Date.now())
  render();window.scrollTo(0,0)
}
async function act(a,id,b){
  const o=order(id),s=shift(),now=Date.now(),t=id&&/^\d{4}-\d\d-\d\d$/.test(id)?new Date(id+'T00:00:00').getTime():0
  switch(a){
    case 'tab':return navigate(id)
    case 'sun':
      sunny=!sunny
      try{localStorage.setItem('zarobky6-sun',sunny?'1':'0')}catch{}
      render();return
    case 'pictures':return choosePicture()
    case 'picture':return setPicture(id)
    case 'ownPicture':return $('#ownPhoto').click()
    case 'settings':return settings()
    case 'close':return close()
    case 'hide':toast.hidden=true;return
    case 'start':if(!s)return change(d=>d.shifts.push({id:newId(),parts:[[now,null]],end:null}),'Smena začala');return
    case 'pause':return change(d=>{
      const p=d.shifts.at(-1).parts
      if(running(s))p.at(-1)[1]=now
      else p.push([now,null])
    },running(s)?'Pauza začala':'Smena pokračuje')
    case 'finish':return sheet('Ukončiť smenu?',line('Odpracované',span(elapsed(s,now)))+
      (openOrders().length?'<p>Stále máš otvorené objednávky. Zostanú aktívne aj po skončení smeny.</p>':'')+
      btn('confirmEnd','Ukončiť a zobraziť súhrn','primary full')+btn('close','Späť','full link'))
    case 'confirmEnd':
      if(await change(d=>{
        const current=d.shifts.at(-1)
        if(running(s))current.parts.at(-1)[1]=now
        current.end=now
      }))shiftDetail(data.shifts.at(-1))
      return
    case 'shiftDetail':return shiftDetail(data.shifts.find(x=>x.id===id))
    case 'add':return keypad(id)
    case 'digit':return digit(id)
    case 'mode':padState.mode=id;dlg.querySelectorAll('.toggle button').forEach(x=>x.classList.toggle('selected',x===b));return syncPad()
    case 'double':padState.double=!padState.double;b.classList.toggle('checked',padState.double);b.setAttribute('aria-pressed',padState.double);return
    case 'saveAmount':return saveAmount()
    case 'detail':return detail(o)
    case 'comp':return keypad(o.svc,o)
    case 'clearComp':return patch(id,{comp:0,resolution:'skipped'},'Kompenzácia odstránená')
    case 'reopen':return patch(id,{end:null},'Objednávka je opäť aktívna')
    case 'arrive':return patch(id,{arrive:now})
    case 'deliver':case 'leave':{
      const waiting=o.arrive&&!o.leave
      const changes={...(waiting?{leave:now}:{}),...(a==='deliver'?{end:now}:{})}
      const updated={...o,...changes}
      if(waiting&&!qualifies(updated))changes.resolution='skipped'
      if(await patch(id,changes)){
        if(a==='deliver')offerUndo(o,false)
        else if(waiting&&qualifies(updated))resolveWait(order(id))
        else notify('Čakanie ukončené')
      }
      return
    }
    case 'resolve':return resolveWait(o)
    case 'unresolved':return sheet('Čakajúce kompenzácie',data.orders.filter(x=>x.leave&&x.end&&!x.resolution&&qualifies(x)).map(x=>btn('resolve',badge(x.svc)+services[x.svc]+' · '+human(x.start)+' '+hm(x.start)+icon('next'),'entry',x.id)).join(''))
    case 'applyWait':if(!o.resolution)return patch(id,{comp:o.comp+estimate(o.leave-o.arrive),resolution:'accepted'},'Kompenzácia pridaná');return
    case 'skip':return patch(id,{resolution:'skipped'})
    case 'delete':
      if(o&&await change(d=>d.orders=d.orders.filter(x=>x.id!==id)))offerUndo(o,true)
      return
    case 'undo':return undoOrder(id)
    case 'edit':return edit(o)
    case 'addPast':{
      const end=Math.min(now,t+12*hour)
      return edit({...create('bolt',0),start:Math.max(t,end-15*mins),end},true)
    }
    case 'saveEdit':return saveEdit()
    case 'report':return sheet('Denný súhrn',btn('shareText',icon('share')+'Zdieľať','full primary')+'<pre>'+dailyText(t)+'</pre>')
    case 'shareText':return share(dlg.querySelector('pre').textContent)
    case 'nothing':return share('Zatiaľ nič')
    case 'orderShare':return share(orderText(o))
    case 'activeShare':{
      const active=openOrders(),total=sum(completed(now))
      const list=active.map(orderText)
      return share([...list,'Zatiaľ je to '+money(total),'Treba doručiť '+active.length+(active.length?', potom bude '+money(total+sum(active)):'')].join('\n'))
    }
    case 'csvIn':case 'restore':{
      const file=$('#file')
      file.dataset.kind=a;file.accept=a==='csvIn'?'.csv,text/csv':'.json,application/json';file.click();return
    }
    case 'csvOut':return download(exportCSV(data.orders),'text/csv;charset=utf-8','csv')
    case 'backup':return download(JSON.stringify(data),'application/json','json')
    case 'import':if(await change(d=>d.orders=d.orders.concat(review.add),'Pridané objednávky · '+review.add.length,true))navigate('hist');return
    case 'replace':return change(d=>{d.orders=review.orders;d.shifts=review.shifts},'Údaje obnovené',true)
    case 'recovery':{
      const copies=[]
      for(const [k,text] of [['previous','Pred poslednou zmenou'],['beforeImport','Pred importom alebo obnovou']]){
        const d=await fetchState(k)
        if(d)copies.push(btn('loadCopy',text+' · '+d.orders.length+' obj.','entry',k))
      }
      return sheet('Lokálne kópie',copies.join('')||'<p>Zatiaľ nie sú dostupné žiadne kópie.</p>')
    }
    case 'loadCopy':return reviewRestore(await fetchState(id))
    case 'refresh':
      if(!registration)return location.reload()
      if(registration.waiting){
        refreshing=true;registration.waiting.postMessage('update');return
      }
      await registration.update()
      if(registration.waiting)return settings()
      if(registration.installing){b.textContent='Sťahujem aktualizáciu…';return}
      b.textContent='Používaš aktuálnu verziu';return
    case 'pickDay':historyDay=t;render();return
    case 'goHistory':historyDay=monthCursor=t;tab='hist';render();window.scrollTo(0,0);return
    case 'range':kind=id;cursor=day(now);render();return
    case 'pickMonth':kind='month';cursor=t;render();return
    case 'cell':{
      const [d,h,n]=id.split('-').map(Number)
      $('#cellText').textContent=weekNames[d]+' · '+pad(h)+':00 – '+pad(h)+':59 · '+money(n)
      return
    }
    case 'prev':case 'next':{
      const p=tab==='hist'?period('month',monthCursor):period(kind,cursor)
      const value=a==='prev'?p.prev:p.b
      if(tab==='hist')monthCursor=historyDay=value
      else cursor=value
      render();return
    }
  }
}
document.addEventListener('click',async e=>{
  if(e.target===dlg){
    const r=dlg.getBoundingClientRect()
    if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)close()
    return
  }
  const b=e.target.closest('button[data-act]')
  if(!b||pending)return
  try{await act(b.dataset.act,b.dataset.id,b)}catch(err){warn(b.dataset.act==='refresh'?'Aktualizácia vyžaduje internet.':'Akcia sa nepodarila. Skús znova.')}
})
function tick(){
  if(!data||document.hidden||pending)return
  const now=Date.now()
  if(day(now)!==day(drawnAt)){render();return}
  if(tab==='home'){
    if(now-drawnAt>=15000 || data.orders.some(o=>o.end&&o.end+hour>drawnAt&&o.end+hour<=now)){
      $('#live').innerHTML=live(now);drawnAt=now
    }
    if(shift())$('#shiftTime').textContent=watch(elapsed(shift(),now))
    el.querySelectorAll('[data-clock]').forEach(n=>n.textContent=watch(now-Number(n.dataset.clock)))
    el.querySelectorAll('[data-wait]').forEach(n=>n.textContent=timerText(order(n.dataset.wait),now))
  }
}
async function boot(){
  try{
    if(location.search==='?skuska')document.querySelector('header b').textContent='Test'
    data=await connect()
    render()
    setInterval(tick,1000)
    document.addEventListener('visibilitychange',tick)
    window.addEventListener('pageshow',tick)
  }catch(e){
    el.innerHTML='<section class="card report"><h2>Údaje sa nedajú otvoriť</h2><p>Skontroluj dostupné miesto a povoľ ukladanie údajov. Pôvodné záznamy sa neprepísali.</p><a href="./">Skúsiť znova</a></section>'
    console.error(e)
  }
}
boot()
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshing)location.reload()})
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async r=>{
    registration=r
    r.addEventListener('updatefound',()=>{
      const worker=r.installing
      worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller){
        if($('#offline'))settings()
        else notify('Nová verzia je v nastaveniach')
      }})
    })
    await navigator.serviceWorker.ready
    offline=true
    if($('#offline'))$('#offline').textContent='✓ Pripravené aj bez internetu'
  }).catch(()=>{offline=false})
}
