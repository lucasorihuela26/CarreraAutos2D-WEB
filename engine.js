/* Full Throttle Web — lógica independiente del navegador. */
(function (root) {
  'use strict';
  const W = 520, H = 600, ROAD = 56, LANE = 102, PY = 487;
  const MODELS = [
    {name:'Monoplaza', image:'garaje_rojo', max:260, accel:70, handling:3.5},
    {name:'Deportivo azul', image:'garaje_azul', max:200, accel:63, handling:3.5},
    {name:'Deportivo amarillo', image:'garaje_amarillo', max:220, accel:88, handling:3},
    {name:'Muscle negro', image:'garaje_negro', max:240, accel:81, handling:2.5}
  ];
  const TRAFFIC = [
    {image:'auto_azul', min:90, max:150, w:53, h:85, bonus:50},
    {image:'auto_amarillo', min:140, max:190, w:53, h:85, bonus:50},
    {image:'auto_verde', min:90, max:150, w:53, h:85, bonus:50},
    {image:'camioneta', min:80, max:120, w:54, h:91, bonus:75},
    {image:'camion', min:60, max:90, w:58, h:112, bonus:100}
  ];
  const MODES = {
    infinite:{name:'Infinito', description:'Esquivá el tráfico y superá tu récord.', record:'score'},
    police:{name:'Persecución policial', description:'Escapá de los patrulleros hasta completar 5 km.', record:'time'},
    rival:{name:'Carrera contra IA', description:'Llegá antes que tu rival a la meta de 5 km.', record:'time'},
    fuel:{name:'Combustible', description:'Recogé bidones y recorré la mayor distancia.', record:'distance'}
  };
  const GOAL=5;
  const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
  const laneX = lane=>ROAD+LANE*(lane+.5);
  class Race {
    constructor(model=0, random=Math.random, mode='infinite', previousRival=-1) {
      this.random=random;
      this.reset(model,mode,previousRival);
    }
    reset(model=0, mode=this.mode||'infinite', previousRival=-1) {
      this.mode=Object.prototype.hasOwnProperty.call(MODES,mode)?mode:'infinite';
      this.result=null; this.impact=0; this.fuel=100; this.fuelUsed=0; this.fuelCans=0; this.fuelTimer=12; this.fuelAlert=false;
      this.capture=0; this.police=[]; this.spikeTimer=18; this.spikePenalty=0; this.spikeLimit=60;
      this.rival=null;
      if(this.mode==='rival'){
        const choices=MODELS.map((m,i)=>i).filter(i=>i!==model&&i!==previousRival);
        const index=choices[Math.floor(this.random()*choices.length)];
        this.rival={model:MODELS[index],index,x:laneX(2),lane:2,kmh:60,distance:0,cooldown:0,recovery:0,impulse:0};
      }
      if(this.mode==='police')this.addPolice(0);
      this.model=MODELS[model] || MODELS[0]; this.x=laneX(1);
      this.kmh=60; this.nitro=50; this.boost=false; this.score=0; this.passed=0; this.coins=0;
      this.near=0; this.combo=0; this.comboTime=0; this.shield=0; this.time=0; this.distance=0; this.scroll=0;
      this.traffic=[]; this.pickups=[]; this.events=[]; this.ended=false;
      this.lanes=4; this.narrowWarning=false; this.nextNarrow=26; this.narrowEnd=Infinity;
      this.spawnTimer=.8; this.coinTimer=4; this.shieldTimer=13;
      this.addTraffic(4,2,75,63);
      this.addTraffic(0,0,-80,97);
    }
    end(result) {
      if(this.ended)return;
      this.ended=true;this.boost=false;this.result=result;this.event('finish',result);
    }
    addPolice(i){
      this.police.push({x:laneX(i===0?1:i===1?0:3),gap:i===0?145:230,health:100,cooldown:0,impulse:0,respawn:0});
    }
    get minX(){return ROAD+26;}
    get maxX(){return ROAD+LANE*this.lanes-26;}
    get rivalY(){return this.rival?PY-(this.rival.distance-this.distance)*7380:PY;}
    fuelRate(){return (this.kmh<=80?.3:this.kmh<=150?.6:this.kmh<=200?.9:1.2)*(this.boost?2:1);}
    updatePolice(dt){
      const target=this.distance>=3.5?3:this.distance>=1.5?2:1;
      while(this.police.length<target){this.addPolice(this.police.length);this.event('siren','¡REFUERZOS POLICIALES!');}
      let near=false;
      this.police.forEach((p,i)=>{
        if(p.health<=0){p.respawn-=dt;if(p.respawn>0)return;p.health=100;p.gap=220;p.x=laneX(Math.min(this.lanes-1,i));p.cooldown=1;p.impulse=0;this.event('siren','PATRULLERO DE REFUERZO');}
        p.cooldown=Math.max(0,p.cooldown-dt);
        const phase=(this.time+i*4)%16, side=i===1?-1:i===2?1:this.x>W/2?-1:1;
        const desiredGap=phase<5?108:phase<12?(i===0?18:32):-95;
        const desiredX=clamp(this.x+(phase<5?0:side*35),this.minX,this.maxX);
        const approach=Math.max(30,(310+i*8-this.kmh)*.6);
        p.gap+=clamp(desiredGap-p.gap,-approach*dt,85*dt);
        p.x+=clamp(desiredX-p.x,-125*dt,125*dt)+p.impulse*dt;
        p.impulse*=Math.max(0,1-4*dt);
        const dx=p.x-this.x;
        if(p.cooldown<=0&&Math.abs(p.gap)<80&&Math.abs(dx)<43){
          const sign=dx>=0?1:-1, force=12+this.kmh*.065;
          this.x=clamp(this.x-sign*force,this.minX,this.maxX);
          this.kmh=Math.max(60,this.kmh-18);
          p.x+=sign*force;p.impulse=sign*180;p.cooldown=.8;
          p.health=Math.max(0,p.health-(this.kmh>=162?25:10));
          this.impact=.28;this.event('impact','CHOQUE POLICIAL');
        }
        if(Math.abs(p.impulse)>25){
          if(this.traffic.some(e=>Math.abs(e.y-(PY+p.gap))<(e.h+82)/2-10&&Math.abs(e.x-p.x)<(e.w+48)/2-8)){
            p.health=Math.max(0,p.health-35);p.gap+=100;p.impulse=0;p.cooldown=1;
          }else if(p.x<this.minX||p.x>this.maxX){p.health=Math.max(0,p.health-30);p.impulse=0;}
        }
        p.x=clamp(p.x,this.minX,this.maxX);
        if(p.health<=0){p.respawn=5;this.score+=250;this.event('explosion','PATRULLERO FUERA +250');return;}
        const slow=this.kmh<=80;
        near=near||(Math.abs(p.gap)<(slow?155:125)&&Math.abs(p.x-this.x)<(slow?110:45));
      });
      if(this.time<15||!near)this.capture=Math.max(0,this.capture-2*dt);
      else this.capture=Math.min(12,this.capture+dt*(this.kmh<=80?2.4:this.kmh<=120?1.5:this.kmh>=180?.45:1));
      if(this.capture>=12)this.end('captured');
    }
    updateRival(dt,previousDistance){
      const r=this.rival,y=this.rivalY,previousRival=r.distance;
      r.cooldown=Math.max(0,r.cooldown-dt);r.recovery=Math.max(0,r.recovery-dt);
      r.lane=Math.min(r.lane,this.lanes-1);
      const gaps=Array(this.lanes).fill(420);
      for(const e of this.traffic){
        const d=y-(e.y+e.h/2);
        if(d>-110&&d<420)gaps[e.lane]=Math.min(gaps[e.lane],Math.max(0,d));
      }
      const playerLane=clamp(Math.floor((this.x-ROAD)/LANE),0,this.lanes-1);
      const value=l=>gaps[l]-Math.abs(l-r.lane)*30+(Math.abs(y-PY)<145&&gaps[l]>180&&r.cooldown<=0&&l===playerLane?65:0);
      if(!r.recovery){
        let best=r.lane;
        for(let l=Math.max(0,r.lane-1);l<=Math.min(this.lanes-1,r.lane+1);l++)if(value(l)>value(best)+12)best=l;
        r.lane=best;
      }
      r.x+=clamp(laneX(r.lane)-r.x,-235*dt,235*dt)+r.impulse*dt;
      r.impulse*=Math.max(0,1-4*dt);r.x=clamp(r.x,this.minX,this.maxX);
      const max=r.model.max+40, diff=(this.distance-r.distance)*1000;
      let desired=clamp(.8*this.kmh+.2*(max-25)+clamp(diff*.65,-22,38)+6*Math.sin(this.time*.45)+(Math.max(this.distance,r.distance)>4.5?7:0),115,max);
      if(gaps[r.lane]<90)desired=115;
      if(r.recovery>0)desired=Math.min(desired,r.kmh);
      r.kmh+=clamp(desired-r.kmh,-85*dt,55*dt);
      if(r.cooldown<=0&&Math.abs(y-PY)<80&&Math.abs(r.x-this.x)<43){
        const side=r.x>=this.x?1:-1, force=15+.075*this.kmh, loss=this.kmh>=180?25:10;
        this.x=clamp(this.x-side*force,this.minX,this.maxX);
        r.x=clamp(r.x+side*force,this.minX,this.maxX);r.impulse=side*205;
        this.kmh=Math.max(60,this.kmh-loss);r.kmh=Math.max(60,r.kmh-loss);
        r.cooldown=.8;r.recovery=.6;this.impact=.3;this.event('impact','CHOQUE LATERAL');
      }
      if(r.cooldown<=0&&this.traffic.some(e=>Math.abs(y-e.y)<(82+e.h)/2-12&&Math.abs(r.x-e.x)<(48+e.w)/2-8)){
        r.kmh=Math.max(60,r.kmh-40);r.cooldown=1;r.recovery=1;r.impulse=0;
      }
      r.distance+=r.kmh*dt/3600;
      if(this.distance>=GOAL||r.distance>=GOAL){
        const a=this.distance>=GOAL?(GOAL-previousDistance)/(this.distance-previousDistance):2;
        const b=r.distance>=GOAL?(GOAL-previousRival)/(r.distance-previousRival):2;
        const t=clamp(Math.min(a,b),0,1);
        this.distance=previousDistance+(this.distance-previousDistance)*t;
        r.distance=previousRival+(r.distance-previousRival)*t;
        this.time-=dt*(1-t);this.end(a<=b?'win':'lose');
      }
    }
    addTraffic(type,lane,y,kmh) {
      const t=TRAFFIC[type];
      const e={...t,type,lane,x:laneX(lane),y,kmh,ahead:y<PY,near:false};
      this.traffic.push(e); return e;
    }
    event(type, text='') { this.events.push({type,text}); }
    drainEvents(){return this.events.splice(0);}
    gainNitro(n){this.nitro=clamp(this.nitro+n,0,100);}
    chooseLane(y, height, includePickups=true) {
      const free=Array.from({length:this.lanes},(_,i)=>i).filter(lane=>
        !this.traffic.some(e=>e.lane===lane&&Math.abs(e.y-y)<(e.h+height)/2+58)&&
        (!includePickups||!this.pickups.some(e=>e.lane===lane&&Math.abs(e.y-y)<height/2+55)));
      return free.length ? free[Math.floor(this.random()*free.length)] : -1;
    }
    spawnTraffic(){
      if(this.traffic.length>=((this.mode==='police'||this.mode==='rival')?3:Math.min(7,this.lanes+2))) return;
      const r=this.random(), type=r<.69?Math.floor(this.random()*3):r<.89?3:4;
      const t=TRAFFIC[type], kmh=t.min+this.random()*(t.max-t.min);
      // Autos más rápidos pueden adelantarnos; los lentos aparecen por delante.
      const y=kmh>=this.kmh ? H+t.h/2+50 : -t.h/2-25;
      const lane=this.chooseLane(y,t.h);
      if(lane>=0) this.addTraffic(type,lane,y,kmh);
    }
    spawnPickup(type) {
      const lane=this.chooseLane(-35,30);
      if(lane<0)return false;
      const values=[5,10,20,25,50];
      this.pickups.push({type,lane,x:laneX(lane),y:-35,value:values[Math.floor(this.random()*values.length)]});
      return true;
    }
    update(dt, input={}) {
      if(this.ended||!Number.isFinite(dt)||dt<=0)return;
      dt=Math.min(dt,.05);this.time+=dt;this.impact=Math.max(0,this.impact-dt);
      const previousDistance=this.distance;
      const m=this.model;
      if(this.mode==='fuel'&&this.fuel<=0){this.kmh=Math.max(0,this.kmh-120*dt);this.boost=false;}
      else {
      if(input.accelerate&&!input.brake) this.kmh=Math.min(Math.max(m.max,this.kmh),this.kmh+m.accel*dt);
      if(input.brake)this.kmh=Math.max(60,this.kmh-105*dt);
      this.boost=!!input.nitro&&this.nitro>0;
      if(this.boost){
        const use=Math.min(dt,this.nitro/20);
        this.nitro=Math.max(0,this.nitro-20*use);
        this.kmh=Math.min(m.max+50,this.kmh+(m.accel+90)*use);
      }else if(this.kmh>m.max)this.kmh=Math.max(m.max,this.kmh-65*dt);
      }
      if(this.spikePenalty>0){this.spikePenalty=Math.max(0,this.spikePenalty-dt);this.kmh=Math.min(this.kmh,this.spikeLimit);}
      if(this.mode==='fuel'){
        const used=Math.min(this.fuel,this.fuelRate()*dt);this.fuel-=used;this.fuelUsed+=used;
        if(this.fuel<=0){this.boost=false;this.pickups=this.pickups.filter(p=>p.type!=='fuel');if(this.kmh<=0){this.end('empty');return;}}
        if(this.fuel<=15&&!this.fuelAlert){this.fuelAlert=true;this.event('fuelAlert','¡COMBUSTIBLE CRÍTICO!');}
        if(this.fuel>20)this.fuelAlert=false;
      }
      this.distance+=this.kmh*dt/3600;this.scroll+=this.kmh*2.05*dt;
      this.shield=Math.max(0,this.shield-dt);
      this.comboTime=Math.max(0,this.comboTime-dt);if(!this.comboTime)this.combo=0;
      // Aviso previo y cierre de un carril; reapertura automática.
      if(this.lanes===4&&!this.narrowWarning&&this.time>=this.nextNarrow-3){
        this.narrowWarning=true;this.event('alert','CAMINO ESTRECHO');
      }
      if(this.lanes===4&&this.time>=this.nextNarrow){
        this.narrowWarning=false;this.lanes=3;this.narrowEnd=this.time+11;
        // Evita desplazar vehículos a un carril ocupado al cerrar.
        this.traffic=this.traffic.filter(e=>e.lane<3);
        this.pickups=this.pickups.filter(p=>p.lane<3);
        this.event('notice','3 CARRILES');
      }
      if(this.lanes===3&&this.time>=this.narrowEnd){
        this.lanes=4;this.nextNarrow=this.time+26;this.event('notice','4 CARRILES');
      }
      const move=(input.right?1:0)-(input.left?1:0);
      this.x=clamp(this.x+move*m.handling*LANE*dt,ROAD+26,ROAD+LANE*this.lanes-26);
      if(this.mode==='fuel'&&this.fuel>0&&!this.pickups.some(p=>p.type==='fuel')){
        this.fuelTimer-=dt;if(this.fuelTimer<=0)this.fuelTimer=this.spawnPickup('fuel')?12+this.random()*8:1;
      }
      if(this.mode==='police'&&!this.pickups.some(p=>p.type==='spikes')){
        this.spikeTimer-=dt;if(this.spikeTimer<=0)this.spikeTimer=this.spawnPickup('spikes')?15+this.random()*10:1;
      }
      this.spawnTimer-=dt;
      if(this.spawnTimer<=0){this.spawnTraffic();this.spawnTimer=Math.max(.72,1.55-this.score/2800);}
      this.coinTimer-=dt;if(this.coinTimer<=0){this.coinTimer=this.spawnPickup('coin')?5:1;}
      this.shieldTimer-=dt;if(this.shieldTimer<=0){this.shieldTimer=this.spawnPickup('shield')?17:1;}
      for(let i=this.traffic.length-1;i>=0;i--){
        const e=this.traffic[i];
        const delta=(this.kmh-e.kmh)*2.05*dt;e.y+=delta;
        if(e.y<PY-e.h/2)e.ahead=true;
        const vertical=Math.abs(e.y-PY)<(e.h+82)/2-9;
        const d=Math.abs(e.x-this.x), border=(e.w+48)/2;
        if(vertical&&d<border-8){
          if(this.shield>0){
            this.shield=0;this.traffic.splice(i,1);this.kmh=Math.max(this.mode==='fuel'&&this.fuel<=0?0:60,this.kmh-35);this.event('shield','ESCUDO UTILIZADO');continue;
          }
          if(this.mode==='rival'){
            this.traffic.splice(i,1);this.kmh=Math.max(60,this.kmh-45);this.combo=0;this.impact=.3;this.event('impact','CHOQUE −45 KM/H');continue;
          }
          this.end('crash');return;
        }
        if(vertical&&d>=border-8&&d<border+14&&this.kmh>e.kmh&&e.ahead)e.near=true;
        if(e.y>PY+(e.h+82)/2&&e.ahead&&this.kmh>e.kmh&&!e.scored){
          e.scored=true;this.passed++;this.score+=10;this.gainNitro(3);
          if(e.near){
            this.combo=Math.min(4,this.combo+1);this.comboTime=5;
            const bonus=(e.bonus+(this.kmh>200?50:0))*(this.lanes===3?2:1)*this.combo;
            this.score+=bonus;this.near++;this.gainNitro(10);this.event('near','ROCE +'+bonus+(this.combo>1?' ×'+this.combo:''));
          }
        }
        if(e.y>H+e.h+110||e.y<-e.h-200)this.traffic.splice(i,1);
      }
      for(let i=this.pickups.length-1;i>=0;i--){
        const p=this.pickups[i];p.y+=this.kmh*2.05*dt;
        if(Math.abs(p.x-this.x)<34&&Math.abs(p.y-PY)<47){
          if(p.type==='coin'){this.score+=p.value;this.coins++;this.gainNitro(5);this.event('coin','MONEDA +'+p.value);}
          else if(p.type==='shield'){this.shield=10;this.event('shield','ESCUDO 10 s');}
          else if(p.type==='fuel'){this.fuel=Math.min(100,this.fuel+25);this.fuelCans++;this.event('fuel','COMBUSTIBLE +25%');}
          else if(p.type==='spikes'){this.spikeLimit=Math.max(60,this.kmh*.5);this.kmh=this.spikeLimit;this.spikePenalty=3;this.event('impact','¡PÚAS! VELOCIDAD LIMITADA');}
          this.pickups.splice(i,1);
        }else if(p.y>H+35)this.pickups.splice(i,1);
      }
      if(this.mode==='police'){
        this.updatePolice(dt);
        if(!this.ended&&this.distance>=GOAL){const t=clamp((GOAL-previousDistance)/(this.distance-previousDistance),0,1);this.distance=GOAL;this.time-=dt*(1-t);this.end('escape');}
      }else if(this.mode==='rival')this.updateRival(dt,previousDistance);
    }
    get scene(){return this.score>=900?3:this.score>=600?2:this.score>=300?1:0;}
  }
  root.FullThrottleEngine={Race,MODELS,MODES,GOAL,TRAFFIC,W,H,ROAD,LANE,PY,laneX,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.FullThrottleEngine;
})(typeof globalThis!=='undefined'?globalThis:this);
