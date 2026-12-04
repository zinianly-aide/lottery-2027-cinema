const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=n=>pathToFileURL(path.resolve(__dirname,'..',n)).href;
(async()=>{
 const T=await import(file('vendor/three.module.js'));
 const {SHOW_SEGMENT_MS,getShowPhase,sphereAnchor,scatterAnchor,createAutoPhotoShow}=await import(file('photo-show.js'));
 assert.equal(SHOW_SEGMENT_MS,10000);
 const cases=[[0,'text',0,0,1],[499,'text',0,0,1],[500,'text',0,1,1],
  [4500,'text',0,9,1],[5000,'text',0,9,1],
  [7500,'text',0,9,null],[9700,'text',0,9,0],
  [9999,'text',0,9,0],[10000,'scatter',1,0,0],
  [19999,'scatter',1,9,0],[20000,'sphere',2,0,0],
  [29999,'sphere',2,9,0],[30000,'scatter',3,0,0],
  [40000,'sphere',4,0,0],[120000,'sphere',12,0,0]];
 for(const [ms,mode,index,photoCycle,fade] of cases){
  const phase=getShowPhase(ms);
  assert.equal(phase.mode,mode,'mode at '+ms);
  assert.equal(phase.index,index,'stage index '+ms);
  if(mode==='text'){assert.equal(phase.portraitIndex,photoCycle);
   if(fade!==null)assert(Math.abs(phase.textFade-fade)<1e-9,'fade at '+ms);
   else assert(phase.textFade>0&&phase.textFade<1);}
 }
 assert(getShowPhase(7500).textFade>0&&getShowPhase(9000).textFade<getShowPhase(7500).textFade);
 const pts=Array.from({length:88},(_,i)=>sphereAnchor(i,88));
 assert(pts.every(p=>Math.abs(Math.hypot(p.x,p.y,p.z)-1)<1e-9));
 const v1=scatterAnchor(7,88,1500,6),v2=scatterAnchor(7,88,3500,6);
 assert(v2.phase>v1.phase,'photos keep moving outward');
 assert(Math.hypot(v2.x,v2.y)>Math.hypot(v1.x,v1.y),'scatter should expand continuously');
 assert(scatterAnchor(7,88,0,6).alpha>=0);
 const scene=new T.Scene(),texture=new T.Texture(),camera=new T.PerspectiveCamera(55,16/9,.1,250);
 camera.position.z=67;camera.lookAt(0,0,0);
 let sources=12;
 for(const quality of ['low','medium','high']){
  const show=createAutoPhotoShow(T,scene,{quality,atlas:texture,getSourceCount:()=>sources,camera});
  const cards=show.mesh;
  assert(cards.isInstancedMesh);
  assert.equal(cards.geometry.type,'BoxGeometry','photo instances must be real cubes, not 2D planes');
  assert(cards.geometry.parameters.depth>0,'photo face must have 3D thickness');
  assert(cards.material.fragmentShader.includes('vNormal.z>.95'),'only front face should sample the portrait');
  assert(cards.material.fragmentShader.includes('color=neon*'),'side faces must retain blue/purple neon');
  assert.equal(cards.material.uniforms.atlas.value,texture);
  assert(cards.geometry.getAttribute('instanceOpacity').isInstancedBufferAttribute);
  assert.equal(cards.count,0);
  show.setMode('sphere',1350);show.update(4500);
  const embedded=show.photoCubeIndices;
  assert.equal(embedded.length,show.count);
  assert(embedded.every(i=>show.isPhotoCube(i)));
  assert(new Set(embedded).size===embedded.length,'each photo occupies its own particle index');
  assert([0,1,2,3,4,5].some(i=>!show.isPhotoCube(i)),'ordinary particles must remain visible');
  assert.equal(cards.visible,true);assert.equal(cards.count,show.count);
  assert(cards.instanceMatrix.version>0);
  const mat=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
  cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  const size=show.photoSize;assert(scale.x>size*.6&&scale.x<size*1.1);
  const firstPos=p.clone();
  show.setRotationSpeed(.25);show.update(7500);cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  assert(firstPos.distanceTo(p)>.2,'photo sphere must rotate gradually');
  show.setRadius(30);show.update(7500);cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  assert(p.length()>20,'radius slider changes position');
  show.setCount(40);assert.equal(cards.count,40);
  show.setPhotoSize(4.8);show.update(3500);cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  assert(scale.x>2.8,'photo size controls visible card geometry');
  sources=120;show.update(3500);assert.equal(cards.material.uniforms.loaded.value,120);
  show.setMode('scatter',1350);assert.equal(cards.count,40);
  show.setScatterSpeed(10);show.update(2200);cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  const old=p.clone();show.update(2600);cards.getMatrixAt(0,mat);mat.decompose(p,q,scale);
  assert(p.distanceTo(old)>.1,'photos scatter constantly');
  show.setMode('text');assert.equal(cards.visible,false);
  show.dispose();assert(!scene.children.includes(cards));
 }
 const source=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
 const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
 for(const item of ['getShowPhase(simClock)','photoShow.update(showPhase.elapsed,stageSpread,positions)',"autoShow?getShowPhase(simClock).mode:'scatter'",
    "voxelCloud.setVisible(k==='scatter')","gift.visible=k==='sphere'&&!autoShow",
    'showPhase.textFade','showPhase.portraitIndex','showSettings','getShowPhase(simClock).mode']){
  assert(source.includes(item),'app integration missing: '+item);
 }
 for(const id of ['photo-show-restart','photo-show-preview-sphere','show-photo-count','show-ball-radius','show-spin-speed','show-scatter-speed','show-photo-size']){
  assert(html.includes('id="'+id+'"'),'control '+id+' missing');
 }
 // 2027 photo tiles are actual textured cubes, not overlaid 2D text boxes.
 const {createMatrixPhotoCubes}=await import(file('matrix-photo-cubes.js'));
 const targets=Array.from({length:600},(_,i)=>new T.Vector3((i%50-24)*1.3,(Math.floor(i/50)-5.5)*1.1,0));
 const tiles=createMatrixPhotoCubes(T,scene,{quality:'medium',atlas:texture,getSourceCount:()=>12});
 tiles.setMode('text',targets,{showText:true,textLimit:80});tiles.setMix(1);
 assert(tiles.count>10&&tiles.count<=80);
 tiles.update(targets,1,4.5,1,{photoOffset:9,fade:1});
 assert.equal(tiles.photoOffset,9);assert.equal(tiles.opacity,1);
 tiles.update(targets,1,7.5,1,{photoOffset:9,fade:.5});
 assert.equal(tiles.opacity,.5);
 tiles.update(targets,1,9.9,1,{photoOffset:9,fade:0});
 assert.equal(tiles.mesh.count,0,'portrait cubes must vanish after 2027 fade');
 tiles.dispose();
 console.log('PASS intro 2027 0.5s photo cycling and 5–10s fade, eternal 10s alternating scatter/sphere, atlas instancing, size/count/speed controls, sphere and scatter movement');
})().catch(err=>{console.error(err);process.exitCode=1});
