import assert from 'node:assert/strict'
import {day,blank,touch,elapsed,phase} from '../../secret-garden/care.js'
import {evolution} from '../../secret-garden/evolution.js'
const seed={bornAt:day,id:'01823100450000122233445566778899'}
const h=blank(), saved=Array.from({length:100},()=>({savedAt:0}))
const time=(age,items=[])=>elapsed(seed,h,items,day*(age+1))
for(let i=0;i<3;i++)for(let click=0;click<100;click++)assert.equal(touch(h,seed,i,day),!click)
assert.equal(time(0,saved).days,0)
assert.equal(time(.5).days,.5625)
assert.equal(time(1,saved).days,1.225)
assert.equal(time(7,[saved[0]]).credit,1/6)
assert.equal(time(21,saved).credit,2)
h.credit=time(21,saved).credit
assert.equal(time(22).credit,2)
for(let d=1;d<110;d++)for(let i=0;i<3;i++)assert(touch(h,seed,i,(d+1)*day))
assert.equal(time(110).days,125.75)
assert(h.visits.every(a=>a.length===1))
assert.equal(h.events.length,5)
assert.equal(phase(evolution(seed,null,day*40,39).growth),3)
console.log('PASS saturation, repeated input, time release, retention, 110 days, unattended bloom')
