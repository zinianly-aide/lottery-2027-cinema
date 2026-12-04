// The photo sphere is the 0 in F10. Foreground F and 1 are neon voxel outlines.
// Paths are explicit (font independent), so the silhouette remains legible on projectors.
export const F10_LETTER_PATHS = Object.freeze([
  [[-49,-15],[-49,16]], // F stem
  [[-49,16],[-32,16]],  // F top
  [[-49,2],[-35,2]],   // F crossbar
  [[-29,10],[-24,16]], // 1 top slant
  [[-24,16],[-24,-15]],// 1 stem
  [[-30,-15],[-18,-15]]// 1 foot
]);
export const F10_FRONT_Z = 23;
// Position the 0 to the right of F1 with constant visual spacing, and move the
// camera back only as much as needed to preserve the complete F10 on small screens.
export function getF10Layout(radius=24,width=1,aspect=16/9,fov=55){
 const spread=Math.max(.65,Math.min(1.5,Number(width)||1));
 const r=Math.max(14,Math.min(32,Number(radius)||24));
 const sphereOffset=r*spread-7;
 const rightmost=sphereOffset+r*spread;
 const neededHalfWidth=Math.max(53,rightmost)+6;
 const cameraZ=Math.max(88,F10_FRONT_Z+7+neededHalfWidth/(Math.tan(fov*Math.PI/360)*Math.max(.25,aspect)));
 return {sphereOffset,cameraZ,leftmost:-50,rightmost};
}
export function createF10Foreground(T,scene,{quality='medium'}={}){
 const group=new T.Group();group.name='F10-Neon-Particle-Letters';group.visible=false;scene.add(group);
 const strokes=[],points=[];
 const density=quality==='low'?1.25:quality==='high'?.47:.7;
 for(let k=0;k<F10_LETTER_PATHS.length;k++){
  const coords=F10_LETTER_PATHS[k],start=new T.Vector3(coords[0][0],coords[0][1],F10_FRONT_Z),end=new T.Vector3(coords[1][0],coords[1][1],F10_FRONT_Z);
  const len=start.distanceTo(end),parts=Math.max(6,Math.ceil(len/density));
  const curve=new T.LineCurve3(start,end);
  const tube=new T.Mesh(new T.TubeGeometry(curve,parts,.12,5,false),new T.MeshBasicMaterial({color:k%3===0?0x67eaff:0xd89aff,transparent:true,opacity:.65,depthWrite:false}));
  tube.renderOrder=21;group.add(tube);strokes.push(tube);
  for(let j=0;j<=parts;j++){
   const p=curve.getPoint(j/parts),noise=Math.sin((k+1)*89.41+j*34.7);
   points.push({position:p,seed:noise,k});
  }
 }
 const geom=new T.BoxGeometry(.42,.42,.30);
 const mat=new T.MeshPhongMaterial({color:0xdffaff,emissive:0x14549a,shininess:95,transparent:true,opacity:.88,depthWrite:false});
 const cubes=new T.InstancedMesh(geom,mat,points.length);cubes.frustumCulled=false;cubes.renderOrder=22;group.add(cubes);
 const obj=new T.Object3D();const neon=[0x7aefff,0xccadff,0xff78cb];
 for(let i=0;i<points.length;i++){
  const {position,seed,k}=points[i];
  obj.position.copy(position);obj.position.z+=seed*.7;
  obj.rotation.set(seed*.23,seed*.26,seed*.17);
  const size=.7+.45*Math.abs(seed);obj.scale.setScalar(size);obj.updateMatrix();cubes.setMatrixAt(i,obj.matrix);
  cubes.setColorAt(i,new T.Color(neon[k%neon.length]));
 }
 cubes.instanceMatrix.needsUpdate=true;cubes.instanceColor.needsUpdate=true;
 let active=false;
 function setVisible(v){active=!!v;group.visible=active;}
 function update(time){
  if(!active)return;
  const drift=Math.sin(time*.6)*.24;
  group.position.y=drift;
  group.rotation.y=Math.sin(time*.29)*.025;
  mat.opacity=.78+.14*Math.sin(time*.9);
  for(let i=0;i<strokes.length;i++)strokes[i].material.opacity=.54+.14*Math.sin(time*.78+i);
 }
 return {setVisible,update,get visible(){return group.visible},get group(){return group},get particleCount(){return points.length},
  dispose(){scene.remove(group);cubes.geometry.dispose();cubes.material.dispose();for(const t of strokes){t.geometry.dispose();t.material.dispose();}}};
}
