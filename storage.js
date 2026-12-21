import {empty, validData} from './core.js'
let db
const read=req=>new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
})
export async function connect(){
  const req=indexedDB.open(location.search==='?skuska'?'zarobky-six-test':'zarobky-six-local',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('stav')
  db=await read(req)
  return fetchState()
}
export async function fetchState(key='main'){
  const d=await read(db.transaction('stav').objectStore('stav').get(key))
  if(!d&&key==='main')return empty()
  if(d&&!validData(d))throw Error('Poškodená kópia.')
  return d
}
// Zmena a lokálna záloha sa uložia spoločne alebo vôbec.
export async function save(next,backup=false){
  if(!validData(next))throw Error('Skontroluj časy a sumy. Údaje sa nezmenili.')
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('stav','readwrite')
    const store=tx.objectStore('stav')
    const req=store.get('main')
    let issue
    req.onsuccess=()=>{
      const old=req.result??empty()
      if(old.rev!==next.rev){issue='Údaje sa zmenili v inom okne. Obnov stránku.';tx.abort();return}
      if(backup||old.orders.length||old.shifts.length)store.put(old,backup?'beforeImport':'previous')
      next.rev++
      next.saved=Date.now()
      store.put(next,'main')
    }
    tx.oncomplete=()=>resolve(next)
    tx.onabort=()=>reject(Error(issue||'Uloženie zlyhalo. Skontroluj voľné miesto a skús znova.'))
  })
}
