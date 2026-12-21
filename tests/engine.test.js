const assert=require('node:assert/strict');
const {Race,MODELS,PY,ROAD,LANE,laneX}=require('../engine.js');
const clean=(m=0)=>{let r=new Race(m,()=>.4);r.traffic=[];r.pickups=[];r.spawnTimer=r.coinTimer=r.shieldTimer=1e6;return r;};
function advance(r,seconds,input={}){for(let i=0;i<Math.round(seconds*60);i++)r.update(1/60,input);}
let r=clean();assert.equal(r.kmh,60);assert.equal(r.nitro,50);
advance(r,8,{accelerate:true});assert.equal(r.kmh,260);
advance(r,1,{nitro:true});assert.ok(r.kmh>260);assert.ok(Math.abs(r.nitro-30)<.01);
advance(r,2,{brake:true});assert.ok(r.kmh<260);
advance(r,6,{left:true});assert.equal(r.x,ROAD+26);
advance(r,6,{right:true});assert.equal(r.x,ROAD+4*LANE-26);
for(let m=0;m<4;m++){r=clean(m);advance(r,8,{accelerate:true});assert.equal(r.kmh,MODELS[m].max);}
r=clean();r.kmh=200;r.addTraffic(0,0,PY-100,80);advance(r,2);assert.equal(r.score,10);assert.equal(r.passed,1);assert.ok(r.nitro>50);
r=clean();r.kmh=200;r.x=laneX(0)+60;r.addTraffic(0,0,PY-60,80);advance(r,1);assert.equal(r.score,60);assert.equal(r.near,1);
r=clean();r.pickups.push({type:'coin',lane:1,x:r.x,y:PY-10,value:20});advance(r,.05);assert.equal(r.score,20);assert.equal(r.coins,1);assert.equal(r.nitro,55);
r=clean();r.pickups.push({type:'shield',lane:1,x:r.x,y:PY-5});advance(r,.05);assert.ok(r.shield>9);r.addTraffic(0,1,PY,60);advance(r,.05);assert.equal(r.shield,0);assert.equal(r.ended,false);r.addTraffic(0,1,PY,60);advance(r,.05);assert.equal(r.ended,true);
r=clean();advance(r,23.1);assert.equal(r.narrowWarning,true);advance(r,3);assert.equal(r.lanes,3);advance(r,11);assert.equal(r.lanes,4);
r=clean();r.update(NaN,{accelerate:true});assert.equal(r.kmh,60);
console.log('OK: velocidad, modelos, dirección, nitro, adelantamientos, roce, monedas, escudo, choque y carriles.');
