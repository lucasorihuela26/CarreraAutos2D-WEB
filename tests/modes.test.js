const assert=require('node:assert/strict');
const {Race,MODES,GOAL,PY,laneX,MODELS}=require('../engine.js');
function clean(mode,model=0,rand=()=>.4,last=-1){
 const r=new Race(model,rand,mode,last);r.traffic=[];r.pickups=[];
 r.spawnTimer=r.coinTimer=r.shieldTimer=r.fuelTimer=r.spikeTimer=1e6;return r;
}
function advance(r,s,input={}){for(let i=0;i<Math.round(s*60)&&!r.ended;i++)r.update(1/60,input);}
assert.deepEqual(Object.keys(MODES),['infinite','police','rival','fuel']);
// Combustible: consumo según velocidad, nitro doble, bidones y motor agotado.
let r=clean('fuel');advance(r,10);assert.ok(Math.abs(r.fuel-97)<.01);
r=clean('fuel');r.kmh=240;advance(r,10);assert.ok(Math.abs(r.fuel-88)<.01);
let normal=clean('fuel');normal.kmh=260;advance(normal,1);r=clean('fuel');r.kmh=260;advance(r,1,{nitro:true});assert.ok(Math.abs(r.fuelUsed-2*normal.fuelUsed)<.01);
r.fuel=35;r.pickups.push({type:'fuel',lane:1,x:r.x,y:PY-5});advance(r,.05);assert.ok(r.fuel>59&&r.fuel<=60);assert.equal(r.fuelCans,1);
r=clean('fuel');r.fuel=10;r.fuelTimer=0;advance(r,.05);assert.ok(r.pickups.some(p=>p.type==='fuel'));assert.ok(r.drainEvents().some(e=>e.type==='fuelAlert'));
r=clean('fuel');r.fuel=.01;r.kmh=240;advance(r,3,{accelerate:true,nitro:true});assert.equal(r.result,'empty');assert.equal(r.kmh,0);assert.equal(r.ended,true);
// Persecución: objetivo, picos, choques, refuerzos, captura y escape.
r=clean('police');assert.equal(r.police.length,1);r.distance=1.51;advance(r,.05);assert.equal(r.police.length,2);r.distance=3.51;advance(r,.05);assert.equal(r.police.length,3);
r=clean('police');r.kmh=240;r.police[0].gap=10;r.police[0].x=r.x;advance(r,.05);assert.ok(r.police[0].health<100);assert.ok(!r.ended);
r=clean('police');r.kmh=200;r.pickups.push({type:'spikes',lane:1,x:r.x,y:PY-5});advance(r,.05);assert.ok(r.kmh<=100);advance(r,1,{accelerate:true});assert.ok(r.kmh<=100);
r=clean('police');r.time=21;r.capture=11.99;r.police[0].gap=18;r.police[0].x=r.x;advance(r,.1);assert.equal(r.result,'captured');
r=clean('police');r.kmh=260;r.distance=4.9999;advance(r,.05);assert.equal(r.result,'escape');assert.equal(r.distance,GOAL);
// IA: modelo rotativo, tráfico no eliminatorio, colisión lateral e instancia de meta.
r=clean('rival',0);assert.notEqual(r.rival.index,0);let last=r.rival.index;
r=clean('rival',0,()=>.4,last);assert.notEqual(r.rival.index,last);assert.notEqual(r.rival.index,0);
r.kmh=220;r.addTraffic(0,1,PY,60);advance(r,.05);assert.ok(!r.ended);assert.ok(r.kmh<220);
r=clean('rival');r.kmh=220;r.rival.x=r.x;r.rival.kmh=220;advance(r,.05);assert.ok(!r.ended);assert.ok(r.kmh<220);assert.ok(r.rival.kmh<240);
r=clean('rival');r.kmh=260;r.distance=4.999;r.rival.distance=4.9;advance(r,.05);assert.equal(r.result,'win');assert.ok(Math.abs(r.distance-GOAL)<1e-8);
r=clean('rival');r.kmh=60;r.rival.kmh=200;r.distance=4.8;r.rival.distance=4.999;advance(r,.05);assert.equal(r.result,'lose');assert.ok(Math.abs(r.rival.distance-GOAL)<1e-8);
r=clean('rival');advance(r,70,{accelerate:true});assert.ok(r.rival.distance>0);assert.ok(Number.isFinite(r.rival.x));
console.log('OK: combustible (6), persecución (6), IA (7) y cuatro modalidades.');
