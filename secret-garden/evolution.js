import {elapsed,historyFor} from "./care.js"
const palette = {
  ot:'#7debd1', pbs:'#ffc58d', management:'#ffe392', education:'#96caff',
  ai:'#bac2ff', mind:'#e6b0ff', notes:'#ffaec8', 'captains-log':'#81f6ff'
};
const days = (now,start) => Math.max(0,Math.floor((now-start)/3600000))/24;

export function evolution(seed, catalog, now=Date.now(), effective) {
  let age=effective??days(now,seed.bornAt);
  if(effective==null)try{age=Math.floor(elapsed(seed,historyFor(seed),[],now).days*24)/24}catch{}
  const curve=parseInt(seed.id.slice(10,12),16)/255;
  const growth=age/(age+10+curve*12);
  const themes=new Map();
  if (catalog) {
    for (const item of catalog.collection.list()) {
      const domains=catalog.domains.get(item.slug)?.filter(key=>Object.hasOwn(palette,key))||[];
      const duration=days(now,Math.max(seed.bornAt,item.savedAt));
      const maturity=duration/(duration+14);
      for (const domain of domains) {
        const share=1/domains.length;
        const current=themes.get(domain) || {weight:0,light:0};
        current.weight+=share;
        current.light+=share*maturity;
        themes.set(domain,current);
      }
    }
  }
  const colors=Object.entries(palette).filter(([key])=>themes.has(key)).map(([key,color])=>{
    const {weight,light}=themes.get(key);
    return {key,weight,label:catalog.halls[key],color,maturity:light/weight};
  });
  return {growth,curve,colors};
}

export function fronds({growth,curve,colors},base) {
  // The same set of leaves unfurls with age. Each theme tints a vein.
  const leaves=[];
  for(let i=0;i<8;i++){
    const side=i%2===0?-1:1;
    const level=Math.floor(i/2);
    const tint=colors.length ? colors[i%colors.length] : null;
    const light=tint?.maturity ?? 0;
    const color=tint?.color ?? base;
    const x=65+growth*(109+26*curve)-level*(2+20*growth);
    const y=78-level*35-growth*(40+level*25+curve*22);
    const bend=10+growth*17+light*6;
    const centerX=x*.72;
    const centerY=112+(y-112)*.27;
    const angle=Math.atan2(y-112,x);
    const dx=-Math.sin(angle)*bend;
    const dy=Math.cos(angle)*bend;
    const rib=`M0 112 Q${centerX} ${centerY} ${x} ${y}`;
    leaves.push(`<g transform="scale(${side} 1)" opacity="${.42+.55*growth}">
      <path d="M0 112 Q${centerX-dx} ${centerY-dy} ${x} ${y} Q${centerX+dx} ${centerY+dy} 0 112Z"
        stroke="${color}" stroke-opacity=".7" fill="${color}" fill-opacity="${.12+.17*light}"/>
      <path d="${rib}" fill="none" stroke="${color}" stroke-width="${1+light*1.7}"/>
      <circle cx="${x}" cy="${y}" r="${2+light*2}" fill="${color}"/>
    </g>`);
  }
  return leaves.join('');
}
