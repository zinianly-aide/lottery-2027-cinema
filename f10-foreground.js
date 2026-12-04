// F10 foreground: true volumetric F/1 voxel glyphs.
// The rotating portrait sphere forms the 0; no flat HTML, sprite, or thin tubes.
export const F10_LETTER_PATHS = Object.freeze([
  [[-51,-18],[-51,18]], // F vertical
  [[-51,18],[-34,18]],  // F upper stroke
  [[-51,2],[-37,2]],   // F middle stroke
  [[-29,11],[-23,18]], // 1 angled head
  [[-23,18],[-23,-18]],// 1 vertical
  [[-30,-18],[-15,-18]]// 1 horizontal foot
]);
export const F10_FRONT_Z = 12;
export const F10_VOXEL_STROKE_RADIUS = 2.25;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const noise=n=>{const q=Math.sin(n*78.31+29.47)*43758.5453;return q-Math.floor(q)};
function segmentDistance(x,y,path){
 const [a,b]=path,dx=b[0]-a[0],dy=b[1]-a[1];
 const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
export function createF10VoxelPoints(quality='medium'){
 const cell=quality==='low'?1.28:quality==='high'?.78:1.0;
 const out=[],layers=[-1.35,-.28,.78];
 let id=0;
 for(let y=-21;y<=21;y+=cell){
  for(let x=-54.5;x<=-12.5;x+=cell){
   const d=Math.min(...F10_LETTER_PATHS.map(p=>segmentDistance(x,y,p)));
   if(d>F10_VOXEL_STROKE_RADIUS)continue;
   for(let depth=0;depth<layers.length;depth++){
    const n=noise(id+depth*947);
    if(depth===0&&n<.12)continue;
    out.push({x:x+(n-.5)*cell*.17,y:y+(noise(id+61)-.5)*cell*.12,
      z:F10_FRONT_Z+layers[depth]+(noise(id+79)-.5)*.17,
      shade:depth,variation:n,cell,edge:d/F10_VOXEL_STROKE_RADIUS});
   }
   id++;
  }
 }
 return out;
}
export function getF10Layout(radius=25,width=1,aspect=16/9,fov=55){
 const spread=clamp(Number(width)||1,.65,1.5);
 const r=clamp(Number(radius)||25,14,32);
 // Leave an intentional 4~6 unit gap between the thick 1 and sphere silhouette.
 const sphereOffset=r*spread-10;
 const rightmost=sphereOffset+r*spread;
 const tanHalf=Math.tan(fov*Math.PI/360)*Math.max(.25,aspect);
 // Different depths require separate frustum checks: the sphere's near side
 // can clip even when the F1 letters are completely inside the frame.
 const letterFit=F10_FRONT_Z+5+(55+7)/tanHalf;
 const sphereFit=r+5+(rightmost+7)/tanHalf;
 const cameraZ=Math.max(92,letterFit,sphereFit);
 return {sphereOffset,cameraZ,leftmost:-55,rightmost};
}
export function createF10Foreground(T,scene,{quality='medium'}={}){
 const group=new T.Group();group.name='F10-Volumetric-Voxel-Letters';group.visible=false;group.scale.setScalar(.94);scene.add(group);
 const points=createF10VoxelPoints(quality);
 const cubeGeom=new T.BoxGeometry(.96,.96,.86);
 const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:false,depthWrite:true});
 const cubes=new T.InstancedMesh(cubeGeom,mat,points.length);
 cubes.frustumCulled=false;cubes.renderOrder=23;cubes.instanceMatrix.setUsage(T.StaticDrawUsage);
 group.add(cubes);
 const obj=new T.Object3D(),color=new T.Color();
 for(let i=0;i<points.length;i++){
  const p=points[i],n=p.variation;
  obj.position.set(p.x,p.y,p.z);
  obj.rotation.set((n-.5)*.16,(noise(i+37)-.5)*.2,(noise(i+97)-.5)*.11);
  const s=p.cell*(.96+.18*n);
  obj.scale.set(s,s,.9+p.shade*.08);
  obj.updateMatrix();cubes.setMatrixAt(i,obj.matrix);
  const front=p.shade===2,side=p.shade===1;
  // Weight of F and 1 is consistent; cyan F and violet 1 distinguish glyphs.
  const letterMix=clamp((p.x+36)/18,0,1);
  if(front)color.setRGB(.17+.16*n+letterMix*.28,.60+.13*n-letterMix*.24,.87+.08*n);
  else if(side)color.setRGB(.19+.13*n+letterMix*.15,.29+.10*n-letterMix*.05,.70+.14*n);
  else color.setRGB(.06+.09*n+letterMix*.08,.14+.07*n,.40+.16*n);
  if(p.edge>.77)color.multiplyScalar(.70+.25*n);
  cubes.setColorAt(i,color);
 }
 cubes.instanceMatrix.needsUpdate=true;cubes.instanceColor.needsUpdate=true;
 // Sparse accent sparks are also 3D cubes, not a flat text overlay.
 const sparkPoints=points.filter((p,i)=>p.shade===2&&noise(i+811)>.87);
 const sparkGeom=new T.BoxGeometry(.28,.28,.28);
 const sparkMat=new T.MeshBasicMaterial({color:0xd7f6ff,transparent:true,opacity:.77,depthWrite:false});
 const sparks=new T.InstancedMesh(sparkGeom,sparkMat,sparkPoints.length);
 sparks.frustumCulled=false;sparks.renderOrder=24;group.add(sparks);
 for(let i=0;i<sparkPoints.length;i++){
  const p=sparkPoints[i];obj.position.set(p.x,p.y,p.z+.84);obj.rotation.set(0,0,.3);
  obj.scale.setScalar(.65+noise(i+13)*1.0);obj.updateMatrix();sparks.setMatrixAt(i,obj.matrix);
 }
 sparks.instanceMatrix.needsUpdate=true;
 let active=false;
 function setVisible(v){active=!!v;group.visible=active;}
 function update(time){
  if(!active)return;
  group.position.y=Math.sin(time*.5)*.16;
  group.rotation.y=Math.sin(time*.24)*.015;
  sparkMat.opacity=.64+.15*Math.sin(time*1.1);
 }
 return {setVisible,update,get visible(){return group.visible},get group(){return group},
  get particleCount(){return points.length},get sparkCount(){return sparkPoints.length},
  dispose(){scene.remove(group);cubes.geometry.dispose();cubes.material.dispose();sparks.geometry.dispose();sparks.material.dispose();}};
}
