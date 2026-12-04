import { createRamReference } from './ram-reference.js?v=cinema10';
import { createRamDepthReference } from './ram-depth.js?v=cinema15';
import { createRamSpray } from './ram-spray.js?v=cinema17';
import { createPortraitMix } from './portrait-mix.js?v=cinema17';
import { createMatrixPhotoCubes } from './matrix-photo-cubes.js?v=cinema19';
import { getShowPhase, createAutoPhotoShow, scatterAnchor } from './photo-show.js?v=cinema24';
import { createF10Foreground, getF10Layout } from './f10-foreground.js?v=cinema24';
import { createVoxelCloud } from './voxel.js?v=cinema3';
import { createParticleEffects } from './effects.js?v=cinema3';
import { createRamVisual } from './ram-visual.js?v=cinema5';
import * as THREE from './vendor/three.module.js';
const qs=new URLSearchParams(location.search);const mobile=/Android/i.test(navigator.userAgent);const quality=['low','medium','high'].includes(qs.get('quality'))?qs.get('quality'):(mobile?'low':'medium');const LOW=quality==='low';const targetFPS=quality==='high'?60:30;const frameInterval=1000/targetFPS;let lastDraw=0,lastSample=performance.now(),fpsFrames=0,slowWindows=0,renderScale=Math.min(devicePixelRatio||1,LOW?.78:quality==='medium'?1:1.5);const scene=new THREE.Scene();scene.background=new THREE.Color('#03091b');const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,250);camera.position.z=88;const renderer=new THREE.WebGLRenderer({antialias:!LOW&&!mobile,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:qs.has('capture'),precision:LOW?'mediump':'highp'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(renderScale);document.querySelector('#screen').appendChild(renderer.domElement);window.__cinemaReady=true;if(window.__stopFallback)window.__stopFallback();scene.add(new THREE.AmbientLight(0x9fcaff,1.6));const light=new THREE.PointLight(0x378dff,800);light.position.set(20,20,30);scene.add(light);const purple=new THREE.PointLight(0x8740ee,700);purple.position.set(-20,-10,10);scene.add(purple);
const N=LOW?850:quality==='medium'?1350:2000,mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.62,.62,.24),(LOW?new THREE.MeshBasicMaterial({color:0xe0f6ff}):new THREE.MeshPhongMaterial({shininess:65,emissive:0x101b4a,specular:0x466bbc})),N);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;scene.add(mesh);const positions=[],starts=[],targets=[],dummy=new THREE.Object3D();const random=(n,k)=>{let v=Math.sin(n*71.9+k*131.7)*43758.54;return v-Math.floor(v)};for(let i=0;i<N;i++){positions.push(new THREE.Vector3());starts.push(new THREE.Vector3());targets.push(new THREE.Vector3());mesh.setColorAt(i,new THREE.Color().setHSL(.5+random(i,3)*.26,.85,.55+random(i,4)*.18))}mesh.instanceColor.needsUpdate=true;
const starCount=LOW?650:quality==='medium'?1300:2800;const stars=new Float32Array(starCount*3);for(let i=0;i<starCount;i++){stars[3*i]=(random(i,11)-.5)*170;stars[3*i+1]=(random(i,12)-.5)*100;stars[3*i+2]=-40-random(i,13)*80}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(stars,3));const starfield=new THREE.Points(g,new THREE.PointsMaterial({color:0x74bfff,size:.19,transparent:true,opacity:.8}));scene.add(starfield);
const rings=new THREE.Group();for(let i=0;i<(LOW?2:4);i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(20+i*3,.065,4,LOW?72:120),new THREE.MeshBasicMaterial({color:i%2?0x9b54ff:0x22c8ff,transparent:true,opacity:.35,depthWrite:false}));ring.rotation.x=1.19;ring.position.y=-24;rings.add(ring)}scene.add(rings);
const gift=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:0xe4b966,metalness:.75,roughness:.22}),blue=new THREE.MeshStandardMaterial({color:0x194f9f,metalness:.48,roughness:.28});gift.add(new THREE.Mesh(new THREE.BoxGeometry(6,5,5),blue));const ribbon=new THREE.Mesh(new THREE.BoxGeometry(1,5.2,5.4),gold);gift.add(ribbon);const lid=new THREE.Mesh(new THREE.BoxGeometry(6.7,1,5.7),gold);lid.position.y=2.8;gift.add(lid);scene.add(gift);const voxelCloud=createVoxelCloud(THREE,scene,{quality});const effects=createParticleEffects(THREE,scene,{quality});const ramShape=window.CinemaRam;
if(!ramShape)throw Error('Cinema ram shape module was not initialized');
const ramTargets=ramShape.createTargets(N);
const ramVisual=createRamVisual(THREE,scene,ramShape,{quality});
const ramReference=createRamReference(THREE,scene,{quality,maxTextureSize:renderer.capabilities.maxTextureSize});
const ramDepth=createRamDepthReference(THREE,scene,{quality});
const ramSpray=createRamSpray(THREE,scene,{quality,maxTextureSize:renderer.capabilities.maxTextureSize,parent:ramDepth.group});
const portraitMix=createPortraitMix(THREE,scene,{quality,atlas:ramSpray.atlas,getSourceCount:()=>ramSpray.loadedCount});
const matrixPhotoCubes=createMatrixPhotoCubes(THREE,scene,{quality,atlas:ramSpray.atlas,getSourceCount:()=>ramSpray.loadedCount});
const photoShow=createAutoPhotoShow(THREE,scene,{quality,atlas:ramSpray.atlas,getSourceCount:()=>ramSpray.loadedCount,camera});
const f10Foreground=createF10Foreground(THREE,scene,{quality});
const canvas=document.createElement('canvas');canvas.width=860;canvas.height=270;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.font='bold 235px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('2027',430,135);const pixels=ctx.getImageData(0,0,860,270).data,points=[];for(let y=0;y<270;y+=5)for(let x=0;x<860;x+=5)if(pixels[(y*860+x)*4+3]>60)points.push([(x-430)*.072,(135-y)*.072]);
let mode='scatter',begin=0,dur=1850,autoShow=qs.get('autoplay')==='1'||(!qs.get('mode')&&qs.get('autoplay')!=='0'),simClock=0,playbackRate=1,paused=false;
let f10Enabled=qs.get('f10')!=='0';const bound=(v,min,max)=>Math.min(max,Math.max(min,v));
let stageWidth=bound(Number(qs.get('width')||1)||1,.65,1.5);
const initialMix=bound(Number(qs.get('mix')||35)/100||0,0,1);
portraitMix.setMix(initialMix);
if(autoShow)simClock=Math.min(86400000,Math.max(0,Number(qs.get('start')||0)*1000||0));
let autoStage=autoShow?getShowPhase(simClock).index:0;function target(k,i){if(k==='ram'){const p=ramTargets[i];return new THREE.Vector3(p.x,p.y,p.z)}if(k==='text'){const p=points[Math.min(points.length-1,Math.floor((i+.5)*points.length/N))];return new THREE.Vector3(p[0]+(random(i,14)-.5)*.55,p[1]+(random(i,15)-.5)*.55,(random(i,16)-.5)*4)}if(k==='matrix'){const cols=Math.round(Math.sqrt(N*1.5)),rows=Math.ceil(N/cols);return new THREE.Vector3((i%cols-(cols-1)/2)*1.24,((rows-1)/2-Math.floor(i/cols))*1.16,Math.sin(i*.11)*3)}if(k==='scatter')return new THREE.Vector3((random(i,6)-.5)*78,(random(i,7)-.5)*43,(random(i,8)-.5)*42);const yy=1-2*(i+.5)/N,rad=Math.sqrt(1-yy*yy),theta=i*2.399963;return new THREE.Vector3(Math.cos(theta)*rad*23,yy*23,Math.sin(theta)*rad*23)}function morph(k){mode=k;mesh.visible=!['ramref','ramdepth','ramspray'].includes(k);rings.visible=!['ramref','ramdepth','ramspray'].includes(k);ramReference.setVisible(k==='ramref');ramDepth.setSilhouetteOnly(k==='ramspray');ramDepth.setVisible(k==='ramdepth'||k==='ramspray');ramSpray.setVisible(k==='ramspray',simClock/1000);for(let i=0;i<N;i++){starts[i].copy(positions[i]);targets[i].copy(target(k,i))}portraitMix.setMode(autoShow&&['text','scatter','sphere'].includes(k)?'none':k,targets);
 matrixPhotoCubes.setMode(k,targets,{showText:autoShow&&k==='text',textLimit:photoShow.count});
 if(autoShow&&k==='text')matrixPhotoCubes.setMix(1);
 else matrixPhotoCubes.setMix(Number(document.getElementById('portrait-mix').value)/100);
 photoShow.setMode(autoShow?k:'',N);f10Foreground.setVisible(autoShow&&k==='sphere'&&f10Enabled);
 begin=simClock;const densityInfo=document.getElementById('portrait-mix-value');if(densityInfo)densityInfo.textContent=Math.round(portraitMix.mix*100)+'% · '+(k==='matrix'?matrixPhotoCubes.count:portraitMix.count)+'张';gift.visible=k==='sphere'&&!autoShow;voxelCloud.setVisible(k==='scatter');ramVisual.setVisible(k==='ram');document.body.classList.toggle('ram-active',k==='ram');document.body.classList.toggle('photo-stage',['ramref','ramdepth','ramspray'].includes(k));document.body.classList.toggle('spray-active',k==='ramspray');for(const id of ['ramdepth','ramref','ramspray'])document.getElementById(id).setAttribute('aria-pressed',String(k===id));if(['ramref','ramdepth','ramspray'].includes(k))document.getElementById('speed-dock').open=false;if(k==='ram')effects.burst(effects.palette==='gold'?'gold':'neon');if(k==='text')effects.burst('galaxy');updateParticleColors()}function updateParticleColors(){const preset=effects.palette;for(let i=0;i<N;i++)mesh.setColorAt(i,mode==='ram'?new THREE.Color(ramShape.hexFor(ramTargets[i],i,preset)):new THREE.Color().setHSL((preset==='gold'?.1:preset==='neon'?.76:.52)+random(i,3)*(preset==='gold'?.15:preset==='neon'?.2:.23),.84,.55+random(i,4)*.18));mesh.instanceColor.needsUpdate=true;ramVisual.setPalette(preset);ramReference.setPalette(preset);ramDepth.setPalette(preset)}morph(autoShow?getShowPhase(simClock).mode:'scatter');
