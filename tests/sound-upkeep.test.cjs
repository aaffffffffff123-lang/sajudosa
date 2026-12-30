// 소리 엔진이 쌓이지 않고, 폰이 소리를 끊어 놓아도 돌아오는지
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../fight.js'),'utf8');
const code=source.slice(source.indexOf('const AUDIO=(()=>{'),source.indexOf('/* ===== 4. 무대와 카메라 ===== */'));
const flush=()=>new Promise(r=>setImmediate(r));

function setup(){
 const contexts=[],timers=[],listeners={},doc={hidden:false};let now=0;
 const param=()=>({value:0,automationRate:'a-rate',events:[],setValueAtTime(v,t){this.events.push(['set',v,t])},linearRampToValueAtTime(v,t){this.events.push(['lin',v,t])},exponentialRampToValueAtTime(v,t){this.events.push(['exp',v,t])},setTargetAtTime(v){this.value=v},cancelScheduledValues(){this.events.length=0}});
 class AC{
  constructor(){Object.assign(this,{state:'running',currentTime:0,sampleRate:100,calls:[],nodes:[],sources:[]});this.destination=this.node('out');contexts.push(this);}
  node(kind){const n={kind,to:[],cut:0,connect(x){n.to.push(x);return x},disconnect(){n.to.length=0;n.cut++}};for(const k of ['gain','frequency','Q','pan','threshold','knee','ratio','attack','release','playbackRate'])n[k]=param();this.nodes.push(n);return n;}
  source(kind){const n=this.node(kind);n.start=()=>{};n.stop=()=>{n.stopped=true};n.setPeriodicWave=()=>{};this.sources.push(n);return n;}
  createGain(){return this.node('gain')} createStereoPanner(){return this.node('pan')} createBiquadFilter(){return this.node('filter')}
  createDynamicsCompressor(){return this.node('comp')} createConvolver(){return this.node('room')} createWaveShaper(){return this.node('shape')}
  createOscillator(){return this.source('osc')} createBufferSource(){return this.source('buf')} createPeriodicWave(){return {}}
  createBuffer(c,n){return {duration:n/100,length:n,numberOfChannels:c,getChannelData:()=>new Float32Array(n)}}
  suspend(){this.calls.push('suspend');this.state='suspended';return Promise.resolve()} resume(){this.calls.push('resume');this.state='running';return Promise.resolve()} close(){this.calls.push('close');this.state='closed';return Promise.resolve()}
 }
 const scope={window:{AudioContext:AC,addEventListener:(k,f)=>listeners[k]=f},document:doc,navigator:{userActivation:{hasBeenActive:true}},performance:{now:()=>now},
  setInterval:f=>timers.push(f),setTimeout,fetch:()=>new Promise(()=>{}),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),TAU:Math.PI*2,G:{time:0,mode:'fight'},TALK:{},
  deityHasReptileVoice:()=>false,combatPlayerVoiceBusy:()=>false,uncannyVoiceBusy:()=>false,uncannyVoiceAllowed:()=>false,uncannyVoiceStarted(){},talkBusy:()=>false,typeSteps:()=>({steps:[]})};
 const A=vm.runInNewContext(code+';AUDIO',scope);
 return {A,contexts,doc,listeners,get ctx(){return A.ctx},tick(n=1,moving=true){for(let i=0;i<n;i++){now+=700;if(moving&&A.ctx.state==='running')A.ctx.currentTime+=.7;for(const f of timers)f();}},skip(ms){now+=ms}};
}

