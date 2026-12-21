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
  const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
  const laneX = lane=>ROAD+LANE*(lane+.5);
  class Race {
    constructor(model=0, random=Math.random) {
      this.random=random;
      this.reset(model);
    }
    reset(model=0) {
      this.model=MODELS[model] || MODELS[0]; this.x=laneX(1);
      this.kmh=60; this.nitro=50; this.boost=false; this.score=0; this.passed=0; this.coins=0;
      this.near=0; this.combo=0; this.comboTime=0; this.shield=0; this.time=0; this.distance=0; this.scroll=0;
      this.traffic=[]; this.pickups=[]; this.events=[]; this.ended=false;
      this.lanes=4; this.narrowWarning=false; this.nextNarrow=26; this.narrowEnd=Infinity;
      this.spawnTimer=.8; this.coinTimer=4; this.shieldTimer=13;
      this.addTraffic(4,2,75,63);
      this.addTraffic(0,0,-80,97);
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
      if(this.traffic.length>=Math.min(7,this.lanes+2)) return;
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
      dt=Math.min(dt,.05);this.time+=dt;
      const m=this.model;
      if(input.accelerate&&!input.brake) this.kmh=Math.min(Math.max(m.max,this.kmh),this.kmh+m.accel*dt);
      if(input.brake)this.kmh=Math.max(60,this.kmh-105*dt);
      this.boost=!!input.nitro&&this.nitro>0;
      if(this.boost){
        const use=Math.min(dt,this.nitro/20);
        this.nitro=Math.max(0,this.nitro-20*use);
        this.kmh=Math.min(m.max+50,this.kmh+(m.accel+90)*use);
      }else if(this.kmh>m.max)this.kmh=Math.max(m.max,this.kmh-65*dt);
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
            this.shield=0;this.traffic.splice(i,1);this.kmh=Math.max(60,this.kmh-35);this.event('shield','ESCUDO UTILIZADO');continue;
          }
          this.ended=true;this.boost=false;this.event('crash');return;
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
          else{this.shield=10;this.event('shield','ESCUDO 10 s');}
          this.pickups.splice(i,1);
        }else if(p.y>H+35)this.pickups.splice(i,1);
      }
    }
    get scene(){return this.score>=900?3:this.score>=600?2:this.score>=300?1:0;}
  }
  root.FullThrottleEngine={Race,MODELS,TRAFFIC,W,H,ROAD,LANE,PY,laneX,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.FullThrottleEngine;
})(typeof globalThis!=='undefined'?globalThis:this);
