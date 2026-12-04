// Deterministic 10 s intro -> perpetual 10 s scatter / 10 s photo sphere.
// All times refer to the scene's existing pause/speed-controlled virtual clock.
export const SHOW_SEGMENT_MS=10000;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export function getShowPhase(ms){
 const t=Math.max(0,Number(ms)||0);
 const index=Math.floor(t/SHOW_SEGMENT_MS);
 const elapsed=t%SHOW_SEGMENT_MS;
 const mode=index===0?'text':index%2===1?'scatter':'sphere';
 return {index,mode,elapsed,duration:SHOW_SEGMENT_MS,
  portraitIndex:Math.min(9,Math.floor(elapsed/500)),
  textFade:index===0?(elapsed<5000?1:1-smooth((elapsed-5000)/4700)):0};
}
export function sphereAnchor(i,count){
 const y=1-2*(i+.5)/Math.max(1,count),rad=Math.sqrt(Math.max(0,1-y*y)),theta=i*2.399963229728653;
 return {x:Math.cos(theta)*rad,y,z:Math.sin(theta)*rad};
}
export function scatterAnchor(i,count,ms,speed=6.2){
 const life=9000*6.2/Math.max(1,speed),elapsed=Math.max(0,ms);
 const phase=((elapsed+i*life/count)%life)/life;
 const angle=i*2.3999632;
 const distance=5+phase*63;
 return {phase,x:Math.cos(angle)*distance,
  y:Math.sin(angle)*(4.5+phase*34.5),
  z:6+Math.sin(angle*1.77+phase*3)*10+Math.cos(angle*.83+phase*5)*6,
  alpha:smooth(Math.min(phase/.09,(1-phase)/.16)),
  scale:.65+.35*smooth(phase/.13)};
}