test('an effect lets go of the mixer when its last sound ends, not whenever the browser tidies up',()=>{
 const h=setup();h.A.unlock();const before=h.ctx.nodes.length;h.A.coin(1);
 const made=h.ctx.nodes.slice(before),exit=made[0],pan=made.find(n=>n.kind==='pan'),send=pan.to[1],sounds=made.filter(n=>n.kind==='osc'||n.kind==='buf');
 assert(sounds.length>=4);assert.equal(pan.to.length,2);
 for(const s of sounds.slice(0,-1))s.onended();
 assert.deepEqual([exit.to.length,pan.to.length,send.to.length],[1,2,1],'still sounding');
 sounds.at(-1).onended();
 assert.deepEqual([exit.to.length,pan.to.length,send.to.length],[0,0,0],'nothing left on the mixer');
});
test('every effect of the engine releases its exits',()=>{
 const h=setup();h.A.unlock();
 const names=['crown','crownLand','staffLand','tooth','toothBounce','crack','haloCrack','haloBuzz','haloLand','haloTap','hiss','coin','coinGush','rip','peel','chop','squelch','pop','boneOut','scaleSet','unmask','pat','gunshot','dry','spurt','pull','drip','slap','skullCrush','jawRip','blowout','snip','jawPop','behead','fall','charge','twinkle','boom','stamp','paper','crumple','crunch','paperDrop','footstep','crowdShuffle','crowdTurn','omen','gaze','membrane','chain','hookIn','railRoll','railStop','whoosh','ui'];
 for(const name of names){
  h.ctx.currentTime+=1;const from=h.ctx.nodes.length;h.A[name]();const made=h.ctx.nodes.slice(from);assert(made.length,name+' makes a sound');
  for(const n of made.filter(n=>n.onended))n.onended();
  const lead=made.filter(n=>n.kind==='pan'&&n.to.length);assert.equal(lead.length,0,name+' leaves an exit on the mixer');
 }
});
test('leaving the scene still releases sounds that were cut short',()=>{
 const h=setup();h.A.unlock();const from=h.ctx.nodes.length;h.A.coinGush(1);h.A.stop();
 const made=h.ctx.nodes.slice(from),sounds=made.filter(n=>n.onended);assert(sounds.every(s=>s.stopped));for(const s of sounds)s.onended();
 assert(made.filter(n=>n.kind==='pan').every(p=>!p.to.length));
});
test('a sweeping filter is worked out once per block and starts at its own pitch',()=>{
 const h=setup();h.A.unlock();const from=h.ctx.nodes.length;h.A.spurt(1);h.A.chop(1);h.A.squelch(1);
 const sweeps=h.ctx.nodes.slice(from).filter(n=>n.kind==='filter'&&n.frequency.events.some(e=>e[0]!=='set'));assert(sweeps.length>=3);
 for(const f of sweeps){assert.equal(f.frequency.automationRate,'k-rate');assert.equal(f.frequency.value,f.frequency.events[0][1]);}
});
test('hits never undo the voice volume from the settings',()=>{
 const h=setup();h.A.unlock();h.A.setVolumes({voice:.2});h.A.duck();
 const voice=h.ctx.nodes.find(n=>n.gain.events.some(e=>e[0]==='lin')&&n.gain.value===.2);assert(voice);
 assert(voice.gain.events.every(e=>e[1]<=.2));assert.equal(voice.gain.events.at(-1)[1],.2);
});
test('sound cut off by the phone comes back by itself and at any touch, but not while paused',()=>{
 const h=setup();h.A.unlock();h.ctx.state='suspended';h.tick();assert.equal(h.ctx.state,'running');
 h.ctx.state='interrupted';h.listeners.pointerdown();assert.equal(h.ctx.state,'running');
 h.A.hold(true);assert.equal(h.ctx.state,'suspended');h.tick(3);h.listeners.pointerdown();assert.equal(h.ctx.state,'suspended');
 h.A.hold(false);assert.equal(h.ctx.state,'running');
 h.A.hold(true);h.A.unlock();assert.equal(h.ctx.state,'running','entering a scene always clears an old pause');
});
test('going to the background releases the speaker; the ending drone returns with the player',()=>{
 const h=setup();h.A.unlock();h.A.beyond();const drone=()=>h.ctx.sources.filter(s=>!s.stopped).length;assert(drone()>10);
 h.doc.hidden=true;h.A.hide();assert.equal(h.ctx.state,'suspended');assert.equal(drone(),0);h.tick(3);assert.equal(h.ctx.state,'suspended');
 h.doc.hidden=false;h.A.wake();h.tick();assert.equal(h.ctx.state,'running');assert(drone()>10);
 h.A.stop();h.tick(2);assert.equal(drone(),0,'a new round has no drone');
});
test('a sound clock that has stopped is restarted, then replaced, and effects do not wait for the old clock',async()=>{
 const h=setup();h.A.unlock();h.tick(3);h.ctx.currentTime=500;h.A.coin(1);h.A.drip(1);h.A.voice('scream',1);h.tick(1);const first=h.ctx;
 h.tick(2,false);assert(first.calls.includes('suspend'));await flush();assert.equal(first.state,'running');assert.equal(h.ctx,first);
 h.tick(4,false);assert.notEqual(h.ctx,first);assert.equal(first.state,'closed');assert.equal(h.contexts.length,2);assert.equal(h.ctx.state,'running');
 for(const f of [()=>h.A.coin(1),()=>h.A.drip(1),()=>h.A.slap(1),()=>h.A.voice('scream',1)]){const n=h.ctx.sources.length;h.ctx.currentTime+=1;f();assert(h.ctx.sources.length>n);}
 h.tick(8,false);assert.equal(h.contexts.length,2,'not again right away');
});
