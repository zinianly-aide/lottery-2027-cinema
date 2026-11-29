const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=p=>pathToFileURL(path.resolve(__dirname,'..',p)).href;
(async()=>{
  const T=await import(file('vendor/three.module.js'));
  const {HORN_PHASE,SPRAY_PHASE,createHornTracks,createPortraitCloud,createExitToCloudCurve,getHornPose}=await import(file('ram-spray-motion.js'));
  const tracks=createHornTracks(T);
  for(let side=0;side<2;side++){
    const track=tracks[side],world=new T.Vector3(),epsilon=1e-5;
    assert(track.length===253);
    assert(track.every((p,i)=>i===0||p.distanceTo(track[i-1])>1e-5),'horn tracks cannot pause at duplicated segment joints');
    const cloud=createPortraitCloud(1200),destination=cloud[side];
    const exit=createExitToCloudCurve(T,track,destination);
    getHornPose(track,1,side,world);
    assert(world.distanceTo(exit.getPoint(0))<1e-7,'horn must connect exactly to spray');
    const pre=new T.Vector3();getHornPose(track,1-epsilon,side,pre);
    const left=world.clone().sub(pre).multiplyScalar(1/(HORN_PHASE*epsilon));
    const right=exit.getPoint(epsilon).sub(world).multiplyScalar(1/(SPRAY_PHASE*epsilon));
    assert(left.distanceTo(right)<2, 'speed/direction discontinuity at horn exit');
    assert(exit.getPoint(1).distanceTo(new T.Vector3(destination.x,destination.y,destination.z))<1e-7);
    assert(exit.getPoint(1).distanceTo(exit.getPoint(1-1e-5))<.00002,'dock must have zero ending speed');
  }
  for(const count of [120,240,800,1200,1600]){
    const cloud=createPortraitCloud(count);
    assert.equal(cloud.length,count);
    assert.equal(cloud.filter(x=>x.side===-1).length,count/2);
    assert.equal(cloud.filter(x=>x.side===1).length,count/2);
    assert(cloud.every(x=>Number.isFinite(x.x+x.y+x.z+x.scale)&&Math.abs(x.x)>27&&Math.abs(x.y)<31));
    assert(new Set(cloud.map(x=>x.x.toFixed(1))).size>count/3,'cloud must not form fixed grid columns');
    const bound=Math.max(...cloud.map(x=>Math.abs(x.x)));
    assert(bound<70,'photos must fit widescreen frustum at the settled Z depth');
  }
  // Exercise the real class against Three.js without requiring a WebGL context.
  const ctx={clearRect(){},fillRect(){},fillText(){},drawImage(){}};
  global.document={createElement(tag){assert.equal(tag,'canvas');return {width:1,height:1,getContext(){return ctx}}}};
  global.Image=class {set src(_value){}};
  const {createRamSpray}=await import(file('ram-spray.js'));
  const scene=new T.Scene(),parent=new T.Group();scene.add(parent);
  const spray=createRamSpray(T,scene,{quality:'low',parent});
  const cards=parent.children.find(c=>c.isInstancedMesh);
  assert(cards,'photos must inherit the moving sheep parent');
  spray.setCount(240);spray.setVisible(true,0);
  spray.update(1.1);assert.equal(cards.count,0);
  spray.update(6);assert(cards.count>0);
  spray.update(20);assert.equal(spray.settledCount,240);
  const uploads=cards.instanceMatrix.version;
  spray.update(21);assert.equal(cards.instanceMatrix.version,uploads,'docked cards must not re-upload matrices');
  parent.rotation.y=.07;parent.position.y=.2;parent.updateMatrixWorld(true);
  assert.equal(cards.parent,parent,'ram and photos must share a scene transform');
  spray.replay(21);spray.update(22.4);
  assert(spray.settledCount<240,'replay must reset docking state');
  spray.dispose();assert(!parent.children.includes(cards));
  console.log('PASS C1 horn-to-spray continuity, zero-speed docking, organic photo-cloud bounds, transform sync, frozen matrices, replay');
})().catch(e=>{console.error(e);process.exitCode=1});
