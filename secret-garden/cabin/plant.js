// Local units: water surface (0,0), foot +132, blossom tip above -260.
const TAU=Math.PI*2,{sin,cos,PI,pow}=Math
function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function oval(c,x,y,a,b,fill,edge,w=1){
 c.beginPath();c.ellipse(x,y,a,b,0,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function glow(c,x,y,r,color,k=1){
 const g=stops(c.createRadialGradient(x,y,0,x,y,r),[color,color+'50',color+'00'])
 c.save();c.globalAlpha*=k;oval(c,x,y,r,r,g);c.restore()
}
function line(c,pts,color,w=1){
 c.beginPath();c.moveTo(...pts[0]);for(let p of pts.slice(1))c.lineTo(...p)
 c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function jewel(c,x,y,r,color){
 glow(c,x,y,4*r,color,.55)
 oval(c,x,y,r,r,stops(c.createRadialGradient(x-r*.35,y-r*.48,0,x,y,r),['#ffffee',color,'#28617c']), '#fff8cb',.65)
}
// One tapered, curling lamina. u follows the rib and v spans either side.
function blade(c,x,y,angle,L,B,curl,petal,pulse,phase,style={}){
 c.save();c.translate(x,y);c.rotate(angle)
 function at(u,v){
  const b=B*pow(Math.max(0,sin(PI*u)),petal?style.petal??.65:style.shape??.9)*(petal?.58+u:.75+u*.53)
  return [curl*sin(u*PI*.82)+v*b*(1+(style.frill??.04)*sin(phase+u*19)), -L*u+v*b*.23*sin(u*4+phase)]
 }
 const grad=stops(c.createLinearGradient(0,0,0,-L),petal?
 ['#eea057ce',style.base||'#ff9da9dc',style.tip||'#f9c6f4c9','#fff8dfef']:['#145554d9','#138b8bcc','#63ebc4b0','#d6ffe394'])
 for(const side of [1,-1]){
  const points=[]
  for(let i=0;i<=36;i++)points.push(at(i/36,side))
  for(let i=35;i>=0;i--)points.push(at(i/36,0))
  line(c,points,petal?'#fff3d8bf':'#b0ffecaa',.85)
  c.fillStyle=grad;c.fill()
  if(side===1){c.fillStyle=petal?'#fff9ff42':'#07154246';c.fill()}
  for(let i=1;i<(style.veins??13);i++){
   const u=i/((style.veins??13)+1),a=petal?.05:u*.83
   const pts=[]
   for(let j=0;j<=9;j++){
    const k=j/9
    pts.push(at(a+(petal?.92-a:.22)*k,side*(petal?u:.96)*pow(k,1.5)))
   }
   line(c,pts,petal?'#fffada65':'#d7ffe570',.55)
   if(i%3===0){let [X,Y]=at(u,side*.8);oval(c,X,Y,.9,.9,'#ffffd9cc')}
  }
 }
 const rib=Array.from({length:29},(_,i)=>at(i/28,0))
 line(c,rib,petal?'#fff9ebce':'#b5ffea',1.1)
 if(style.color){c.save();c.globalAlpha=.52+.48*style.maturity;line(c,rib,style.color,2.5);c.restore()}
 if(pulse>0){c.globalAlpha=pulse;line(c,rib,'#fff68a',2);const [X,Y]=at(.64,0);glow(c,X,Y,B*1.5,'#ffd15d',.65)}
 c.restore()
}
function vessel(c,t,stage,feed,water,spec){
 const metal=stops(c.createLinearGradient(-125,0,125,0),['#79512c','#ffe4a4','#97623a','#eab874','#fff6c9','#956328','#feebad'])
 oval(c,0,125,148,18,'#0008')
 oval(c,0,127,87,14,'#312323',metal,4)
 oval(c,0,122,88,14,'#10464b',metal,2)
 const q=new Path2D('M-119 -13 C-150 29 -134 96 -74 122 Q0 142 74 122 C134 96 150 29 119 -13 Z')
 const glass=stops(c.createLinearGradient(-137,0,137,0),['#99f1ffbb','#47859b73','#11395791','#061f34d6','#084154ab','#73d2ea66','#b5f7ffbb'])
 c.fillStyle=glass;c.fill(q);c.strokeStyle='#a9f2ffca';c.lineWidth=1.8;c.stroke(q)
 c.save();c.clip(q)
 glow(c,0,74,117,'#0ad6bf',.35+feed*.4)
 for(let i=0;i<72;i++){
  let x=122*sin(i*32.7),y=112-((i*27.7+t*(2+i%6))%110)
  oval(c,x,y,.6+i%3*.42,.6+i%3*.42,null,'#c2fff994',.7)
 }
 for(let i=0;i<6+stage*4+spec.extra;i++){
  const len=49+54*(.5+.5*cos(i*21)),dx=sin(i*37+spec.twist)*spec.spread
  const root=u=>[dx*pow(u,.8)+sin(i+u*(6+spec.curl*.55)+t*.3)*u*spec.curl,4+len*u]
  const pts=Array.from({length:36},(_,j)=>root(j/35))
  line(c,pts,'#61f2d744',4);line(c,pts,i%3?'#a1fff2c9':'#ffdeb4ce',1.1)
  for(let j=2;j<8+(spec.rootBranches??0);j++){
   const [X,Y]=root(j/(10+(spec.rootBranches??0)))
   line(c,[[X,Y],[X+sin(i+j)*9,Y+7],[X+cos(j)*11,Y+17]],'#c4fff498',.65)
  }
  const [X,Y]=root((i*.61+t*(.13+feed*.6))%1)
  jewel(c,X,Y,1.1+feed*1.8,feed>.1?'#ffd04c':'#92fff8')
 }
 c.restore()
 oval(c,0,0,125,21,'#3cd8c334','#abf4ffbe')
 oval(c,0,-13,120,21,'#b6fdff0d',metal,3)
 oval(c,0,-11,116,18,null,'#fff6c9a1',1)
 for(let s of [-1,1]){
  c.beginPath();c.moveTo(s*120,1);c.bezierCurveTo(s*134,33,s*116,77,s*90,95)
  c.strokeStyle='#dcffffa6';c.lineWidth=2;c.stroke()
  for(let i=0;i<8;i++)oval(c,s*(113-i*2),39+i*5,1,1,'#ffe4a3')
 }
 if(water)for(let j=0;j<3;j++){
  const u=(t*1.1+j/3)%1
  oval(c,0,1,120*u,19*u,null,'rgba(197,248,255,'+water*(1-u)+')',1.8)
 }
}
export const lunar={stem:181,leaf:[[-1,17,1.18,138,27,19],[1,18,1.22,137,28,20],[1,53,.98,121,25,24],[-1,47,.96,122,26,29],[-1,95,.67,87,18,19],[1,104,.79,85,15,17]]}
function plant(c,t,stage,water=0,feed=0,sun=0,spec=lunar){
 const breath=.5+.5*sin(t*1.6),sway=sin(t*.94)*4+sun*8
 const height=[0,75*(spec.stemScale??1),160*(spec.stemScale??1),spec.stem][stage]
 const stem=u=>[sin(u*TAU)*spec.arc+u*(sway+spec.lean),-height*u]
 glow(c,0,-70,195,'#18d2bf',.12+.06*breath+feed*.2)
 vessel(c,t,stage,feed,water,spec)
 if(height){
  let pts=Array.from({length:60},(_,i)=>stem(i/59))
  line(c,pts,'#1b6852',6);line(c,pts,'#7ffdd5',3);line(c,pts,'#fff7bd',.9)
 }
 for(let i=0;i<[0,4,5,6][stage];i++){
  const [side,h,a,l,b,d]=spec.leaf[i], [x,y]=stem(stage===1&&i>1?1:Math.min(.88,h/height))
  const k=(stage===1?.68:1)*(i===[0,3,4,5][stage]?.65+.35*spec.detail:1)
  blade(c,x,y,side*(a+spec.lean*.008+.045*sin(t*1.25+i)+water*.09-sun*.16),l*k*(1+.07*water),b*k*(1.2-spec.shape*.26)*(1+water*.25),side*d,false,feed,i,{...spec,...spec.colors[i%spec.colors.length]})
 }
 glow(c,0,0,43,'#ffe88c',.5+breath*.38)
 jewel(c,0,-4,stage?10:20,'#ffe497')
 if(!stage)for(let s of [-1,1])blade(c,0,6,s*.56,41,8+spec.width*.18,s*(7+spec.lean*.22),false,feed,1,{...spec,...spec.colors[0]})
 if(stage<2)return
 const [X,Y]=stem(1)
 c.save();c.translate(X,Y);c.rotate(sway*.009)
 const bloom=stage===3,open=bloom?spec.open:0
 glow(c,0,-12,bloom?101:56,'#ffb7c5',.35+.16*breath)
 for(let layer=0;layer<3;layer++){
  const n=spec.crown[layer]
  for(let i=0;i<n;i++){
   const spread=((i/(n-1))-.5)
   const angle=spread*(1.05-.21*layer)*(1-open)+open*((i>n/2?i-n:i)*TAU/n+layer*.39+spec.twist)
   let len=(1-open)*(41+10*spec.detail-layer*5)+open*(71-15*layer+sin(i*15)*4)
   if(bloom)len*=1-.27*pow(sin(angle),2)-.43*Math.max(0,-cos(angle))
   blade(c,0,0,angle+.03*sin(i+t),len*(1+.027*breath),11+(spec.width-layer-11)*open,6*sin(i*7),true,0,i,layer===1&&spec.accent?{...spec,tip:spec.accent+Math.round(60+125*(spec.accentStrength??0)).toString(16).padStart(2,"0")}:spec)
  }
 }
 if(open>.4){
  c.globalAlpha=Math.min(1,(open-.4)*2)
  for(let i=0;i<29;i++){
   const a=i*2.4,r=6+i%11,x=r*cos(a),y=r*sin(a)*.72-3
   line(c,[[0,1],[x,y]],'#ffc661');jewel(c,x,y,1.25,'#ffca66')
  }
  glow(c,0,-3,27,'#fff194',.78)
 }
 c.restore()
}

export {TAU,sin,cos,PI,pow,stops,oval,glow,line,jewel,plant}
