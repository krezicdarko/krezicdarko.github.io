// Pravi sw.js s popisom svih datoteka (offline). Pokreni prije objave: node tools/build-sw.cjs
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..');
const walk=(d)=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
const core=['index.html','manifest.webmanifest','favicon.svg','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png',...walk('css'),...walk('js'),...walk('photos')].map(f=>f.replace(/^\.\//,''));
const audio=walk('audio');
const hash=crypto.createHash('sha1');
core.forEach(f=>hash.update(fs.readFileSync(path.join(root,f))));
const v=hash.digest('hex').slice(0,10);
fs.writeFileSync(path.join(root,'sw.js'),`/* Generirano: node tools/build-sw.cjs */
const CACHE='mi2-${v}';
const AUDIO_CACHE='mi2-audio-1';
const CORE=${JSON.stringify(core)};
const AUDIO=${JSON.stringify(audio)};
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(CACHE); await c.addAll(['./',...CORE]);
  self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k!==CACHE&&k!==AUDIO_CACHE) await caches.delete(k);
  await self.clients.claim();
  // zvuk se sprema u pozadini, malo po malo
  const a=await caches.open(AUDIO_CACHE);
  for(let i=0;i<AUDIO.length;i+=20){
    await Promise.all(AUDIO.slice(i,i+20).map(async f=>{ if(!(await a.match(f))){ try{ await a.add(f);}catch(_){} } }));
  }
})());});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  if(url.origin!==location.origin) return;
  e.respondWith((async()=>{
    const hit=await caches.match(e.request,{ignoreSearch:true});
    if(hit) return hit;
    try{
      const res=await fetch(e.request);
      if(res.ok&&url.pathname.includes('/audio/')){ const a=await caches.open(AUDIO_CACHE); a.put(e.request,res.clone()); }
      return res;
    }catch(err){ return (await caches.match('./'))||Response.error(); }
  })());
});
`);
console.log('sw.js',v,core.length,'core',audio.length,'audio');
