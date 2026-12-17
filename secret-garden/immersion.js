// α0.7 index.html and secret.js — keep animation state separate from garden records.
import {read as readSeed} from './record.js';

const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const sky=$('skyfield'), ctx=sky.getContext('2d');
const dialog=$('crossing'), tunnel=$('tunnel'), g=tunnel.getContext('2d');
const layers=[[$('fog'),5,1],[$('world'),15,6],
  [document.querySelector('.sun'),15,6],[document.querySelector('.moon'),8,-5],
  [document.querySelector('.near'),35,11]];
let paused=false, knocked=false, visited=false;
let px=0,py=0,x=0,y=0,t=0,last=0,frame,flight,w,h,points;
const live=()=>!paused && !reduce.matches;

function paint(){
  if(!ctx) return;
  ctx.clearRect(0,0,w,h);
  for(const [a,b,c] of points){
    const z=(c+t*.000024)%1, k=.44+z*z*1.6;
    const X=w*(.68+(a-.68)*k)+x*z*46, Y=h*(.34+(b-.34)*k)+y*z*36;
    ctx.globalAlpha=Math.sin(z*Math.PI)*(.68+.28*Math.sin(t*.001+a*133));
    ctx.fillStyle=a>.75?'#ffe4b4':'#c9edff';
    ctx.beginPath();
    ctx.arc(X,Y,.45+1.65*z*z,0,Math.PI*2);
    ctx.fill();
  }
  for(const [el,d,f] of layers){
    el.style.transform='translate3d('+(x*d)+'px,'+(y*d*.67+Math.sin(t/4900)*f)+'px,0)';
  }
}
function resize(){
  w=sky.width=innerWidth;
  h=sky.height=innerHeight;
  points=Array.from({length:Math.min(740,w*h/1450)},()=>[Math.random(),Math.random(),Math.random()]);
  paint();
}
function tick(now){
  if(now-last>=32){
    t+=Math.min(50,now-last);
    last=now;
    x+=(px-x)*.085;
    y+=(py-y)*.085;
    paint();
  }
  frame=requestAnimationFrame(tick);
}
function update(){
  cancelAnimationFrame(frame);
  document.body.classList.toggle('paused',!live());
  $('motion').hidden=reduce.matches||!ctx;
  $('motion').textContent=live()?'靜止星空':'啟動星空';
  if(!live() && dialog.open) finish();
  if(ctx && live() && !document.hidden && !dialog.open) frame=requestAnimationFrame(tick);
}
$('motion').onclick=()=>{paused=!paused;update()};
reduce.addEventListener('change',update);
document.addEventListener('visibilitychange',update);
addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){px=1-e.clientX/w*2;py=1-e.clientY/h*2}
});
addEventListener('resize',resize);
resize();

function finish(){
  cancelAnimationFrame(flight);
  if(dialog.open) dialog.close();
  location.hash='arrival';
}
$('skip').onclick=finish;
dialog.oncancel=e=>{e.preventDefault();finish()};

function enter(e){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
  e.preventDefault();
  if(dialog.open) return;
  if(!live()||!g||!dialog.showModal) return finish();
  if(e.currentTarget===$('rift') && !knocked){
    knocked=true;
    $('whisper').textContent='曦兒：你怎麼還在？再敲一下我就要開門了。';
    return;
  }
  cancelAnimationFrame(frame);
  tunnel.width=innerWidth;
  tunnel.height=innerHeight;
  dialog.showModal();
  const start=performance.now(), R=Math.hypot(tunnel.width,tunnel.height)*.65;
  function fly(now){
    const f=Math.max(0,(now-start)/2050);
    if(f>=1) return finish();
    g.setTransform(1,0,0,1,tunnel.width/2,tunnel.height/2);
    g.fillStyle='#05031455';
    g.fillRect(-tunnel.width/2,-tunnel.height/2,tunnel.width,tunnel.height);
    g.rotate(f*.34);
    for(let i=1;i<520;i++){
      const a=i*2.4,z=(i*.618+f*f*1.85)%1,r=R*(.045+z**3),l=r*(1+f*.32);
      g.beginPath();
      g.moveTo(r*Math.cos(a),r*Math.sin(a));
      g.lineTo(l*Math.cos(a),l*Math.sin(a));
      g.strokeStyle='hsla('+(192+i%99)+',90%,80%,'+z*.82+')';
      g.stroke();
    }
    g.beginPath();
    g.arc(0,0,R*(.045+f**11),0,Math.PI*2);
    g.fillStyle='#050313';
    g.fill();
    g.strokeStyle='#daaeff';
    g.stroke();
    flight=requestAnimationFrame(fly);
  }
  flight=requestAnimationFrame(fly);
}
for(const link of document.querySelectorAll('#sky a[href="#arrival"]')) link.onclick=enter;

export function sceneChanged(view){
  cancelAnimationFrame(flight);
  if(dialog.open) dialog.close();
  update();
  if(view!=='sky' && view!=='arrival') return;
  let planted=false;
  try{planted=!!readSeed()}catch{/* Seed room handles unavailable or invalid records. */}
  knocked=visited||planted;
  $('rift').classList.toggle('hot',location.hash==='#rift');
  $('whisper').textContent=knocked?'曦兒：認得你了。輕敲紫色光環就能回來。':'曦兒：咦？誰在敲門？這裡什麼都沒有喔。';
  if(view==='arrival'){
    document.querySelector('#arrival h1').textContent=knocked?'噓……你回來啦。':'噓……小聲一點。';
    document.querySelector('#arrival p').textContent=planted?
      '我把靠窗的位子留給了你的星種。要不要一起看看，它今天有什麼變化？':
      '這裡是藏在黑洞後方的一座祕密基地。\n我是曦兒。在這裡，您珍藏的知識，將慢慢化為一株屬於自己的小生命。\n讓我們一起看看，這株星種會長成什麼模樣。';
    document.querySelector('#arrival a[href="#seed"]').textContent=planted?'探望我的星種':'開啟我的星種旅程';
    visited=true;
  }
}