export function createAutoPhotoShow(T,scene,{quality='medium',atlas,getSourceCount=()=>12,camera}={}){
 if(!atlas)throw Error('Photo show requires the shared portrait texture atlas');
 const capacity=quality==='low'?110:quality==='high'?260:190;
 // Actual 3D cubes, not billboards. +Z face carries a portrait, other faces glow.
 const cubeDepth=.20;
 const geometry=new T.BoxGeometry(1,1,cubeDepth);
 const ids=new Float32Array(capacity);
 const opacities=new Float32Array(capacity);
 for(let i=0;i<capacity;i++){ids[i]=i*13+Math.floor(i/12)*5;opacities[i]=1;}
 geometry.setAttribute('tileIndex',new T.InstancedBufferAttribute(ids,1));
 const opacityAttribute=new T.InstancedBufferAttribute(opacities,1);
 opacityAttribute.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('instanceOpacity',opacityAttribute);
 const uniforms={atlas:{value:atlas},grid:{value:40},loaded:{value:12},time:{value:0}};
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:true,depthTest:true,side:T.FrontSide,
  vertexShader:`attribute float tileIndex;attribute float instanceOpacity;
    varying vec2 vUv;varying vec3 vNormal;varying float vTile,vOpacity;
    void main(){vUv=uv;vNormal=normal;vTile=tileIndex;vOpacity=instanceOpacity;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D atlas;uniform float grid,loaded,time;
    varying vec2 vUv;varying vec3 vNormal;varying float vTile,vOpacity;
    void main(){
      if(vOpacity < .045)discard;
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      float line=1.-smoothstep(.025,.095,edge);
      vec3 neon=mix(vec3(.12,.77,1.),vec3(.89,.27,1.),mod(floor(vTile+.5),2.));
      vec3 color;
      if(vNormal.z>.95){
        float tile=mod(floor(vTile+.5),max(1.,loaded));
        vec2 uv=(vec2(mod(tile,grid),grid-1.-floor(tile/grid))+
                 mix(vec2(.06),vec2(.94),vUv))/grid;
        vec3 photo=texture2D(atlas,uv).rgb;
        float scan=.025*sin(vUv.y*98.-time*1.8+vTile);
        color=mix(photo*(.96+scan),neon*1.4,line*.62)+neon*.05;
      }else{
        float waves=.5+.5*sin(vUv.y*27.+time*1.8+vTile*.2);
        color=neon*(.22+.51*line+.11*waves);
      }
      gl_FragColor=vec4(color,vOpacity);
    }`
 });
 const mesh=new T.InstancedMesh(geometry,material,capacity);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
 mesh.count=0;mesh.visible=false;mesh.renderOrder=18;scene.add(mesh);
 const dummy=new T.Object3D(),faceNormal=new T.Vector3(0,0,1),sphereNormal=new T.Vector3();
 const surfaceQuat=new T.Quaternion();let sphereOffset=0;
 let suppressed=new Uint8Array(0);
 let particleCount=0,selectedIndices=[];
 function buildIndex(){
   const total=particleCount||count;
   selectedIndices=Array.from({length:count},(_,i)=>Math.min(total-1,Math.floor((i+.5)*total/count)));
   suppressed.fill(0);
   if(!particleCount||!mode)return;
   for(const k of selectedIndices)suppressed[k]=1;
   if(mode==='sphere'){
     // Clear just a small pocket around the chosen photo cube so the original
     // particles form a 3D frame, rather than cover the portrait face.
     const anchors=selectedIndices.map(i=>sphereAnchor(i,total));
     const distSq=(photoSize*.48/radius)**2;
     for(let i=0;i<total;i++){
       const p=sphereAnchor(i,total);
       if(anchors.some(a=>(p.x-a.x)**2+(p.y-a.y)**2+(p.z-a.z)**2<distSq))suppressed[i]=1;
     }
   }
 }
 function isPhotoCube(i){return mode!==''&&suppressed[i]===1;}
 let mode='',count=quality==='low'?45:quality==='high'?95:55;
 let radius=27,rotationSpeed=.10,scatterSpeed=6.2,photoSize=5.0;
 function setCount(v){count=Math.round(clamp(Number(v)||0,20,capacity));mesh.count=mode?count:0;buildIndex();return count;}
 function setRadius(v){radius=clamp(Number(v)||27,14,32);if(mode==='sphere')buildIndex();return radius;}
 function setSphereOffset(x){sphereOffset=Number.isFinite(Number(x))?Number(x):0;return sphereOffset;}
 function setRotationSpeed(v){rotationSpeed=clamp(Number(v)||.10,.03,.45);return rotationSpeed;}
 function setScatterSpeed(v){scatterSpeed=clamp(Number(v)||6.2,2,14);return scatterSpeed;}
 function setPhotoSize(v){photoSize=clamp(Number(v)||5,2.4,5.8);if(mode==='sphere')buildIndex();return photoSize;}
 function setMode(value,baseParticleCount=0){
  mode=['sphere','scatter'].includes(value)?value:'';
  particleCount=Math.max(0,Math.floor(baseParticleCount)||0);
  suppressed.fill(0);suppressed=new Uint8Array(particleCount);
  buildIndex();
  mesh.visible=!!mode;mesh.count=mesh.visible?count:0;
 }
 function update(ms,width=1,positions=null){
  if(!mesh.visible)return;
  const seconds=Math.max(0,ms)/1000;
  uniforms.time.value=seconds;uniforms.loaded.value=Math.max(1,Math.floor(getSourceCount()||12));
  const phase=Math.min(1,ms/1400),appear=smooth(phase);
  const angle=seconds*rotationSpeed,ca=Math.cos(angle),sa=Math.sin(angle);
  const tilt=.13*Math.sin(seconds*.19),cy=Math.cos(tilt),sy=Math.sin(tilt);
  // Sphere cards follow the curved shell; scatter cards still face the audience.
  for(let i=0;i<count;i++){
   let x,y,z,opacity=1,scale=1;
   const sourceIndex=selectedIndices[i]??i;
   if(mode==='sphere'){
    const source=positions?.[sourceIndex];
    const p=source||sphereAnchor(sourceIndex,particleCount||count);
    const pr=source?radius/23:radius;
    const ax=p.x*ca+p.z*sa,az=p.z*ca-p.x*sa;
    x=pr*ax;y=pr*(p.y*cy-az*sy);z=pr*(p.y*sy+az*cy);
    const depth=(z/radius+1)/2;
    opacity=(.26+.74*smooth((depth-.18)/.65))*appear;
    scale=(.86+.14*depth)*appear;
   }else{
    const v=scatterAnchor(sourceIndex,particleCount||count,ms,scatterSpeed);
    const source=positions?.[sourceIndex];
    x=source?.x??v.x;y=source?.y??v.y;z=source?.z??v.z;
    opacity=v.alpha*appear;scale=v.scale*appear;
   }
   if(mode==='sphere'){
     // Orient every +Z portrait face along the curved sphere's local outward
     // normal. Keep the natural angled sides and the far hemisphere, instead of
     // billboarding faces toward the audience.
     sphereNormal.set(x/Math.max(.5,width),y,z).normalize();
     surfaceQuat.setFromUnitVectors(faceNormal,sphereNormal);
     dummy.quaternion.copy(surfaceQuat);
     dummy.rotateZ(.065*Math.sin(i*.87+seconds*.13));
     dummy.rotateX(.026*Math.sin(i*.59+seconds*.11));
     dummy.position.set(x*width+sphereOffset,y,z);
     // Embed a little deeper than half the physical thickness; do not make
     // cards float as a separate visible layer above the particle shell.
     dummy.position.addScaledVector(sphereNormal,-cubeDepth*photoSize*scale*.58);
   }else{
     dummy.position.set(x*width,y,z);
     if(camera)dummy.quaternion.copy(camera.quaternion);
     else dummy.quaternion.identity();
     dummy.rotateY(.14*Math.sin(seconds*.31+i*.89));
     dummy.rotateX(.065*Math.sin(seconds*.27+i*.4));
     dummy.rotateZ(.075*Math.sin(seconds*.26+i*.87));
   }
   dummy.scale.setScalar(photoSize*scale);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   opacities[i]=opacity;
  }
  mesh.instanceMatrix.needsUpdate=true;opacityAttribute.needsUpdate=true;
 }
 return {setMode,setCount,setRadius,setSphereOffset,setRotationSpeed,setScatterSpeed,setPhotoSize,update,isPhotoCube,
  get mode(){return mode},get count(){return count},get radius(){return radius},
  get rotationSpeed(){return rotationSpeed},get scatterSpeed(){return scatterSpeed},
  get photoSize(){return photoSize},get sphereOffset(){return sphereOffset},get photoCubeIndices(){return selectedIndices.slice()},get mesh(){return mesh},
  dispose(){mesh.geometry.dispose();mesh.material.dispose();scene.remove(mesh);}};
}
