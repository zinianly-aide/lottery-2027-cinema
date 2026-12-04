const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=n=>pathToFileURL(path.resolve(__dirname,'..',n)).href;
(async()=>{
 const T=await import(file('vendor/three.module.js'));
 const {F10_LETTER_PATHS,F10_FRONT_Z,getF10Layout,createF10Foreground}=await import(file('f10-foreground.js'));
 assert.equal(F10_LETTER_PATHS.length,6);
 assert(F10_LETTER_PATHS.flat(1).every(p=>p.length===2&&p.every(Number.isFinite)));
 assert(F10_FRONT_Z>20,'F1 should sit in front of the ball');
 // F and 1 must remain visibly separated from the ball outline in all presets.
 for(const [r,spread,aspect] of [[24,1,16/9],[25,1.5,16/9],[14,.65,16/9],[32,1.5,16/9],[24,1,9/16],[24,1,4/3]]){
  const v=getF10Layout(r,spread,aspect);
  assert(Math.abs(v.sphereOffset-r*spread+7)<1e-9);
  const sphereLeft=v.sphereOffset-r*spread;
  assert(sphereLeft>-18+5,`ball must not obscure 1: ${sphereLeft}`);
  const halfWidth=(v.cameraZ-F10_FRONT_Z)*Math.tan(55*Math.PI/360)*aspect;
  assert(halfWidth>Math.abs(v.leftmost)+2,'F1 should not be cropped');
  assert((v.cameraZ-28)*Math.tan(55*Math.PI/360)*aspect>v.rightmost+2,'ball must fit the image at the near side');
 }
 const scene=new T.Scene();
 for(const q of ['low','medium','high']){
  const overlay=createF10Foreground(T,scene,{quality:q});
  assert.equal(overlay.visible,false);
  assert.equal(overlay.group.name,'F10-Neon-Particle-Letters');
  assert(overlay.particleCount>60,'letter particle strokes should have enough detail');
  const tubes=overlay.group.children.filter(x=>x.geometry?.type==='TubeGeometry');
  const cubes=overlay.group.children.filter(x=>x.isInstancedMesh);
  assert.equal(tubes.length,F10_LETTER_PATHS.length);
  assert.equal(cubes.length,1);
  assert.equal(cubes[0].count,overlay.particleCount);
  assert.equal(cubes[0].geometry.type,'BoxGeometry');
  overlay.setVisible(true);assert(overlay.visible);overlay.update(2.3);
  assert(overlay.group.position.y!==0);
  assert(overlay.group.position.z===0,'individual paths provide foreground depth');
  overlay.setVisible(false);assert(!overlay.visible);overlay.dispose();
  assert(!scene.children.includes(overlay.group));
 }
 const app=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
 const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
 assert(html.includes('id="f10-toggle"'));
 assert(app.includes("f10Enabled=qs.get('f10')!=='0'"));
 assert(app.includes("f10Foreground.setVisible(autoShow&&k==='sphere'&&f10Enabled)"));
 assert(app.includes('getF10Layout(photoShow.radius,stageSpread,camera.aspect)'));
 assert(app.includes('photoShow.setSphereOffset(f10Layout?.sphereOffset??0)'));
 assert(app.includes('f10Foreground.update(sec)'));
 assert(app.includes("url.searchParams.set('f10',f10Enabled?'1':'0')"));
 assert(app.includes('get f10Visible()'));
 console.log('PASS F1 voxel outlines, F10 layout, mobile camera fit, sphere sync, toggle and mode transitions');
})().catch(err=>{console.error(err);process.exitCode=1});
