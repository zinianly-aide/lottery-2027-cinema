const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../lottery-enter.js'),'utf8');
let clock=1000,rollTimes=new Map(),ticket=0,started=0,randomCount=0,waiting=false;
const listeners={};const fields={};let prevents=0;
class FakeElement{
 constructor(id){this.id=id;this.textContent='';this.hidden=false;this.disabled=false;this.attributes={};this.handlers={};this.classList={toggle(){}};}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,f){this.handlers[k]=f;}
 click(){if(this.id==='sphere')started++;if(this.handlers.click)this.handlers.click({detail:1});}
}
for(const id of ['sphere','enter-draw-button','enter-draw-status','enter-draw-indicator','enter-rolling-id'])
 fields[id]=new FakeElement(id);
const target=(name)=>({closest(selector){
 if(name==='button-stage')return selector.includes('button:not(#enter-draw-button)')?null:{id:'enter-draw-button'};
 if(name==='employee')return {id:'employee'};
 if(name==='draw-button')return {id:'draw'};
 return null;
}});
const doc={body:{classList:{toggle() {}}},getElementById:id=>fields[id]||null,
 addEventListener:(name,fn)=>{listeners[name]=fn;},hidden:false};
const root={performance:{now:()=>clock},
  setInterval:fn=>{rollTimes.set(++ticket,fn);return ticket;},
  clearInterval:id=>rollTimes.delete(id),
  addEventListener() {},
  __activeLotteryFlow:{stats:()=>({busy:waiting,pending:0,queued:0}),
    random(n){randomCount+=n;waiting=true;root.LotteryEnter.onFlowStart();return true;}}
};
const sandbox={window:root,document:doc,Date,Math,console};
vm.runInNewContext(src,sandbox);
const ctrl=root.LotteryEnter;
function down({key='Enter',code='Enter',focus='stage',repeat=false,keyCode=13}={}){
 let prevented=false;
 const evt={key,code,keyCode,repeat,target:target(focus),preventDefault(){prevented=true;prevents++;}};
 listeners.keydown(evt);
 return prevented;
}
function up({key='Enter',code='Enter',keyCode=13}={}){listeners.keyup({key,code,keyCode});}
function at(ms){clock=ms;}
assert.equal(ctrl.state,'idle');
assert.equal(fields['enter-draw-button'].textContent,'⏎ 开始抽奖');
// The first Enter starts a visual draw but must NOT select a winner.
at(1000);assert(down());assert.equal(ctrl.state,'spinning');
assert.equal(started,1);assert.equal(randomCount,0);
assert.equal(fields['enter-draw-button'].textContent,'⏎ 锁定结果');
assert.equal(fields['enter-draw-indicator'].hidden,false);
assert.equal(rollTimes.size,1,'one and only one rolling timer');
at(1020);assert(down({repeat:true}));assert.equal(randomCount,0);
at(1150);assert(down());assert.equal(randomCount,0,'held Enter must not auto-stop draw');
// First physical release; a bouncing re-press is rejected.
at(1200);up();at(1230);assert(down());assert.equal(randomCount,0);
at(1240);up();at(1450);down();assert.equal(randomCount,0,'second press before minimum spin must be rejected');
at(1470);up();
// The second legitimate Enter locks exactly one result.
at(1900);down({key:'Enter',code:'NumpadEnter'});assert.equal(randomCount,1);
assert.equal(ctrl.state,'revealing');assert.equal(fields['enter-draw-button'].disabled,true);
assert.equal(fields['enter-draw-indicator'].hidden,true);assert.equal(rollTimes.size,0);
at(1920);down({repeat:true});assert.equal(randomCount,1);
at(1950);up();at(2500);down();assert.equal(randomCount,1,'no extra draw while revealing');
up();at(3000);waiting=false;ctrl.onFlowComplete();
assert.equal(ctrl.state,'idle');assert.equal(fields['enter-draw-button'].disabled,false);
// Enter inside manual numeric box must remain owned by the original flow handler.
at(3300);assert.equal(down({focus:'employee'}),false);assert.equal(ctrl.state,'idle');
assert.equal(randomCount,1);
up();at(3550);assert.equal(down({focus:'draw-button'}),false);up();
// The stage button is keyboard-accessible but long hold cannot create a second draw.
at(3900);down({focus:'button-stage'});assert.equal(ctrl.state,'spinning');
at(5000);down({focus:'button-stage',repeat:true});assert.equal(randomCount,1);
at(5100);up();at(5300);down({focus:'button-stage'});assert.equal(randomCount,2);
up();waiting=false;ctrl.onFlowComplete();
// Escape cancels while spinning without selecting anybody.
at(5600);down();assert.equal(ctrl.state,'spinning');
at(5800);down({key:'Escape',code:'Escape',keyCode:27});assert.equal(ctrl.state,'idle');
assert.equal(randomCount,2);assert.equal(rollTimes.size,0);
// Control-panel mouse/touch button works with same debounce and min spin.
at(6000);fields['enter-draw-button'].click();assert.equal(ctrl.state,'spinning');
at(6300);fields['enter-draw-button'].click();assert.equal(randomCount,2);
at(7000);fields['enter-draw-button'].click();assert.equal(randomCount,3);
waiting=false;ctrl.onFlowComplete();
// New draws cannot begin while another source is revealing a result.
waiting=true;at(7400);down();assert.equal(ctrl.state,'idle');up();waiting=false;
// Unmount/reset while spinning must stop its animation and timers.
at(7800);down();assert.equal(ctrl.state,'spinning');
ctrl.reset();assert.equal(ctrl.state,'idle');assert.equal(rollTimes.size,0);
assert.deepEqual(JSON.parse(JSON.stringify(ctrl.limits)),{minSpinMs:850,debounceMs:280,releaseGuardMs:85});
console.log('PASS two-stage Enter, held-key repeat suppression, bounce guard, min spin, NumpadEnter, reveal lock, focus exclusions, stage button, Escape, reset');