const axis=new THREE.Vector3(0,1,0),xAxis=new THREE.Vector3(1,0,0);function draw(t){requestAnimationFrame(draw);if(lastDraw&&t-lastDraw<frameInterval-1.5)return;const dt=lastDraw&&!paused?Math.min((t-lastDraw)/1000,.09)*playbackRate:0;lastDraw=t;if(LOW&&!document.getElementById('reveal-overlay').hidden){lastSample=t;fpsFrames=0;slowWindows=0;return;}simClock+=dt*1000;const showPhase=autoShow?getShowPhase(simClock):null;if(showPhase&&showPhase.index!==autoStage){autoStage=showPhase.index;morph(showPhase.mode)}const sec=simClock/1000,u=Math.max(0,Math.min(1,(simClock-begin)/dur)),e=1-(1-u)**3,stageSpread=['text','scatter','matrix','sphere'].includes(mode)?stageWidth:1;const f10Layout=f10Foreground.visible?getF10Layout(photoShow.radius,stageSpread,camera.aspect):null;photoShow.setSphereOffset(f10Layout?.sphereOffset??0);if(mesh.visible)for(let i=0;i<N;i++){const scatterState=autoShow&&mode==='scatter'?scatterAnchor(i,N,showPhase.elapsed,photoShow.scatterSpeed):null;
 if(scatterState){dummy.position.set(scatterState.x,scatterState.y,scatterState.z);positions[i].lerpVectors(starts[i],dummy.position,e)}
 else positions[i].lerpVectors(starts[i],targets[i],e);
 dummy.position.copy(positions[i]);
 if(mode==='sphere'){
   if(autoShow)dummy.position.multiplyScalar(photoShow.radius/23);
   dummy.position.applyAxisAngle(axis,autoShow?(showPhase.elapsed/1000)*photoShow.rotationSpeed:sec*.14);
   if(autoShow)dummy.position.applyAxisAngle(xAxis,.13*Math.sin((showPhase.elapsed/1000)*.19));
   dummy.position.x=dummy.position.x*stageSpread+(f10Layout?.sphereOffset??0);
 }else dummy.position.x*=stageSpread;dummy.rotation.set(Math.sin(sec*.5+i)*.25,sec*.16+i*.31,Math.cos(sec*.3+i)*.25);const selectedPhoto=matrixPhotoCubes.isPhotoCube(i);
 const alphaPhoto=showPhase&&mode==='text'?showPhase.textFade:1;
 const cover=autoShow&&['sphere','scatter'].includes(mode)&&photoShow.isPhotoCube(i);
 const returnToPortrait=Math.min(1,showPhase?showPhase.elapsed/950:1);
 const baseScale=cover?Math.max(.008,1-e*returnToPortrait):mode==='matrix'&&selectedPhoto?Math.max(.015,1-e*1.25):mode==='text'&&autoShow&&selectedPhoto?Math.max(.015,1-e*alphaPhoto):1;
 const scatterAlpha=scatterState?.alpha??1;
 dummy.scale.setScalar((1+Math.sin(sec+i)*.08)*baseScale*(scatterState?.alpha??1));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;gift.rotation.y=sec*.38;gift.rotation.x=Math.sin(sec*.35)*.1;gift.position.y=Math.sin(sec)*.55;rings.rotation.z=sec*.055;starfield.rotation.z=sec*.008;voxelCloud.update(sec,dt);effects.update(sec,dt);ramVisual.update(sec);ramReference.update(sec,renderScale);ramDepth.update(sec,renderScale);ramSpray.update(sec);portraitMix.update(positions,stageWidth,sec,e);
 if(autoShow)syncShowStatus(showPhase);
 matrixPhotoCubes.update(positions,stageSpread,sec,e,showPhase&&mode==='text'?{fade:showPhase.textFade,photoOffset:showPhase.portraitIndex}:{});
 if(showPhase&&mode!=='text')photoShow.update(showPhase.elapsed,stageSpread,positions);f10Foreground.update(sec);camera.position.z+=((f10Layout?.cameraZ??(mode==='scatter'?65:mode==='sphere'&&autoShow?67:mode==='text'&&autoShow?74:mode==='ramref'?61:mode==='ramdepth'?74:mode==='ramspray'?85:88))-camera.position.z)*(1-Math.exp(-dt*.95));if(f10Layout)camera.position.z=Math.max(camera.position.z,f10Layout.cameraZ);if(qs.has('capture')&&mode==='ramref')camera.position.z=61;
renderer.render(scene,camera);
if(qs.has('capture')&&!window.__ramCaptureSent&&ramReference.ready&&t>6800&&mode==='ramref'){
 window.__ramCaptureSent=true;
 const count=ramReference.photos.count;
 renderer.domElement.toBlob(blob=>{
  if(!blob)return console.warn('Ram capture unavailable');
  fetch('/__ram_capture__?count='+count,{method:'POST',headers:{'Content-Type':'image/png'},body:blob})
   .then(r=>console.info('Ram screenshot',count,r.status)).catch(console.error);
 },'image/png');
}
fpsFrames++;if(t-lastSample>=2500){const fps=Math.round(fpsFrames*1000/(t-lastSample));fpsFrames=0;lastSample=t;if(LOW&&t>8000&&fps<23)slowWindows++;else slowWindows=0;if(slowWindows>=2&&renderScale>.55){renderScale=Math.max(.55,Math.round((renderScale-.1)*100)/100);renderer.setPixelRatio(renderScale);slowWindows=0}if(qs.has('fps')){let hud=document.getElementById('fps-hud');if(!hud){hud=document.createElement('div');hud.id='fps-hud';hud.style.cssText='position:fixed;top:10px;left:10px;z-index:100;border:1px solid #6fe;background:#06172de0;padding:9px 12px;color:#7fecb8;font:14px monospace;border-radius:6px;pointer-events:none';document.body.appendChild(hud)}hud.textContent='Cinema '+quality+' / '+fps+' FPS / '+(paused?'暂停':playbackRate.toFixed(2)+'x')+' / '+Math.round(renderScale*100)+'% render / '+(mode==='ramspray'?ramSpray.count+' portraits ('+ramSpray.settledCount+' docked)':N+' cubes')+' / '+renderer.info.render.calls+' draws'}window.cinemaMetrics={fps,quality,renderScale,instances:N,drawCalls:renderer.info.render.calls,playbackRate,paused,mode,sprayCards:ramSpray.count,spraySettled:ramSpray.settledCount,photoCubes:photoShow.mode?photoShow.count:0,photoShape:photoShow.mesh.geometry.type}}}requestAnimationFrame(draw);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.position.z=innerWidth<800?115:88;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
for(let k of ['text','sphere','matrix','scatter','ram','ramdepth','ramspray','ramref'])document.getElementById(k).onclick=()=>{autoShow=false;morph(k);updatePreviewURL()};
if(!autoShow&&['text','sphere','matrix','scatter','ram','ramdepth','ramspray','ramref'].includes(qs.get('mode'))){
 morph(qs.get('mode'));
}

// The queue and six-digit flip scoreboard are shared with the Canvas 2D fallback.
window.cinemaLottery=window.LotteryFlow.create({
  onStart:()=>{autoShow=false;morph('sphere');},
  onReveal:()=>{},
  onComplete:()=>{morph('text');effects.burst('gold');},
  onReset:()=>{autoShow=true;autoStage=0;simClock=0;morph('text');}
});

document.getElementById('operator-toggle').addEventListener('click',()=>{const open=document.body.classList.toggle('show-operator');document.getElementById('operator-toggle').textContent=open?'收起控制台':'控制台';});
// Photo uploads are session-local and unrelated to winner selection.
const photoInput=document.getElementById('ram-photo-files'),photoStatus=document.getElementById('ram-photo-status');
let photoImportVersion=0;
ramReference.photos.demoReady.then(result=>{if(photoImportVersion===0)photoStatus.textContent=result.demo?'12张演示照片 · 循环贴满曲面（非真实名单）':'演示照片加载失败，暂用小羊占位，可导入照片';});
photoInput.addEventListener('change',async()=>{
 const version=++photoImportVersion;photoStatus.textContent='正在生成照片图集…';
 const selectedMode=mode,files=Array.from(photoInput.files);
 const primary=await ramSpray.importFiles(files);
 if(version!==photoImportVersion||primary.cancelled)return;
 const result=selectedMode==='ramref'
   ?await ramReference.photos.importFiles(files,(done,total)=>{if(version===photoImportVersion)photoStatus.textContent='照片处理 '+done+'/'+total;})
   :primary;
 if(version!==photoImportVersion||result.cancelled)return;
 photoStatus.textContent=result.loaded?'已载入 '+result.loaded+' 张照片'+(result.failed?'，失败 '+result.failed+' 张':'')+(result.limited?'（最多2000张）':''):'没有可读取的图片，保留当前图集';
 photoInput.value='';
 // Keep text/scatter on screen so width and portrait sliders are immediately observable.
 if(['text','scatter','matrix'].includes(selectedMode)||(autoShow&&selectedMode==='sphere'))return;
 autoShow=false;morph(selectedMode==='ramspray'?'ramspray':'ramref');
 if(selectedMode==='ramspray')ramSpray.replay(simClock/1000);
});
const photoRange=document.getElementById('ram-photo-ratio'),photoValue=document.getElementById('ram-photo-value');
function setPhotoCount(count){
 const max=ramReference.photos.maxCount||2000,n=Math.max(0,Math.min(max,Math.round(count/2)*2));
 ramReference.photos.setRatio(n/max);photoRange.value=String(n/max);
 photoValue.textContent=n+' 张照片卡片';
 document.querySelectorAll('[data-photo-count]').forEach(b=>b.classList.toggle('active',Number(b.dataset.photoCount)===n));
 window.ramPhotoStats={visible:n,capacity:max,sourcePortraits:12,mode};
}
photoRange.addEventListener('input',e=>setPhotoCount(Number(e.target.value)*(ramReference.photos.maxCount||2000)));
document.querySelectorAll('[data-photo-count]').forEach(b=>b.addEventListener('click',()=>setPhotoCount(Number(b.dataset.photoCount))));
ramReference.photos.demoReady.then(()=>setPhotoCount(qs.has('photos')?Number(qs.get('photos')):1200));
document.getElementById('ram-photo-reset').addEventListener('click',async()=>{const version=++photoImportVersion;photoStatus.textContent='正在恢复演示照片…';photoInput.value='';const [reference,spray]=await Promise.all([ramReference.photos.reset(),ramSpray.reset()]);if(version===photoImportVersion&&!reference.cancelled&&!spray.cancelled)photoStatus.textContent=reference.demo&&spray.loaded===12?'12张演示照片 · 适用于2027、散射和羊首（非真实名单）':'演示照片加载失败，可重新导入';});

// The spray owns its own time axis but uses the virtual clock for pause and speed.
const spraySlider=document.getElementById('spray-count');
const sprayCountLabel=document.getElementById('spray-count-value');
function syncSprayCount(n){const active=ramSpray.setCount(n);spraySlider.value=String(active);sprayCountLabel.textContent=String(active);if(mode==='ramspray')ramSpray.replay(simClock/1000);}
spraySlider.max=String(quality==='low'?240:quality==='high'?1600:1200);
syncSprayCount(qs.has('sprayCount')?Number(qs.get('sprayCount')):(quality==='low'?240:1200));
spraySlider.addEventListener('input',()=>syncSprayCount(Number(spraySlider.value)));
document.getElementById('spray-replay').addEventListener('click',()=>{autoShow=false;if(mode!=='ramspray')morph('ramspray');ramSpray.replay(simClock/1000);});
// Live 3D spread and photo blend; the rectangular cards retain their aspect ratio.
const widthRange=document.getElementById('stage-width');
const widthValue=document.getElementById('stage-width-value');
const mixRange=document.getElementById('portrait-mix');
const mixValue=document.getElementById('portrait-mix-value');
function updatePreviewURL(){
 const url=new URL(location.href);
 if(autoShow){url.searchParams.delete('mode');url.searchParams.set('autoplay','1')}else{url.searchParams.set('mode',mode);url.searchParams.delete('autoplay')}
 url.searchParams.set('width',stageWidth.toFixed(2));
 url.searchParams.set('mix',String(Math.round(portraitMix.mix*100)));
 url.searchParams.set('count',String(photoShow.count));
 url.searchParams.set('radius',String(photoShow.radius));
 url.searchParams.set('spin',photoShow.rotationSpeed.toFixed(2));
 url.searchParams.set('scatterSpeed',photoShow.scatterSpeed.toFixed(1));
 url.searchParams.set('photoSize',photoShow.photoSize.toFixed(1));
 url.searchParams.set('f10',f10Enabled?'1':'0');
 history.replaceState(null,'',url);
}
function setStageWidth(value){
 stageWidth=bound(Number(value)||1,.65,1.5);
 widthRange.value=String(stageWidth);
 widthValue.textContent=Math.round(stageWidth*100)+'%';
 document.querySelectorAll('[data-stage-width]').forEach(b=>b.classList.toggle('active',Number(b.dataset.stageWidth)===stageWidth));
 updatePreviewURL();
}
function setPortraitMix(value){
 const mix=bound(Number(value)||0,0,100);
 portraitMix.setMix(mix/100);
 matrixPhotoCubes.setMix(autoShow&&mode==='text'?1:mix/100);
 mixRange.value=String(mix);
 mixValue.textContent=Math.round(mix)+'% · '+(mode==='matrix'?matrixPhotoCubes.count:portraitMix.count)+'张';
 updatePreviewURL();
}
widthRange.addEventListener('input',()=>setStageWidth(widthRange.value));
mixRange.addEventListener('input',()=>setPortraitMix(mixRange.value));
document.querySelectorAll('[data-stage-width]').forEach(b=>b.addEventListener('click',()=>setStageWidth(b.dataset.stageWidth)));
for(const [id,targetMode] of [['preview-2027','text'],['preview-scatter','scatter'],['preview-matrix','matrix']]){
 document.getElementById(id).addEventListener('click',()=>{autoShow=false;morph(targetMode);setPortraitMix(Number(mixRange.value));});
}
setStageWidth(stageWidth);
setPortraitMix(initialMix*100);
// Controls for the perpetual photo show. All timing runs on simClock.
const showSettings=[
  ['show-photo-count',n=>photoShow.setCount(n),Number(qs.get('count')||photoShow.count),v=>String(Math.round(v))],
  ['show-ball-radius',n=>photoShow.setRadius(n),Number(qs.get('radius')||photoShow.radius),v=>String(v)],
  ['show-spin-speed',n=>photoShow.setRotationSpeed(n),Number(qs.get('spin')||photoShow.rotationSpeed),v=>v.toFixed(2)+' rad/s'],
  ['show-scatter-speed',n=>photoShow.setScatterSpeed(n),Number(qs.get('scatterSpeed')||photoShow.scatterSpeed),v=>v.toFixed(1)+'/s'],
  ['show-photo-size',n=>{matrixPhotoCubes.setTextPhotoSize(n);return photoShow.setPhotoSize(n)},Number(qs.get('photoSize')||photoShow.photoSize),v=>v.toFixed(1)]
];
for(const [id,setter,defaultValue,formatter] of showSettings){
 const slider=document.getElementById(id),label=document.getElementById(id+'-value');
 slider.max=id==='show-photo-count'?String(quality==='low'?110:quality==='high'?260:190):slider.max;
 function apply(){
  const value=setter(Number(slider.value));
  slider.value=String(value);label.textContent=formatter(value);
  if(id==='show-photo-count'&&autoShow&&mode==='text'){
   matrixPhotoCubes.setMode('text',targets,{showText:true,textLimit:value});
   matrixPhotoCubes.setMix(1);
  }
 }
 slider.value=String(defaultValue);apply();
 slider.addEventListener('input',()=>{apply();updatePreviewURL();});
}
document.getElementById('photo-show-restart').addEventListener('click',()=>{
 autoShow=true;autoStage=0;simClock=0;lastDraw=0;
 morph('text');updatePreviewURL();const url=new URL(location.href);url.searchParams.delete('start');history.replaceState(null,'',url);
});
const f10Button=document.getElementById('f10-toggle');
function syncF10Toggle(){
 f10Foreground.setVisible(f10Enabled&&autoShow&&mode==='sphere');
 f10Button.textContent='F10 组合：'+(f10Enabled?'开启':'关闭');
 f10Button.setAttribute('aria-pressed',String(f10Enabled));
}
f10Button.addEventListener('click',()=>{f10Enabled=!f10Enabled;syncF10Toggle();updatePreviewURL();});
syncF10Toggle();
document.getElementById('photo-show-preview-sphere').addEventListener('click',()=>{
 autoShow=true;autoStage=2;simClock=20000;lastDraw=0;
 morph('sphere');updatePreviewURL();const url=new URL(location.href);url.searchParams.set('start','20');history.replaceState(null,'',url);
});
let lastShowLabel='';
function syncShowStatus(phase){
 const text=phase
   ?(phase.mode==='text'?'2027 · '+(phase.elapsed<5000?'每0.5秒更新头像':'头像逐渐淡出'):
      phase.mode==='scatter'?'3D 照片方块散射 · 持续向外飞出':'立体照片方块球 · 缓慢旋转')
     +' · '+Math.ceil((phase.duration-phase.elapsed)/1000)+'秒后切换'
   :'手动模式 · 点击“从2027重播循环”恢复自动播放';
 if(text!==lastShowLabel){document.getElementById('photo-show-stage').textContent=text;lastShowLabel=text;}
}
// Playback controls are separate from the lottery operator panel, so they remain accessible on projectors.
const speedRange=document.querySelector('#speed-range');
const speedValue=document.querySelector('#speed-value');
const pauseBtn=document.querySelector('#speed-pause');
const speedButtons=[...document.querySelectorAll('[data-speed]')];
function syncSpeedUI(){
  speedRange.value=String(playbackRate);
  speedValue.textContent=playbackRate.toFixed(2)+'×';
  pauseBtn.textContent=paused?'▶ 继续':'⏸ 暂停';
  pauseBtn.setAttribute('aria-pressed',String(paused));
  speedButtons.forEach(b=>b.classList.toggle('active',Number(b.dataset.speed)===playbackRate));
  document.querySelector('#dock-label').textContent=(paused?'已暂停':playbackRate.toFixed(2)+'×')+' · 动画控制';
}
function setSpeed(value){playbackRate=Math.max(.25,Math.min(3,Math.round(Number(value)*20)/20));paused=false;syncSpeedUI();}
speedRange.addEventListener('input',()=>setSpeed(speedRange.value));
speedButtons.forEach(b=>b.addEventListener('click',()=>setSpeed(b.dataset.speed)));
pauseBtn.addEventListener('click',()=>{paused=!paused;syncSpeedUI();});
const presetLabels={galaxy:'银河蓝',neon:'霓虹紫',gold:'鎏金色'};
const presetCycle=['galaxy','neon','gold'];
const presetBtn=document.querySelector('#effect-preset');
presetBtn.addEventListener('click',()=>{
  const preset=presetCycle[(presetCycle.indexOf(effects.palette)+1)%presetCycle.length];
  effects.setPalette(preset);
  presetBtn.textContent='配色：'+presetLabels[preset];
  const color={galaxy:[.52,.23],neon:[.76,.2],gold:[.1,.15]}[preset];
  updateParticleColors();
});
document.querySelector('#effect-burst').addEventListener('click',()=>effects.burst(effects.palette==='gold'?'gold':'neon'));
const intensity=document.querySelector('#effect-intensity');
intensity.addEventListener('input',()=>{effects.setIntensity(Number(intensity.value));ramReference.setIntensity(Number(intensity.value));ramDepth.setIntensity(Number(intensity.value));ramSpray.setIntensity(Number(intensity.value));});
const fullscreenButton=document.querySelector('#cinema-fullscreen');
fullscreenButton?.addEventListener('click',async()=>{
 try{
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(!document.documentElement.requestFullscreen)throw Error('Fullscreen unsupported');
  try{await document.documentElement.requestFullscreen({navigationUI:'hide'});}
  catch{await document.documentElement.requestFullscreen();}
 }catch(err){fullscreenButton.textContent='请使用浏览器全屏';}
});
document.addEventListener('fullscreenchange',()=>{
 if(fullscreenButton)fullscreenButton.textContent=document.fullscreenElement?'⤢ 退出全屏':'⛶ 全屏播放';if(document.fullscreenElement&&document.activeElement===fullscreenButton)fullscreenButton.blur();
});
syncSpeedUI();
if(!mobile&&!['ramref','ramdepth','ramspray'].includes(qs.get('mode')))document.querySelector('#speed-dock').open=true;
window.cinemaControls={get f10Enabled(){return f10Enabled},get f10Visible(){return f10Foreground.visible},get f10ParticleCount(){return f10Foreground.particleCount},get photoShowMode(){return photoShow.mode},get autoShow(){return autoShow},get showConfig(){return {count:photoShow.count,radius:photoShow.radius,spin:photoShow.rotationSpeed,scatterSpeed:photoShow.scatterSpeed,photoSize:photoShow.photoSize}},get ramReferenceReady(){return ramReference.ready},get ramDepthReady(){return ramDepth.ready},setSpeed,morph,setStageWidth,setPortraitMix,burst:(kind='gold')=>effects.burst(kind),get width(){return stageWidth},get avatarCount(){return portraitMix.count},get portraitMix(){return portraitMix.mix},get matrixPhotoCubes(){return matrixPhotoCubes.count},get speed(){return playbackRate},get paused(){return paused}};
