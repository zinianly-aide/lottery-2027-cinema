const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=name=>pathToFileURL(path.resolve(__dirname,'..',name)).href;
(async()=>{
 const T=await import(file('vendor/three.module.js'));
 const {selectMatrixPhotoCubes,createMatrixPhotoCubes}=await import(file('matrix-photo-cubes.js'));
 for(const [total,limit] of [[850,160],[1350,320],[2000,450]]){
  const cols=Math.round(Math.sqrt(total*1.5)),rows=Math.ceil(total/cols);
  const target=Array.from({length:total},(_,i)=>new T.Vector3(
    (i%cols-(cols-1)/2)*1.24,((rows-1)/2-Math.floor(i/cols))*1.16,Math.sin(i*.11)*3
  ));
  const selected=selectMatrixPhotoCubes(target,limit),again=selectMatrixPhotoCubes(target,limit);
  assert.deepEqual(selected,again,'photo indexes should not jump around when switching modes');
  assert(selected.length>limit*.50 && selected.length<=limit,'should cover matrix evenly with some empty cubes');
  const indexes=new Set(selected.map(x=>x.index));
  assert.equal(indexes.size,selected.length,'no duplicate instance slots');
  for(let i=0;i<selected.length;i++)for(let j=0;j<i;j++)
   assert((selected[i].x-selected[j].x)**2+(selected[i].y-selected[j].y)**2>=1.87**2-1e-7,'photo cubes must not overlap');
  const atlas=new T.Texture(),scene=new T.Scene();let sourceCount=12;
  const effect=createMatrixPhotoCubes(T,scene,{quality:total===850?'low':total===1350?'medium':'high',atlas,getSourceCount:()=>sourceCount});
  const cube=effect.mesh;
  assert.equal(cube.type,'Mesh','InstancedMesh should present as mesh');
  assert(cube.isInstancedMesh&&cube.geometry.type==='BoxGeometry','must use real 3D boxes');
  assert(Math.abs(cube.geometry.parameters.width-cube.geometry.parameters.height)<1e-9,'square atlas portraits should not be stretched');
  assert(cube.material.vertexShader.includes('vNormal=normal'),'must shade photo front vs colored sides');
  assert(cube.material.fragmentShader.includes('vNormal.z>.95'),'front face must receive portrait');
  assert.strictEqual(cube.material.uniforms.atlas.value,atlas,'atlas must be shared and not duplicated');
  effect.setMix(.35);
  effect.setMode('matrix',target);
  const expected=Math.round(selected.length*.35);
  assert.equal(effect.count,expected,'mix slider should control photo cube coverage');
  assert.equal(cube.count,expected);
  const highlighted=selected.slice(0,expected);
  assert(highlighted.every(x=>effect.isPhotoCube(x.index)),'selected original cubes should be replaced');
  assert.equal([...Array(total).keys()].filter(i=>effect.isPhotoCube(i)).length,expected);
  const drawn=target.map(p=>p.clone());
  effect.update(drawn,1,2,1);
  const a=new T.Matrix4(),b=new T.Matrix4(),posA=new T.Vector3(),posB=new T.Vector3();
  const rot=new T.Quaternion(),scaleA=new T.Vector3(),scaleB=new T.Vector3();
  cube.getMatrixAt(0,a);a.decompose(posA,rot,scaleA);
  effect.update(drawn,1.3,2,1);
  cube.getMatrixAt(0,b);b.decompose(posB,rot,scaleB);
  assert(Math.abs(posB.x-posA.x*1.3)<5e-5,'live width must spread cube positions');
  assert(Math.abs(scaleB.x-scaleA.x)<1e-5&&Math.abs(scaleB.y-scaleA.y)<1e-5,'face must not stretch');
  sourceCount=48;effect.update(drawn,1.3,3,1);
  assert.equal(cube.material.uniforms.loaded.value,48,'new imported source portraits should appear in matrix');
  effect.setMix(0);assert.equal(effect.count,0);assert.equal(cube.visible,false);
  effect.setMix(1);assert.equal(effect.count,selected.length);
  effect.setMode('text',target);assert.equal(effect.count,0);
  assert.equal([...Array(total).keys()].filter(i=>effect.isPhotoCube(i)).length,0,'switching modes restores original cubes');
  effect.dispose();assert(!scene.children.includes(cube));
 }
 const app=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
 const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
 for(const piece of [
  "matrixPhotoCubes.setMode(k,targets,{showText:autoShow&&k==='text',textLimit:photoShow.count})",
  "matrixPhotoCubes.setMix(autoShow&&mode==='text'?1:mix/100)",
  "matrixPhotoCubes.update(positions,stageSpread,sec,e,showPhase&&mode==='text'?",
  "matrixPhotoCubes.isPhotoCube(i)",
  "['preview-matrix','matrix']",
  "['text','scatter','matrix'].includes(selectedMode)"
 ])assert(app.includes(piece),piece+' app integration missing');
 assert(html.includes('id="preview-matrix"'));
 console.log('PASS matrix 3D portrait cubes, photo front+neon sides, atlas reuse, spacing, live width without distortion, density switch, mode reset');
})().catch(err=>{console.error(err);process.exitCode=1});
