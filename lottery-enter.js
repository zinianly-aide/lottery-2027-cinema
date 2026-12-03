/* Stage Enter remote: one press starts the animation, the NEXT real press locks
   a unique winner. No winner is chosen before the second accepted press. */
(function(root){
 'use strict';
 const MIN_SPIN_MS=850,DEBOUNCE_MS=280,RELEASE_GUARD_MS=85;
 const $=id=>document.getElementById(id);
 const now=()=>root.performance?.now?.()??Date.now();
 let state='idle',pressAt=-Infinity,startedAt=-Infinity,releasedAt=-Infinity,held=false;
 let rollTimer=null;
 function status(message){const el=$('enter-draw-status');if(el)el.textContent=message;}
 function stage(){
   const el=$('enter-draw-indicator');
   if(el){
     el.hidden=state==='idle'||state==='revealing';
     el.setAttribute('aria-hidden',String(state!=='spinning'));
   }
   document.body?.classList?.toggle('enter-draw-spinning',state==='spinning');
   const button=$('enter-draw-button');
   if(button){button.disabled=state==='revealing';button.textContent=state==='spinning'?'⏎ 锁定结果':state==='revealing'?'揭晓中…':'⏎ 开始抽奖';}
 }
 function rolling(){
   const el=$('enter-rolling-id');
   if(el)el.textContent=String((Math.floor(Math.random()*2000)+1)).padStart(6,'0');
 }
 function stopRolling(){
   if(rollTimer!==null){root.clearInterval(rollTimer);rollTimer=null;}
 }
 function reset(){
   stopRolling();
   state='idle';startedAt=-Infinity;
   status('回车：开始抽奖');
   stage();
 }
 function start(){
   const flow=root.__activeLotteryFlow||root.cinemaLottery;
   if(!flow||!flow.stats||flow.stats().busy||flow.stats().pending||flow.stats().queued)return false;
   state='spinning';startedAt=now();
   const b=$('sphere');if(b&&typeof b.click==='function')b.click();
   rolling();stopRolling();
   rollTimer=root.setInterval(rolling,75);
   status('滚动中 · 再按回车锁定中奖者');
   stage();return true;
 }
 function stop(){
   const flow=root.__activeLotteryFlow||root.cinemaLottery;
   if(!flow||!flow.random)return false;
   state='revealing';stopRolling();stage();
   status('结果已锁定 · 正在翻牌揭晓');
   const accepted=flow.random(1);
   if(!accepted)reset();
   return !!accepted;
 }
 function press(timestamp=now()){
   if(timestamp-pressAt<DEBOUNCE_MS)return false;
   if(state==='revealing')return false;
   if(state==='spinning'&&timestamp-startedAt<MIN_SPIN_MS)return false;
   const ok=state==='idle'?start():stop();
   if(ok)pressAt=timestamp;
   return ok;
 }
 function isFormControl(target){
   return Boolean(target?.closest?.('input, textarea, select, button:not(#enter-draw-button), summary, [contenteditable="true"], [role="textbox"]'));
 }
 function onKeyDown(event){
   if(event.key==='Escape'&&state==='spinning'&&!isFormControl(event.target)){
     event.preventDefault?.();reset();return;
   }
   if(!(event.key==='Enter'||event.code==='NumpadEnter'||event.keyCode===13)||event.isComposing||event.altKey||event.ctrlKey||event.metaKey)return;
   // Preserve Enter for numeric employee input, keyboard-accessible controls,
   // and the lottery's native 6-digit manual-draw button.
   if(isFormControl(event.target))return;
   if(typeof event.preventDefault==='function')event.preventDefault();
   if(event.repeat||held)return;
   if(now()-releasedAt<RELEASE_GUARD_MS)return;
   held=true;
   press(now());
 }
 function onKeyUp(event){
   if(!(event.key==='Enter'||event.code==='NumpadEnter'||event.keyCode===13))return;
   held=false;releasedAt=now();
 }
 function onFlowStart(){
   // Manual mouse draw during spin also closes the rolling preview.
   if(state==='spinning'){stopRolling();state='revealing';status('正在翻牌揭晓');stage();}
 }
 function onFlowComplete(){
   const flow=root.__activeLotteryFlow||root.cinemaLottery;
   if(flow?.stats?.().busy)return;
   reset();
 }
 $('enter-draw-button')?.addEventListener('click',()=>press(now()));
 document.addEventListener('keydown',onKeyDown,true);
 document.addEventListener('keyup',onKeyUp,true);
 root.addEventListener?.('blur',()=>{held=false;releasedAt=now();});
 root.addEventListener?.('pageshow',()=>{held=false;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){held=false;}});
 const api={get state(){return state;},get spinning(){return state==='spinning';},
   get limits(){return {minSpinMs:MIN_SPIN_MS,debounceMs:DEBOUNCE_MS,releaseGuardMs:RELEASE_GUARD_MS}},
   press,reset,onFlowStart,onFlowComplete};
 root.LotteryEnter=api;
 status('回车：开始抽奖');
 stage();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
