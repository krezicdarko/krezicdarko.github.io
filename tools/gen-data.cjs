// Pravi js/data.gen.js iz tools/old-data.json (rijeci, kategorije, audio mapa, pitanja).
const fs=require('fs');
const d=require('./old-data.json');
const W=d.words, A=d.audio;
const catOf={}; d.cats.forEach(c=>c.items.forEach(i=>catOf[i.id]=c.id));
const act={hr:{eat:'Tko jede?',drink:'Tko pije?',sleep:'Tko spava?',run:'Tko trči?',walk:'Tko hoda?',swim:'Tko pliva?',clap:'Tko plješće?',hug:'Tko grli?',wave:'Tko maše?',dance:'Tko pleše?',cook:'Tko kuha?',kiss:'Tko ljubi?'},
en:{eat:'Who is eating?',drink:'Who is drinking?',sleep:'Who is sleeping?',run:'Who is running?',walk:'Who is walking?',swim:'Who is swimming?',clap:'Who is clapping?',hug:'Who is hugging?',wave:'Who is waving?',dance:'Who is dancing?',cook:'Who is cooking?',kiss:'Who is kissing?'},
de:{eat:'Wer isst?',drink:'Wer trinkt?',sleep:'Wer schläft?',run:'Wer rennt?',walk:'Wer geht?',swim:'Wer schwimmt?',clap:'Wer klatscht?',hug:'Wer umarmt?',wave:'Wer winkt?',dance:'Wer tanzt?',cook:'Wer kocht?',kiss:'Wer küsst?'}};
const cand={
 hr:(w,id)=>[act.hr[id],`Gdje je ${w}?`,`Gdje su ${w}?`,`Tko je ${w}?`,`Pokaži ${w}!`],
 en:(w,id)=>[act.en[id],`Where is the ${w}?`,`Where are the ${w}?`,`Where is ${w}?`,`Where are ${w}?`,`Who is ${w}?`,`Show me ${w}!`],
 de:(w,id)=>[act.de[id],`Wo ist ${w}?`,`Wo sind ${w}?`,`Wer ist ${w}?`,id==='love'?'Zeig mir die Liebe!':null]};
const ASK={},PLEASE={},YUM={}; let miss=[];
for(const l of ['hr','en','de']){ASK[l]={};PLEASE[l]={};YUM[l]={};
  const keys=Object.keys(A).filter(k=>k.startsWith(l+'|')).map(k=>k.slice(3));
  const pl=keys.filter(k=>/^Molim |, please!$|, bitte!$/.test(k));
  const yum={hr:'Fino!',en:'Yummy!',de:'Lecker!'}[l];
  for(const id of Object.keys(W[l])){const w=W[l][id];
    const hit=cand[l](w,id).find(t=>t&&A[l+'|'+t]); if(hit)ASK[l][id]=hit; else miss.push(l+':'+id);
    if(A[l+'|'+w+'. '+yum]) YUM[l][id]=w+'. '+yum;
    let p;
    if(l==='hr'){const je={pas:'psa',konj:'konja',lav:'lava',zec:'zeca',majmun:'majmuna',medvjed:'medvjeda',brat:'brata',djed:'djeda',slon:'slona','medvjedić':'medvjedića'};
      const acc=je[w]||w.split(' ').map(e=>e.endsWith('a')?e.slice(0,-1)+'u':e).join(' '); p=`Molim ${acc}!`; if(!A['hr|'+p])p=null;}
    else{const bare=l==='de'?w.split(' ').slice(1).join(' ')||w:w; p=pl.find(k=>new RegExp('(^|\\s)'+bare.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+', (please|bitte)!$','i').test(k)&&k.split(' ').length<=bare.split(' ').length+1);}
    if(p)PLEASE[l][id]=p;
  }}
const AUD={}; for(const k in A){AUD[k]=A[k].replace('/audio/','').replace('.mp3','');}
const cats=d.cats.map(c=>({id:c.id,icon:c.icon,bg:c.bg,items:c.items}));
const out=`// GENERIRANO: node tools/gen-data.cjs — ne uredjivati rucno.
export const CATS=${JSON.stringify(cats)};
export const WORDS=${JSON.stringify(W)};
export const ASK=${JSON.stringify(ASK)};
export const PLEASE=${JSON.stringify(PLEASE)};
export const YUM=${JSON.stringify(YUM)};
export const AUD=${JSON.stringify(AUD)};
`;
fs.writeFileSync(__dirname+'/../js/data.gen.js',out);
console.log('ASK',Object.keys(ASK.hr).length,Object.keys(ASK.en).length,Object.keys(ASK.de).length,'PLEASE',Object.keys(PLEASE.hr).length,Object.keys(PLEASE.en).length,Object.keys(PLEASE.de).length,'YUM',Object.keys(YUM.hr).length,'miss',miss.join(' '));
console.log(JSON.stringify(PLEASE.en),JSON.stringify(PLEASE.de));
