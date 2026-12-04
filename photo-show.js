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
  z:6+Math.sin(angle*1.77+phase*3)*5,
  alpha:smooth(Math.min(phase/.09,(1-phase)/.16)),
  scale:.65+.35*smooth(phase/.13)};
}

export function createAutoPhotoShow(T,scene,{quality='medium',atlas,getSourceCount=()=>12,camera}={}){
 if(!atlas)throw Error('Photo show requires the shared portrait texture atlas');
 const capacity=quality==='low'?110:quality==='high'?260:190;
 const geometry=new T.PlaneGeometry(1,1);
 const ids=new Float32Array(capacity);
 const opacities=new Float32Array(capacity);
 for(let i=0;i<capacity;i++){ids[i]=i*13+Math.floor(i/12)*5;opacities[i]=1;}
 geometry.setAttribute('tileIndex',new T.InstancedBufferAttribute(ids,1));
 const opacityAttribute=new T.InstancedBufferAttribute(opacities,1);
 opacityAttribute.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('instanceOpacity',opacityAttribute);
 const uniforms={atlas:{value:atlas},grid:{value:40},loaded:{value:12},time:{value:0}};
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,
  vertexShader:`attribute float tileIndex;attribute float instanceOpacity;
    varying vec2 vUv;varying float vTile,vOpacity;
    void main(){vUv=uv;vTile=tileIndex;vOpacity=instanceOpacity;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D atlas;uniform float grid,loaded,time;
    varying vec2 vUv;varying float vTile,vOpacity;
    void main(){
      float tile=mod(floor(vTile+.5),max(1.,loaded));
      vec2 uv=(vec2(mod(tile,grid),grid-1.-floor(tile/grid))+
               mix(vec2(.06),vec2(.94),vUv))/grid;
      vec3 photo=texture2D(atlas,uv).rgb;
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      float border=1.-smoothstep(.024,.085,edge);
      vec3 neon=mix(vec3(.10,.81,1.),vec3(.96,.31,.94),mod(vTile,2.));
      float scan=.025*sin(vUv.y*98.-time*1.8+vTile);
      vec3 result=mix(photo*(.98+scan),neon*1.22,border*.65)+neon*.036;
      gl_FragColor=vec4(result,vOpacity*smoothstep(.012,.042,edge));}`
 });
 const mesh=new T.InstancedMesh(geometry,material,capacity);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
 mesh.count=0;mesh.visible=false;mesh.renderOrder=18;scene.add(mesh);
 const dummy=new T.Object3D();
 let mode='',count=quality==='low'?50:quality==='high'?130:90;
 let radius=22,rotationSpeed=.15,scatterSpeed=6.2,photoSize=4.4;
 function setCount(v){count=Math.round(clamp(Number(v)||0,20,capacity));mesh.count=mode?count:0;return count;}
 function setRadius(v){radius=clamp(Number(v)||22,14,32);return radius;}
 function setRotationSpeed(v){rotationSpeed=clamp(Number(v)||.15,.03,.45);return rotationSpeed;}
 function setScatterSpeed(v){scatterSpeed=clamp(Number(v)||6.2,2,14);return scatterSpeed;}
 function setPhotoSize(v){photoSize=clamp(Number(v)||4,2.4,5.8);return photoSize;}
 function setMode(value){
  mode=['sphere','scatter'].includes(value)?value:'';
  mesh.visible=!!mode;mesh.count=mesh.visible?count:0;
 }
 function update(ms){
  if(!mesh.visible)return;
  const seconds=Math.max(0,ms)/1000;
  uniforms.time.value=seconds;uniforms.loaded.value=Math.max(1,Math.floor(getSourceCount()||12));
  const phase=Math.min(1,ms/1400),appear=smooth(phase);
  const angle=seconds*rotationSpeed,ca=Math.cos(angle),sa=Math.sin(angle);
  const tilt=.13*Math.sin(seconds*.19),cy=Math.cos(tilt),sy=Math.sin(tilt);
  // Cards always face the audience; their positions rotate in genuine 3D.
  for(let i=0;i<count;i++){
   let x,y,z,opacity=1,scale=1;
   if(mode==='sphere'){
    const p=sphereAnchor(i,count);
    const ax=p.x*ca+p.z*sa,az=p.z*ca-p.x*sa;
    x=radius*ax;y=radius*(p.y*cy-az*sy);z=radius*(p.y*sy+az*cy);
    const depth=(z/radius+1)/2;
    opacity=smooth((depth-.18)/.65)*appear;
    scale=(.82+.18*depth)*appear;
   }else{
    const v=scatterAnchor(i,count,ms,scatterSpeed);
    x=v.x;y=v.y;z=v.z;
    opacity=v.alpha*appear;scale=v.scale*appear;
   }
   dummy.position.set(x,y,z);
   if(camera)dummy.quaternion.copy(camera.quaternion);
   else dummy.quaternion.identity();
   dummy.rotateZ(.09*Math.sin(seconds*.26+i*.87));
   dummy.scale.setScalar(photoSize*scale);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   opacities[i]=opacity;
  }
  mesh.instanceMatrix.needsUpdate=true;opacityAttribute.needsUpdate=true;
 }
 return {setMode,setCount,setRadius,setRotationSpeed,setScatterSpeed,setPhotoSize,update,
  get mode(){return mode},get count(){return count},get radius(){return radius},
  get rotationSpeed(){return rotationSpeed},get scatterSpeed(){return scatterSpeed},
  get photoSize(){return photoSize},get mesh(){return mesh},
  dispose(){mesh.geometry.dispose();mesh.material.dispose();scene.remove(mesh);}};
}
