const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const folder=process.argv[2]||require('node:path').resolve(__dirname,'..');
const html=fs.readFileSync(folder+'/index.html','utf8');
function el(id){return {id,hidden:false,disabled:false,textContent:'',style:{},dataset:{},events:{},
 attributes:{},classList:{toggle(){}},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,v){this.events[k]=v},blur(){},setPointerCapture(){}}}
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],el(m[1])]));
const controls=['left','right','brake','accelerate','nitro'].map(a=>{let b=el(a);b.dataset.action=a;return b});
const backs=[el('back1'),el('back2')],meter=el('meter');
const grad={addColorStop(){}};
ids.track.getContext=()=>new Proxy({createLinearGradient:()=>grad},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const doc={getElementById:id=>ids[id],querySelectorAll:s=>s==='[data-action]'?controls:backs,querySelector:s=>s==='.meter'?meter:null,addEventListener(){},activeElement:{tagName:'BODY'}};
const listeners={};let frame,now=0;
const root={console,document:doc,window:{addEventListener:(k,v)=>listeners[k]=v},performance:{now:()=>now},
 Image:class{constructor(){this.complete=true;this.naturalWidth=400}},
 Audio:class{play(){return Promise.resolve()}pause(){}},
 localStorage:{getItem:()=>null,setItem(){}},requestAnimationFrame:fn=>frame=fn};
vm.createContext(root);
for(const f of ['engine.js','game.js'])vm.runInContext(fs.readFileSync(folder+'/'+f,'utf8'),root);
function run(n){for(let i=0;i<n;i++){now+=1000/60;frame(now);}}
ids.nextCar.onclick();assert.equal(ids.carName.textContent,'Deportivo azul');
ids.start.onclick();assert.equal(ids.overlay.hidden,true);run(10);
const accelerate=controls.find(c=>c.id==='accelerate'),right=controls.find(c=>c.id==='right');
function pointer(n){return {pointerId:n,preventDefault(){}}}
accelerate.events.pointerdown(pointer(1));right.events.pointerdown(pointer(2));run(20);
assert.ok(+ids.speed.textContent>60);
accelerate.events.pointerup(pointer(1));right.events.pointercancel(pointer(2));
ids.pause.onclick();assert.equal(ids.paused.hidden,false);
let speed=ids.speed.textContent;run(30);assert.equal(ids.speed.textContent,speed);
ids.resume.onclick();assert.equal(ids.overlay.hidden,true);
listeners.keydown({code:'Space',preventDefault(){}});run(10);listeners.keyup({code:'Space'});assert.ok(parseInt(ids.nitroText.textContent)<50);
ids.pause.onclick();backs[0].onclick();assert.equal(ids.menu.hidden,false);
console.log('UI smoke test (mock DOM, not browser): menu, selection, multitouch dispatch, nitro, pause, resume, return.');
