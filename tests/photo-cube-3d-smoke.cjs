const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const from=n=>pathToFileURL(path.resolve(__dirname,'..',n)).href;
(async()=>{
 const T=await import(from('vendor/three.module.js'));
 const {createAutoPhotoShow,sphereAnchor,scatterAnchor}=await import(from('photo-show.js'));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.1,250);
 camera.position.z=67;camera.lookAt(0,0,0);
 const atlas=new T.Texture(),N=1350;
 const photo=createAutoPhotoShow(T,scene,{quality:'medium',atlas,camera,getSourceCount:()=>12});
 const mesh=photo.mesh;
 assert(mesh.isInstancedMesh&&mesh.geometry.type==='BoxGeometry');
 assert(mesh.geometry.parameters.depth>.1);
 assert(mesh.material.vertexShader.includes('vNormal=normal'));
 assert(mesh.material.fragmentShader.includes('vNormal.z>.95'),'portrait on front face');
 assert(mesh.material.fragmentShader.includes('color=neon*'),'neon sides');
 assert.equal(mesh.material.uniforms.atlas.value,atlas);
 photo.setMode('sphere',N);photo.setRadius(24);photo.setRotationSpeed(.12);photo.setCount(90);
 const ids=photo.photoCubeIndices;
 assert.equal(ids.length,90);
 assert(new Set(ids).size===ids.length);
 const suppressed=Array.from({length:N},(_,i)=>i).filter(i=>photo.isPhotoCube(i));
 assert(suppressed.length>=90&&suppressed.length<450,'keep ordinary 3D particle cubes around photos');
 const points=Array.from({length:N},(_,i)=>{
  const p=sphereAnchor(i,N);return new T.Vector3(p.x*23,p.y*23,p.z*23);
 });
 const step=5000,width=1.25;
 photo.update(step,width,points);
 assert.equal(mesh.count,90);
 const matrix=new T.Matrix4(),position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3();
 const k=5;mesh.getMatrixAt(k,matrix);matrix.decompose(position,quaternion,scale);
 const p=points[ids[k]],a=step/1000*photo.rotationSpeed,ca=Math.cos(a),sa=Math.sin(a);
 const ax=p.x*ca+p.z*sa,az=p.z*ca-p.x*sa;
 const tilt=.13*Math.sin(step/1000*.19),cy=Math.cos(tilt),sy=Math.sin(tilt);
 assert(Math.abs(position.x-(24/23)*ax*width)<.0001,'face shares base particle X/Y rotation and stage width');
 assert(Math.abs(position.y-(24/23)*(p.y*cy-az*sy))<.0001);
 assert(Math.abs(position.z-(24/23)*(p.y*sy+az*cy))<.0001);
 assert(Math.abs(scale.x-scale.y)<.0001,'portrait front remains square');
 assert(scale.z>0,'portrait cube keeps depth');
 // Square front faces remain near camera-facing with modest visible side thickness.
 const facing=new T.Vector3(0,0,1).applyQuaternion(quaternion);
 assert(facing.z>.95,'portrait face should primarily point to the audience');
 photo.setMode('scatter',N);photo.setScatterSpeed(6.2);photo.setCount(90);
 const t=4000,source=Array.from({length:N},(_,i)=>{
  const q=scatterAnchor(i,N,t,6.2);return new T.Vector3(q.x,q.y,q.z);
 });
 photo.update(t,width,source);
 const idx=photo.photoCubeIndices[5];mesh.getMatrixAt(5,matrix);matrix.decompose(position,quaternion,scale);
 assert(Math.abs(position.x-source[idx].x*width)<.0001&&Math.abs(position.y-source[idx].y)<.0001&&Math.abs(position.z-source[idx].z)<.0001,
  'scatter photo cube must replace the moving base particle, not float in front');
 assert(photo.isPhotoCube(idx));
 assert(Array.from({length:N},(_,i)=>i).filter(i=>photo.isPhotoCube(i)).length===photo.count);
 photo.setCount(50);assert.equal(photo.photoCubeIndices.length,50);
 photo.setMode('text',N);assert(!photo.mesh.visible);
 assert(Array.from({length:N},(_,i)=>i).every(i=>!photo.isPhotoCube(i)),'no stale photo holes in other presets');
 photo.dispose();assert(!scene.children.includes(mesh));
 console.log('PASS genuine 3D portrait-faced neon cubes in sphere and scattering, particle matching, aspect ratio, camera facing, density and cleanup');
})().catch(e=>{console.error(e);process.exitCode=1});
