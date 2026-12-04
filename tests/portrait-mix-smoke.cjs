const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=p=>pathToFileURL(path.resolve(__dirname,'..',p)).href;
(async()=>{
 const T=await import(file('vendor/three.module.js'));
 const {selectPortraitAnchors,createPortraitMix}=await import(file('portrait-mix.js'));
 const targets=Array.from({length:1200},(_,i)=>new T.Vector3((i%60-29.5)*.95,(Math.floor(i/60)-9.5)*1.18,(i%13-6)*.2));
 for(const mode of ['scatter','text']){
  const a=selectPortraitAnchors(mode,targets,95),b=selectPortraitAnchors(mode,targets,95);
  assert.deepEqual(a,b,'anchored placement should be deterministic');
  assert(a.length>30&&a.length<=95);
  const minGap=mode==='text'?2.45:4;
  for(let i=0;i<a.length;i++)for(let j=0;j<i;j++)assert((a[i].x-a[j].x)**2+(a[i].y-a[j].y)**2>minGap*minGap,'overlapping portrait nodes');
 }
 assert.deepEqual(selectPortraitAnchors('ram',targets,40),[]);
 const scene=new T.Scene(),atlas=new T.Texture();let sourceCount=12;
 const module=createPortraitMix(T,scene,{quality:'medium',atlas,getSourceCount:()=>sourceCount});
 const mesh=scene.children.find(c=>c.isInstancedMesh);
 assert(mesh&&mesh.material.uniforms.atlas.value===atlas);
 module.setMode('text',targets);module.setMix(.35);
 assert(module.count>0&&module.count<50);
 module.update(targets,1,1,1);
 let p1=new T.Vector3(),q=new T.Quaternion(),s1=new T.Vector3(),p2=new T.Vector3(),s2=new T.Vector3();
 const matrix=new T.Matrix4();mesh.getMatrixAt(0,matrix);matrix.decompose(p1,q,s1);
 module.update(targets,1.3,2,1);
 mesh.getMatrixAt(0,matrix);matrix.decompose(p2,q,s2);
 assert(Math.abs(p2.x-p1.x*1.3)<1e-6,'width control should spread positions');
 assert(Math.abs(s2.x-s1.x)<1e-6&&Math.abs(s2.y-s1.y)<1e-6,'width control must NOT stretch faces');
 module.setMix(0);assert.equal(mesh.count,0);
 module.setMix(1);assert(module.count>40&&module.count<=84);
 sourceCount=48;module.update(targets,.85,3,.5);assert.equal(mesh.material.uniforms.loaded.value,48);
 assert(Math.abs(mesh.material.uniforms.alpha.value-.41)<1e-9,'portraits should fade in during glyph gathering');
 module.setMode('scatter',targets);assert(module.count>40);
 module.setMode('ram',targets);assert.equal(module.count,0);
 module.dispose();assert(!scene.children.includes(mesh));
 console.log('PASS holographic portrait anchors, scatter/text mix, width live updates without face stretch, atlas reuse, transition fade');
 // Test control presence and wiring too.
 const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),app=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
 for(const id of ['stage-width','portrait-mix','preview-2027','preview-scatter','stage-width-value','portrait-mix-value'])
  assert(html.includes('id="'+id+'"'),id+' control missing');
 assert(app.includes("portraitMix.setMode(autoShow&&['text','scatter','sphere'].includes(k)?'none':k,targets)"), 'mode integration missing');
 assert(app.includes('portraitMix.update(positions,stageWidth,sec,e)'),'live update missing');
 assert(app.includes('dummy.position.x*=stageSpread'),'width should use particle positions');
 assert(app.includes("['text','scatter','matrix','sphere'].includes(mode)?stageWidth:1"),'width must not distort separate sheep silhouette');
 assert(app.includes("ramSpray.importFiles(files)"),'shared avatar import missing');
})().catch(e=>{console.error(e);process.exitCode=1});
