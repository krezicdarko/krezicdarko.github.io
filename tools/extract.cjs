// Izvlaci podatke (kategorije, rijeci, audio mapu, fraze) iz starog builda.
const fs=require('fs');
const s=fs.readFileSync(process.argv[2],'utf8');
function lit(marker,open){ // vrati literal koji pocinje nakon markera
  const i=s.indexOf(marker); if(i<0) throw new Error('nema '+marker);
  let p=s.indexOf("=",i)+1; const o=s[p]; const c=o==='{'?'}':']';
  let d=0,q=null;
  for(let k=p;k<s.length;k++){const ch=s[k];
    if(q){ if(ch==='\\'){k++;continue} if(ch===q) q=null; continue}
    if(ch==='"'||ch==="'"||ch==='`'){q=ch;continue}
    if(ch===o)d++; else if(ch===c){d--; if(d===0) return s.slice(p,k+1)}
  }
}
const ye=e=>e.trim().split(/\s+/).map(e=>{let[t,n]=e.split(':');return{id:t,emoji:n}});
const out={};
out.cats=eval('('+lit('j=[{id:`animals`')+')');
out.words=eval('('+lit('De={hr:{dog:')+')');
out.audio=eval('('+lit('ut={"de|acht"')+')');
out.phr=eval('('+lit('I={hello:')+')');
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,1));
console.log('cats',out.cats.length,out.cats.map(c=>c.id+':'+c.items.length).join(' '));
console.log('words',Object.keys(out.words).map(l=>l+':'+Object.keys(out.words[l]).length).join(' '));
console.log('audio',Object.keys(out.audio).length);
console.log('phr',Object.keys(out.phr).join(','));
