/* Stockage local (IndexedDB), partage et archives .zip. Rien ne quitte l'appareil sans un partage demandé. */
const files={}, Zip={};
window.claude=(()=>{
  const open=new Promise((ok,no)=>{const r=indexedDB.open('jours-de-broderie',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('files')};
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  open.catch(()=>{});
  const fail=e=>({code:e&&e.name==='QuotaExceededError'?'quota_or_state':'unavailable',message:String(e)});
  const run=async(st,mode,fn)=>{const d=await open.catch(e=>{throw fail(e)});return new Promise((ok,no)=>{
    const t=d.transaction(st,mode),r=fn(t.objectStore(st));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>no(fail(t.error))})};
  const mem=new Map(),subs=new Set(),meta={fromCache:false,hasPendingWrites:false};
  const load=(async()=>{const d=await open;await new Promise((ok,no)=>{const c=d.transaction('docs').objectStore('docs').openCursor();
    c.onsuccess=()=>{const x=c.result;if(x){mem.set(x.key,x.value);x.continue()}else ok()};c.onerror=()=>no(c.error)})})();
  load.catch(()=>{});
  const snap=p=>({id:p.split('/').pop(),exists:mem.has(p),data:()=>mem.get(p),metadata:meta});
  const watch=(f,no)=>{subs.add(f);load.then(f,()=>no&&no({code:'unavailable'}));return()=>subs.delete(f)};
  const write=async(p,v)=>{await load;await run('docs','readwrite',s=>v===undefined?s.delete(p):s.put(v,p));
    v===undefined?mem.delete(p):mem.set(p,v);subs.forEach(f=>f())};
  const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
  const doc=p=>({id:p.split('/').pop(),set:d=>write(p,JSON.parse(JSON.stringify(d))),
    update:d=>mem.has(p)?write(p,{...mem.get(p),...d}):Promise.reject({code:'invalid_argument'}),
    delete:()=>write(p),onSnapshot:(n,e)=>watch(()=>n(snap(p)),e)});
  const collection=c=>({limit(){return this},doc:id=>doc(c+'/'+(id||rid())),
    add:async d=>{const r=doc(c+'/'+rid());await r.set(d);return r},
    onSnapshot:(n,e)=>watch(()=>n({docs:[...mem.keys()].filter(k=>k.startsWith(c+'/')).sort().map(snap),metadata:meta}),e)});
  const urls=new Map();
  files.get=id=>run('files','readonly',s=>s.get(id));
  files.put=(id,b)=>run('files','readwrite',s=>s.put(b,id));
  files.url=async id=>{if(urls.has(id))return urls.get(id);const b=await files.get(id).catch(()=>null);if(!b)return null;
    if(!urls.has(id))urls.set(id,URL.createObjectURL(b));return urls.get(id)};
  const assets={
    upload:async b=>{navigator.storage?.persist?.().catch(()=>{});const id=rid();await files.put(id,b);return{id}},
    delete:async id=>{await run('files','readwrite',s=>s.delete(id));if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}},
    list:async()=>{let n=0;const d=await open;await new Promise((ok,no)=>{const c=d.transaction('files').objectStore('files').openCursor();
      c.onsuccess=()=>{const x=c.result;if(x){n+=x.value.size;x.continue()}else ok()};c.onerror=()=>no(c.error)});return{usage:{bytes:n}}}};
  /* Appelée directement dans un clic : iOS refuse le partage après une attente. */
  const downloads={save({filename,data}){
    const type=/\.zip$/.test(filename)?'application/zip':'image/jpeg',f=new File([data],filename,{type});
    if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f]}).catch(e=>{throw{code:e.name==='AbortError'?'declined':'unavailable'}});
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return Promise.resolve()}};
  const caps={db:{doc,collection},assets,downloads};
  return{use:async n=>caps[n]||null};
})();

/* .zip sans compression : les photos JPEG n'y gagneraient rien. */
{
const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n});
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return~c>>>0};
const rec=(sig,f)=>{const b=new Uint8Array(4+f.reduce((n,[s])=>n+s,0)),v=new DataView(b.buffer);v.setUint32(0,sig,true);let o=4;
  for(const[s,x]of f){s===2?v.setUint16(o,x,true):v.setUint32(o,x,true);o+=s}return b};
Zip.write=async list=>{const out=[],dir=[];let off=0,ds=0;const d=new Date(),
  tm=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,dt=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();
  for(const{name,blob}of list){const n=new TextEncoder().encode(name),c=crc(new Uint8Array(await blob.arrayBuffer())),z=blob.size;
    const com=[[2,20],[2,0x800],[2,0],[2,tm],[2,dt],[4,c],[4,z],[4,z],[2,n.length],[2,0]];
    const h=rec(0x04034b50,com),e=rec(0x02014b50,[[2,20],...com,[2,0],[2,0],[2,0],[4,0],[4,off]]);
    out.push(h,n,blob);dir.push(e,n);off+=h.length+n.length+z;ds+=e.length+n.length}
  return new Blob([...out,...dir,rec(0x06054b50,[[2,0],[2,0],[2,list.length],[2,list.length],[4,ds],[4,off],[2,0]])],{type:'application/zip'})};
Zip.read=async f=>{const at=async(a,b)=>new DataView(await f.slice(a,b).arrayBuffer()),base=Math.max(0,f.size-65557),t=await at(base,f.size);
  let i=t.byteLength-22;while(i>=0&&t.getUint32(i,true)!==0x06054b50)i--;if(i<0)throw new Error('zip');
  const n=t.getUint16(i+10,true),ds=t.getUint32(i+12,true),s=t.getUint32(i+16,true),d=await at(s,s+ds),r={};let o=0;
  for(let k=0;k<n;k++){const m=d.getUint16(o+10,true),z=d.getUint32(o+20,true),nl=d.getUint16(o+28,true),x=d.getUint16(o+30,true),c=d.getUint16(o+32,true),h=d.getUint32(o+42,true);
    const name=new TextDecoder().decode(new Uint8Array(d.buffer,o+46,nl)),l=await at(h,h+30),p=h+30+l.getUint16(26,true)+l.getUint16(28,true);
    if(m===0)r[name]=f.slice(p,p+z);
    else if(m===8)r[name]=await new Response(f.slice(p,p+z).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    o+=46+nl+x+c}
  return r};
}
