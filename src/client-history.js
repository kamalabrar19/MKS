let connection;
function database() {
  if(!connection) connection=new Promise((resolve,reject)=>{
    const req=indexedDB.open('numerology-pythagoras-mks',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('readings',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  }).catch(error=>{connection=null;throw error});
  return connection;
}
async function writeReading(change) {
  const db=await database();
  await new Promise((resolve,reject)=>{
    const tx=db.transaction('readings','readwrite');
    change(tx.objectStore('readings'));
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
  });
}
export function saveReading(record) {
  return writeReading(store=>store.put(record));
}
export function saveSummary(id,summary) {
  return writeReading(store=>{
    const lookup=store.get(id);
    lookup.onsuccess=()=>{
      if(lookup.result)store.put({...lookup.result,summary});
    };
  });
}
export function deleteReading(id) {
  return writeReading(store=>store.delete(id));
}
export async function historyList() {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const req=db.transaction('readings').objectStore('readings').getAll();
    req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.created.localeCompare(a.created)));
    req.onerror=()=>reject(req.error);
  });
}
