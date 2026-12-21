/* Full Throttle Web — Canvas, audio, interfaz y entradas. */
(() => {
'use strict';
const {Race,MODELS,TRAFFIC,W,H,ROAD,LANE,PY,clamp}=FullThrottleEngine;
const $=id=>document.getElementById(id), canvas=$('track'), ctx=canvas.getContext('2d');
const scenes=['campo','desierto','ciudad','nocturno'], sceneNames=['CAMPO','DESIERTO','CIUDAD','NOCTURNO'];
const imgs={};
for(const name of [...MODELS.map(m=>m.image),...TRAFFIC.map(t=>t.image),...scenes.map(s=>'escenario_'+s)]){
  const img=new Image();img.src='assets/imagenes/'+name+'.png';imgs[name]=img;
}
let choice=0, race=new Race(choice), state='menu', best=loadBest(), previousBest=best, toastTime=0, last=performance.now(), menuScroll=0;
let soundOn=true, audioUnlocked=false;
const music={menu:new Audio('assets/musica/menu.mp3'),race:new Audio('assets/musica/infinito.mp3')};
for(const a of Object.values(music)){a.loop=true;a.volume=.28;a.preload='none';}
const sfx={};
for(const [type,name] of Object.entries({crash:'choque',coin:'moneda',shield:'escudo',near:'roce',alert:'alerta_carril',confirm:'confirmar',record:'record'})){
  sfx[type]=new Audio('assets/sonidos/'+name+'.wav');sfx[type].volume=.55;
}
function loadBest(){try{return Math.max(0,parseInt(localStorage.getItem('fullThrottleWebRecord'),10)||0);}catch{return 0;}}
function saveBest(){if(race.score>best){best=race.score;try{localStorage.setItem('fullThrottleWebRecord',String(best));}catch{}}}
function effect(type){if(!soundOn||!audioUnlocked||!sfx[type])return;try{sfx[type].currentTime=0;sfx[type].play().catch(()=>{});}catch{}}
function syncAudio(){
  const track=state==='menu'?'menu':state==='playing'?'race':null;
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
  if(e.code==='Enter'&&!['BUTTON','INPUT'].includes(document.activeElement.tagName)){if(state==='menu'||state==='finished')start();else if(state==='paused')togglePause();}
  if(e.code==='KeyR'&&state==='finished')start();
});
window.addEventListener('keyup',e=>{if(actionKeys[e.code]){held.delete(e.code);showPressed();}});
function changeState(s){
  state=s;clearInput();$('overlay').hidden=s==='playing';
  $('menu').hidden=s!=='menu';$('paused').hidden=s!=='paused';$('finished').hidden=s!=='finished';
  $('pause').disabled=!['playing','paused'].includes(s);$('pause').textContent=s==='paused'?'▶ Seguir':'Ⅱ Pausa';
  document.querySelectorAll('[data-action]').forEach(el=>{el.disabled=s!=='playing';});
  if(s!=='playing'){$('toast').hidden=true;$('roadAlert').hidden=true;}
  syncAudio();
}
function start(){
  unlockAudio();race=new Race(choice);previousBest=best;toastTime=0;$('toast').hidden=true;$('roadAlert').hidden=true;
  changeState('playing');effect('confirm');$('start').blur();$('retry').blur();updateHud();
}
function goMenu(){race=new Race(choice);menuScroll=0;changeState('menu');updateHud();}
function togglePause(){if(state==='playing')changeState('paused');else if(state==='paused'){changeState('playing');$('roadAlert').hidden=!race.narrowWarning;}}
$('start').onclick=start;$('retry').onclick=start;$('pause').onclick=togglePause;$('resume').onclick=togglePause;
document.querySelectorAll('.back-menu').forEach(b=>b.onclick=goMenu);
window.addEventListener('blur',()=>{if(state==='playing')changeState('paused');else clearInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')changeState('paused');});
function selectCar(step){
  choice=(choice+step+MODELS.length)%MODELS.length;const m=MODELS[choice];
  $('carImage').src='assets/imagenes/'+m.image+'.png';$('carImage').alt=m.name;$('carName').textContent=m.name;$('carStats').textContent=m.max+' km/h máx.';
  race=new Race(choice);updateHud();effect('confirm');
}
$('prevCar').onclick=()=>selectCar(-1);$('nextCar').onclick=()=>selectCar(1);
function updateHud(){
  $('score').textContent=race.score;$('speed').textContent=Math.round(race.kmh);$('record').textContent=best;
  const n=Math.ceil(race.nitro);$('nitroText').textContent=n+'%';$('nitroFill').style.width=n+'%';
  document.querySelector('.meter').setAttribute('aria-valuenow',String(n));$('scene').textContent=sceneNames[race.scene];
}
function finish(){
  saveBest();$('finalScore').textContent=race.score;$('finishLabel').textContent=best>previousBest?'¡NUEVO RÉCORD!':'FIN DE CARRERA';
  $('finalStats').textContent=race.passed+' adelantamientos · '+race.coins+' monedas · '+race.distance.toFixed(2)+' km';
  effect('crash');changeState('finished');if(best>previousBest)effect('record');updateHud();
}
function processEvents(){for(const e of race.drainEvents()){
  if(e.type==='crash'){finish();continue;}
  effect(e.type);
  if(e.text&&e.type!=='alert'){$('toast').textContent=e.text;$('toast').hidden=false;toastTime=1.6;}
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
  if(race.boost){ctx.save();ctx.globalAlpha=.85;for(const x of [-12,12]){const g=ctx.createLinearGradient(race.x,PY+32,race.x,PY+90);g.addColorStop(0,'#fff');g.addColorStop(.35,'#49dfff');g.addColorStop(1,'#168bff00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(race.x+x-6,PY+33);ctx.lineTo(race.x+x+6,PY+33);ctx.lineTo(race.x+x,PY+83+Math.random()*10);ctx.fill();}ctx.restore();}
  sprite(race.model.image,race.x,PY,48,82);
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
