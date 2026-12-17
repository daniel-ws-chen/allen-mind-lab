// Crown counts, petal taper, blade taper, root spread, root curl, stem arc and leaning.
const traits=[
 [[13,10,6],1.25,.72,79,5,6,0],
 [[6,5,3],.7,1.42,56,14,14,-16],
 [[8,8,4],1.6,1.12,95,3,4,11],
 [[5,5,5],.49,.58,67,19,-12,20],
 [[10,8,7],.42,.48,86,10,-7,-9]
]
const tones=['琥珀','青玉','冰藍','紫晶','玫瑰']
const gifts=['拾一捧暖陽','守一片新綠','聽潮汐低語','讓夜色釀光','把溫柔留住']
const wisdom={ot:'在日常裡扎根',pbs:'在理解裡相伴',management:'為同行的人引路',education:'陪好奇心發芽',ai:'向未知探身',mind:'聽見自己的心',notes:'把日子寫成詩','captains-log':'循星光遠航'}
// Each theme influences shape, in a bounded mixture. The values are artistic
// choices, not an assessment of the reader or a hierarchy of knowledge.
const forms={
 ot:[.24,-.13,.13,.06,.05,.04],
 pbs:[.18,.16,.06,.10,.08,-.05],
 management:[-.12,-.12,.17,-.06,-.09,.12],
 education:[.15,.06,-.05,.13,.12,.14],
 ai:[-.18,-.16,-.08,.22,.17,.11],
 mind:[.04,.12,.12,.18,-.06,-.10],
 notes:[.14,.20,.02,.15,-.12,.06],
 'captains-log':[-.06,-.05,.06,.10,.20,.18]
}
const observations={
 ot:'葉片較舒展，枝系漸漸開闊',
 pbs:'葉片較圓潤，花瓣漸漸柔和',
 management:'枝幹漸漸挺立，根系向外延展',
 education:'枝葉漸漸向上舒展，花瓣輕盈',
 ai:'葉片較修長，花瓣帶有細微褶皺',
 mind:'根系漸漸舒展，花瓣帶有柔和曲線',
 notes:'花瓣漸漸圓潤，帶有柔和弧度',
 'captains-log':'枝幹向光舒展，花瓣帶有流動的弧線'
}
const clamp=x=>Math.min(1,Math.max(0,x))
const DAY=86400000
export function describe(tone,genes,colors,h,now=Date.now()){
 const [crown,petal,shape,spread,curl,arc,lean]=traits[tone]
 const themes=colors.filter(a=>forms[a.key]).map(a=>({...a,settled:a.weight*clamp(a.maturity)}))
  .sort((a,b)=>b.settled-a.settled||a.key.localeCompare(b.key))
 const sum=themes.reduce((a,b)=>a+b.settled,0)
 const [leafWidth,petalWidth,rootSpread,frillShift,twistShift,stemShift]=Array.from({length:6},(_,i)=>
  themes.reduce((a,t)=>a+t.settled*forms[t.key][i],0)/(sum+1.5))
 // Count only the portion of each once-per-cycle action that has settled.
 const care=h.counts.map((n,i)=>Math.max(0,n-(h.visits?.[i]||[]).reduce((a,t)=>a+1-clamp((now-t)/DAY),0)))
 const [water,feed,sun]=care.map(n=>n/(n+12))
 const lead=themes[0]?.settled>0?themes[0]:null
 const ending=care.some(n=>n>=1)?['如雨潤物','靜養深根','向光而行'][care.indexOf(Math.max(...care))]:['自在生長','靜候花開'][genes[9]%2]

 const meaning=[gifts[tone],lead?wisdom[lead.key]:'在自己的時光裡',ending].join('，')+'。'
 const companion=['葉片漸漸舒展','根鬚漸漸豐富','枝幹漸漸向光'][care.indexOf(Math.max(...care))]
 const observation=lead&&sum>.15?'珍藏中的「'+lead.label+'」逐漸映入生命，'+observations[lead.key]+'。':
  '星種保留初遇時的生命樣貌，珍藏的知識會慢慢融入其中。'
 return {tone:tones[tone],crown,petal:petal*(1-petalWidth*.65),shape:shape*(1-leafWidth*.45),
  spread:Math.min(108,spread*(1+rootSpread+feed*.12)),curl:curl*(1+frillShift*.8),arc:arc*(1+stemShift),
  lean:lean*(1-sun*.25),meaning,accent:lead?.color,accentStrength:lead?lead.settled/(sum+1.5):0,
  twist:(genes[8]/255-.5)*.36+twistShift*.65,width:[11,21,13,24,20][tone]*(1+petalWidth),
  frill:[.02,.04,.01,.12,.09][tone]+frillShift*.5,
  leafScale:1+leafWidth+water*.14,leafLength:1+leafWidth*.25+water*.08,
  rootBranches:Math.floor(feed*3),stemScale:1+stemShift+sun*.10,
  observation:observation+(Math.max(...care)>=3?' 多次陪伴後，'+companion+'。':'')
 }
}
