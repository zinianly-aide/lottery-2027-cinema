// GPU-instanced, real 3D portrait-faced cubes for the Matrix particle preset.
// Source atlas is shared with ram-spray / holographic portraits; no new image requests.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hash=n=>{const v=Math.sin(n*73.67+4.27)*43758.5453;return v-Math.floor(v)};

/** Select evenly scattered MATRIX cubes, keeping non-photo cubes between them. */
export function selectMatrixPhotoCubes(targets,maxCount){
 if(!targets?.length||maxCount<=0)return [];
 const candidates=targets.map((p,i)=>({i,x:p.x,y:p.y,rank:hash(i*31+191)}))
  .sort((a,b)=>a.rank-b.rank);
 const out=[],gapSq=1.87*1.87;
 for(const c of candidates){
  if(!Number.isFinite(c.x+c.y)||out.some(s=>(s.x-c.x)**2+(s.y-c.y)**2<gapSq))continue;
  out.push({index:c.i,x:c.x,y:c.y});
  if(out.length>=maxCount)break;
 }
 return out;
}

export function createMatrixPhotoCubes(T,scene,{quality='medium',atlas,getSourceCount=()=>12}={}){
 if(!atlas)throw Error('Matrix photo cube renderer requires a shared portrait atlas');
 const limit=quality==='low'?160:quality==='high'?450:320;
 const geometry=new T.BoxGeometry(1.06,1.06,.34);
 const tileIDs=new Float32Array(limit);
 for(let i=0;i<limit;i++)tileIDs[i]=i*11+Math.floor(i/12)*3;
 geometry.setAttribute('tileIndex',new T.InstancedBufferAttribute(tileIDs,1));
 const uniforms={atlas:{value:atlas},grid:{value:40},loaded:{value:12},time:{value:0},tint:{value:1}};
 const material=new T.ShaderMaterial({
  uniforms,transparent:false,depthWrite:true,depthTest:true,side:T.FrontSide,
  vertexShader:`attribute float tileIndex;varying vec2 vUv;varying vec3 vNormal;varying float vTile;
  void main(){
    vUv=uv;vNormal=normal;vTile=tileIndex;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform sampler2D atlas;uniform float grid,loaded,time,tint;
  varying vec2 vUv;varying vec3 vNormal;varying float vTile;
  void main(){
    vec3 cyan=vec3(.10,.71,1.),purple=vec3(.82,.25,1.);
    float side=mod(floor(vTile+.5),2.);
    vec3 glow=mix(cyan,purple,side);
    vec3 color;
    if(vNormal.z>.95){
      float index=mod(floor(vTile+.5),max(1.,loaded));
      vec2 tile=vec2(mod(index,grid),grid-1.-floor(index/grid));
      vec2 uv=(tile+mix(vec2(.045),vec2(.955),vUv))/grid;
      vec3 photo=texture2D(atlas,uv).rgb;
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      float rim=1.-smoothstep(.025,.085,edge);
      float scan=.022*sin(vUv.y*100.-time*1.6+vTile);
      color=mix(photo*(.89+scan),glow*1.13,rim*.64);
      color+=glow*.055;
    }else{
      float line=1.-smoothstep(.03,.17,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
      color=glow*(.20+.45*line+.08*sin(vUv.y*28.+time));
    }
    gl_FragColor=vec4(color*tint,1.);
  }`
 });
 const cards=new T.InstancedMesh(geometry,material,limit);
 cards.frustumCulled=false;cards.instanceMatrix.setUsage(T.DynamicDrawUsage);
 cards.count=0;cards.visible=false;scene.add(cards);
 const dummy=new T.Object3D(),selected=[];
 let mode='',mix=.35,active=0;
 let flags=new Uint8Array(0);
 function recalc(){
  flags=new Uint8Array(flags.length);
  active=mode==='matrix'?Math.min(selected.length,Math.round(selected.length*mix)):0;
  for(let i=0;i<active;i++)flags[selected[i].index]=1;
  cards.count=active;cards.visible=active>0;
 }
 function setMode(value,targets){
  mode=value;
  selected.length=0;flags=new Uint8Array(targets?.length||0);
  if(value==='matrix')selected.push(...selectMatrixPhotoCubes(targets,limit));
  recalc();
 }
 function setMix(value){mix=clamp(Number(value)||0);recalc();}
 function isPhotoCube(index){return mode==='matrix'&&flags[index]===1;}
 function update(positions,width,time,progress=1){
  if(!cards.visible)return;
  uniforms.time.value=time;
  uniforms.loaded.value=Math.max(1,Math.floor(getSourceCount()||12));
  const eased=clamp(progress),grow=.22+.78*eased;
  for(let i=0;i<active;i++){
   const sourceIndex=selected[i].index,point=positions[sourceIndex];
   if(!point)continue;
   dummy.position.set(point.x*width,point.y,point.z+.24);
   // Keep the photo surface facing the audience; small yaw gives genuine cube depth.
   dummy.rotation.set(.09*Math.sin(time*.52+i),.19*Math.sin(time*.41+i*.73),.025*Math.sin(time*.43+i));
   dummy.scale.set(grow,grow,1);
   dummy.updateMatrix();cards.setMatrixAt(i,dummy.matrix);
  }
  cards.instanceMatrix.needsUpdate=true;
 }
 return {setMode,setMix,isPhotoCube,update,get mode(){return mode},get count(){return active},
  get capacity(){return selected.length},get mix(){return mix},get mesh(){return cards},
  dispose(){scene.remove(cards);geometry.dispose();material.dispose();}};
}
