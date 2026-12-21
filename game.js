/* Full Throttle Web — Canvas, audio, interfaz y entradas. */
(() => {
'use strict';
const {Race,MODELS,MODES,GOAL,TRAFFIC,W,H,ROAD,LANE,PY,clamp}=FullThrottleEngine;
const $=id=>document.getElementById(id), canvas=$('track'), ctx=canvas.getContext('2d');
const scenes=['campo','desierto','ciudad','nocturno'], sceneNames=['CAMPO','DESIERTO','CIUDAD','NOCTURNO'];
const imgs={};
for(const name of [...MODELS.map(m=>m.image),...TRAFFIC.map(t=>t.image),...scenes.map(s=>'escenario_'+s),'patrullero','bidon']){
  const img=new Image();img.src='assets/imagenes/'+name+'.png';imgs[name]=img;
}
const memoryRecords={};let recordDirty=false,lastPersist=0,lastRival=-1;
let choice=0, mode='infinite', race=new Race(choice,Math.random,mode), state='menu', best=loadBest(mode), previousBest=best, toastTime=0, last=performance.now(), menuScroll=0;
let soundOn=true, audioUnlocked=false;
const music={menu:new Audio('assets/musica/menu.mp3'),infinite:new Audio('assets/musica/infinito.mp3'),fuel:new Audio('assets/musica/infinito.mp3'),police:new Audio('assets/musica/policia.mp3'),rival:new Audio('assets/musica/rival.mp3')};
for(const a of Object.values(music)){a.loop=true;a.volume=.28;a.preload='none';}
const sfx={};
for(const [type,name] of Object.entries({crash:'choque',coin:'moneda',shield:'escudo',near:'roce',alert:'alerta_carril',confirm:'confirmar',record:'record',impact:'choque',fuel:'recarga_fuel',fuelAlert:'alerta_fuel',siren:'sirena',explosion:'explosion'})){
  sfx[type]=new Audio('assets/sonidos/'+name+'.wav');sfx[type].volume=.55;
}
function recordKey(m){return m==='infinite'?'fullThrottleWebRecord':'fullThrottleWebRecord_'+m;}
function loadBest(m){if(Object.prototype.hasOwnProperty.call(memoryRecords,m))return memoryRecords[m];let value=0;try{value=Number(localStorage.getItem(recordKey(m)));}catch{}return memoryRecords[m]=Number.isFinite(value)&&value>=0?value:0;}
function formatTime(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t%1*10);}
function recordText(m,value){return m==='infinite'?Math.floor(value):m==='fuel'?value.toFixed(2)+' km':value>0?formatTime(value):'—';}
function saveBest(force=false){
  const kind=MODES[mode].record;
  const value=kind==='score'?race.score:kind==='distance'?race.distance:race.time;
  const eligible=kind!=='time'||race.result==='escape'||race.result==='win';
  if(eligible&&(kind==='time'?(best===0||value<best):value>best)){
    best=value;memoryRecords[mode]=value;recordDirty=true;
  }
  if(recordDirty&&(force||performance.now()-lastPersist>=1000)){
    try{localStorage.setItem(recordKey(mode),String(best));}catch{}
    recordDirty=false;lastPersist=performance.now();
  }
}
function effect(type){if(!soundOn||!audioUnlocked||!sfx[type])return;try{sfx[type].currentTime=0;sfx[type].play().catch(()=>{});}catch{}}
function syncAudio(){
  const track=state==='menu'?'menu':state==='playing'?mode:null;
  for(const [name,a] of Object.entries(music)){if(name!==track||!soundOn)a.pause();}
  if(soundOn&&audioUnlocked&&track)music[track].play().catch(()=>{});
}
function unlockAudio(){if(!audioUnlocked){audioUnlocked=true;syncAudio();}}
document.addEventListener('pointerdown',unlockAudio,{once:true});
document.addEventListener('keydown',unlockAudio,{once:true});
$('sound').onclick=()=>{unlockAudio();soundOn=!soundOn;$('sound').textContent='Sonido: '+(soundOn?'sí':'no');$('sound').setAttribute('aria-pressed',String(!soundOn));syncAudio();};
const held=new Set(), pointers=new Map();
const actionKeys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake',Space:'nitro'};
function actions(){const a={};for(const k of held)a[actionKeys[k]]=true;for(const v of pointers.values())a[v.action]=true;return a;}
function showPressed(){const a=actions();document.querySelectorAll('[data-action]').forEach(el=>el.classList.toggle('active',!!a[el.dataset.action]));}
function clearInput(){held.clear();pointers.clear();showPressed();}
document.querySelectorAll('[data-action]').forEach(el=>{
  el.addEventListener('pointerdown',e=>{if(state!=='playing')return;e.preventDefault();unlockAudio();pointers.set(e.pointerId,{action:el.dataset.action,el});try{el.setPointerCapture(e.pointerId);}catch{}showPressed();});
  const release=e=>{pointers.delete(e.pointerId);showPressed();};
  el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  el.addEventListener('contextmenu',e=>e.preventDefault());
});
window.addEventListener('keydown',e=>{
  if(actionKeys[e.code]&&state==='playing'){e.preventDefault();held.add(e.code);showPressed();return;}
  if(e.repeat)return;
  if(e.code==='KeyP'||e.code==='Escape'){if(state==='playing'||state==='paused'){e.preventDefault();togglePause();}}
  if(e.code==='Enter'&&!['BUTTON','INPUT','SELECT'].includes(document.activeElement.tagName)){if(state==='menu'||state==='finished')start();else if(state==='paused')togglePause();}
  if(e.code==='KeyR'&&state==='finished')start();
});
window.addEventListener('keyup',e=>{if(actionKeys[e.code]){held.delete(e.code);showPressed();}});
function changeState(s){
  state=s;clearInput();
  const objective=s!=='menu'&&mode!=='infinite';
  $('modeHud').hidden=!objective;$('app').classList.toggle('objective',objective);
  $('pausedMode').textContent=MODES[mode].name.toUpperCase();
  $('overlay').hidden=s==='playing';
  $('menu').hidden=s!=='menu';$('paused').hidden=s!=='paused';$('finished').hidden=s!=='finished';
  $('pause').disabled=!['playing','paused'].includes(s);$('pause').textContent=s==='paused'?'▶ Seguir':'Ⅱ Pausa';
  document.querySelectorAll('[data-action]').forEach(el=>{el.disabled=s!=='playing';});
  if(s!=='playing'){$('toast').hidden=true;$('roadAlert').hidden=true;}
  syncAudio();
}
function start(){
  unlockAudio();race=new Race(choice,Math.random,mode,lastRival);if(race.rival)lastRival=race.rival.index;best=loadBest(mode);previousBest=best;toastTime=0;$('toast').hidden=true;$('roadAlert').hidden=true;
  changeState('playing');effect('confirm');if(mode==='police')effect('siren');$('start').blur();$('retry').blur();updateHud();
}
function goMenu(){saveBest(true);race=new Race(choice,Math.random,mode);menuScroll=0;changeState('menu');updateHud();}
function togglePause(){if(state==='playing')changeState('paused');else if(state==='paused'){changeState('playing');$('roadAlert').hidden=!race.narrowWarning;}}
$('start').onclick=start;$('retry').onclick=start;$('pause').onclick=togglePause;$('resume').onclick=togglePause;
document.querySelectorAll('.back-menu').forEach(b=>b.onclick=goMenu);
window.addEventListener('blur',()=>{if(state==='playing'){saveBest(true);changeState('paused');}else clearInput();});
window.addEventListener('pagehide',()=>{if(state!=='menu')saveBest(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')changeState('paused');});
function selectCar(step){
  choice=(choice+step+MODELS.length)%MODELS.length;const m=MODELS[choice];
  $('carImage').src='assets/imagenes/'+m.image+'.png';$('carImage').alt=m.name;$('carName').textContent=m.name;$('carStats').textContent=m.max+' km/h máx.';
  race=new Race(choice,Math.random,mode);updateHud();effect('confirm');
}
$('prevCar').onclick=()=>selectCar(-1);$('nextCar').onclick=()=>selectCar(1);
$('modeSelect').onchange=()=>{
  const selected=$('modeSelect').value;
  if(!Object.prototype.hasOwnProperty.call(MODES,selected))return;
  mode=selected;best=loadBest(mode);previousBest=best;
  $('modeDescription').textContent=MODES[mode].description;
  race=new Race(choice,Math.random,mode);updateHud();effect('confirm');
};
function setMeter(label,value,bar,fill,title,text,percent,color){
  $(label).textContent=title;$(value).textContent=text;
  const p=clamp(percent,0,100);$(fill).style.width=p+'%';$(fill).style.background=color;
  $(bar).setAttribute('aria-label',title);$(bar).setAttribute('aria-valuenow',String(Math.round(p)));
}
function updateObjective(){
  $('extraObjective').hidden=mode==='fuel';
  if(mode==='fuel'){
    const fuel=Math.ceil(race.fuel);
    setMeter('objectiveLabel','objectiveValue','objectiveBar','objectiveFill','COMBUSTIBLE',fuel+'%',fuel,fuel<=15?'#ff5959':fuel<=30?'#ffc950':'#68cf99');
    $('modeInfo').textContent=race.distance.toFixed(2)+' km · ⛽ '+race.fuelCans+(fuel===0?' · MOTOR AGOTADO':'');
  }else if(mode==='police'){
    setMeter('objectiveLabel','objectiveValue','objectiveBar','objectiveFill','ESCAPE',race.distance.toFixed(2)+' / 5 km',race.distance/GOAL*100,'#68cf99');
    setMeter('extraLabel','extraValue','extraBar','extraFill','CAPTURA',Math.ceil(race.capture/12*100)+'%',race.capture/12*100,'#f45d5d');
    $('modeInfo').textContent=race.police.filter(p=>p.health>0).length+' patrullero(s)';
  }else if(mode==='rival'){
    setMeter('objectiveLabel','objectiveValue','objectiveBar','objectiveFill','VOS',race.distance.toFixed(2)+' / 5 km',race.distance/GOAL*100,'#68cf99');
    setMeter('extraLabel','extraValue','extraBar','extraFill','IA',race.rival.distance.toFixed(2)+' / 5 km',race.rival.distance/GOAL*100,'#e8bc44');
    $('modeInfo').textContent=(race.distance>=race.rival.distance?'1.º / 2':'2.º / 2')+' · '+race.rival.model.name;
  }
}
function updateHud(){
  $('score').textContent=race.score;$('speed').textContent=Math.round(race.kmh);$('recordLabel').textContent=MODES[mode].record==='time'?'MEJOR TIEMPO':'RÉCORD';$('record').textContent=recordText(mode,best);
  const n=Math.ceil(race.nitro);$('nitroText').textContent=n+'%';$('nitroFill').style.width=n+'%';
  document.querySelector('.meter').setAttribute('aria-valuenow',String(n));$('scene').textContent=sceneNames[race.scene];if(mode!=='infinite')updateObjective();
}
function finish(){
  saveBest(true);
  const result=race.result;
  const titles={crash:'¡Choque!',empty:'Sin combustible',captured:'¡Capturado!',escape:'¡Escapaste!',win:'¡Victoria!',lose:'Derrota'};
  const kind=MODES[mode].record;
  const record=kind==='time'?best>0&&(previousBest===0||best<previousBest):best>previousBest;
  $('finishTitle').textContent=titles[result]||'Fin de carrera';$('finishLabel').textContent=record?'¡NUEVO RÉCORD!':'FIN DE CARRERA';
  $('resultLabel').textContent=kind==='score'?'PUNTOS FINALES':kind==='distance'?'DISTANCIA':'TIEMPO';
  $('finalScore').textContent=kind==='score'?race.score:kind==='distance'?race.distance.toFixed(2)+' km':formatTime(race.time);
  $('finalStats').textContent=mode==='fuel'?race.fuelCans+' bidones · '+Math.round(race.fuelUsed)+'% consumido · '+race.score+' pts':mode==='rival'?'Vos: '+race.distance.toFixed(2)+' km · IA: '+race.rival.distance.toFixed(2)+' km':race.passed+' adelantamientos · '+race.coins+' monedas · '+race.distance.toFixed(2)+' km';
  if(result==='crash'||result==='captured')effect('crash');else effect('confirm');
  changeState('finished');if(record)effect('record');updateHud();
}
function processEvents(){for(const e of race.drainEvents()){
  if(e.type==='finish'){finish();continue;}
  effect(e.type);
  if(e.text&&e.type!=='alert'&&state==='playing'){$('toast').textContent=e.text;$('toast').hidden=false;toastTime=1.6;}
}}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function sprite(name,x,y,w,h){
  const im=imgs[name];if(im&&im.complete&&im.naturalWidth){ctx.drawImage(im,x-w/2,y-h/2,w,h);return;}
  rect(x-w/2,y-h/2,w,h,'#c25c31');rect(x-w/2+7,y-h/4,w-14,h/4,'#141d25');
}
function drawRoad(){
  const scroll=state==='menu'?menuScroll:race.scroll;
  const im=imgs['escenario_'+scenes[race.scene]], tile=180, shift=scroll%tile;
  rect(0,0,W,H,['#34683f','#b2874b','#434d5c','#192435'][race.scene]);
  if(im&&im.complete&&im.naturalWidth){
    for(let y=shift-tile;y<H;y+=tile){
      ctx.drawImage(im,0,0,95,400,0,y,ROAD,tile);
      ctx.drawImage(im,305,0,95,400,ROAD+LANE*4,y,W-ROAD-LANE*4,tile);
    }
  }
  rect(ROAD,0,LANE*4,H,race.scene===3?'#202735':'#343c45');
  const right=ROAD+LANE*race.lanes;
  rect(ROAD,0,4,H,'#ede8d1');rect(right-4,0,4,H,'#ede8d1');
  const dash=scroll%94;
  for(let l=1;l<race.lanes;l++){const x=ROAD+LANE*l;for(let y=dash-94;y<H;y+=94)rect(x-2,y,4,48,'#d6d9dc');}
  if(race.lanes===3){
    rect(right,0,LANE,H,'#252a30');ctx.save();ctx.beginPath();ctx.rect(right,0,LANE,H);ctx.clip();
    ctx.strokeStyle='#e6ad37';ctx.lineWidth=10;for(let y=dash-140;y<H+150;y+=65){ctx.beginPath();ctx.moveTo(right,y);ctx.lineTo(right+LANE,y-100);ctx.stroke();}ctx.restore();
    rect(right,0,5,H,'#ffcb53');
  }
}
function drawPickup(p){
  if(p.type==='fuel'){sprite('bidon',p.x,p.y,35,42);return;}
  if(p.type==='spikes'){
    rect(p.x-43,p.y-8,86,17,'#ad3a32');rect(p.x-43,p.y+5,86,5,'#f4c95f');
    ctx.fillStyle='#e1e7ee';for(let i=-39;i<41;i+=10){ctx.beginPath();ctx.moveTo(p.x+i-4,p.y+4);ctx.lineTo(p.x+i,p.y-13);ctx.lineTo(p.x+i+4,p.y+4);ctx.fill();}return;
  }
  ctx.save();ctx.translate(p.x,p.y);ctx.shadowBlur=12;ctx.shadowColor=p.type==='coin'?'#ffd66b':'#4ce9ff';
  if(p.type==='coin'){
    ctx.fillStyle='#e9b639';ctx.strokeStyle='#fff2a6';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;ctx.fillStyle='#74531a';ctx.font='bold 14px Roboto, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.value,0,1);
  }else{
    ctx.fillStyle='#158cae';ctx.strokeStyle='#a7f6ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(17,-10);ctx.lineTo(13,10);ctx.lineTo(0,19);ctx.lineTo(-13,10);ctx.lineTo(-17,-10);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;ctx.fillStyle='white';ctx.font='bold 18px Roboto, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',0,0);
  }ctx.restore();
}
function draw(){
  ctx.clearRect(0,0,W,H);drawRoad();
  for(const p of race.pickups)drawPickup(p);
  for(const e of race.traffic)sprite(e.image,e.x,e.y,e.w,e.h);
  if(state!=='menu'&&(mode==='police'||mode==='rival')){
    const distanceToGoal=GOAL-race.distance,y=PY-distanceToGoal*7380;
    if(y>-20&&y<H+20){for(let row=0;row<2;row++)for(let col=0;col<race.lanes*8;col++)rect(ROAD+col*LANE/8,y+row*13,LANE/8,13,(row+col)%2?'#111':'#eee');}
    if(mode==='rival'){
      const r=race.rival, ry=race.rivalY;
      if(ry>-60&&ry<H+60){sprite(r.model.image,r.x,ry,48,82);ctx.fillStyle='#ffdb75';ctx.font='bold 12px Roboto';ctx.textAlign='center';ctx.fillText('RIVAL',r.x,ry-48);}
    }else for(const p of race.police){
      if(p.health<=0)continue;
      const py=PY+p.gap;
      if(py<-60||py>H+60)continue;
      sprite('patrullero',p.x,py,48,82);
      rect(p.x-23,py-50,46,4,'#18232c');rect(p.x-23,py-50,46*p.health/100,4,'#f6d453');
      ctx.save();ctx.globalAlpha=.75;rect(p.x-13,py-4,12,6,Math.floor(race.time*9)%2?'#ff355c':'#2488ff');rect(p.x+1,py-4,12,6,Math.floor(race.time*9)%2?'#2488ff':'#ff355c');ctx.restore();
    }
  }
  if(race.boost){ctx.save();ctx.globalAlpha=.85;for(const x of [-12,12]){const g=ctx.createLinearGradient(race.x,PY+32,race.x,PY+90);g.addColorStop(0,'#fff');g.addColorStop(.35,'#49dfff');g.addColorStop(1,'#168bff00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(race.x+x-6,PY+33);ctx.lineTo(race.x+x+6,PY+33);ctx.lineTo(race.x+x,PY+83+Math.random()*10);ctx.fill();}ctx.restore();}
  sprite(race.model.image,race.x,PY,48,82);
  if(race.impact>0){ctx.save();ctx.globalAlpha=race.impact*.8;rect(0,0,W,H,'#ff6a55');ctx.restore();}
  if(race.shield>0){ctx.save();ctx.strokeStyle='#57e7ff';ctx.lineWidth=3;ctx.shadowBlur=13;ctx.shadowColor='#3fc9fe';ctx.beginPath();ctx.ellipse(race.x,PY,31,50,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
}
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(state==='menu')menuScroll+=70*dt;
  if(state==='playing'){
    race.update(dt,actions());saveBest();processEvents();updateHud();
    if(state==='playing'){$('roadAlert').hidden=!race.narrowWarning;toastTime-=dt;if(toastTime<=0)$('toast').hidden=true;}
  }
  draw();requestAnimationFrame(frame);
}
changeState('menu');updateHud();requestAnimationFrame(frame);
})();
