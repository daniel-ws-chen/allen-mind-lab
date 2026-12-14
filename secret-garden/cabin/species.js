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
export function describe(tone,genes,colors,h){
 const [crown,petal,shape,spread,curl,arc,lean]=traits[tone]
 const themes=[...colors].sort((a,b)=>b.weight-a.weight||b.maturity-a.maturity)
 const lead=themes[0],care=h.counts
 const ending=care.some(Boolean)?['如雨潤物','靜養深根','向光而行'][care.indexOf(Math.max(...care))]:['自在生長','靜候花開'][genes[9]%2]
 const meaning=[gifts[tone],lead?wisdom[lead.key]:'在自己的時光裡',ending].join('，')+'。'
 return {tone:tones[tone],crown,petal,shape,spread,curl,arc,lean,meaning,accent:lead?.color,
  twist:(genes[8]/255-.5)*.36,width:[11,21,13,24,20][tone],frill:[.02,.04,.01,.12,.09][tone]}
}
