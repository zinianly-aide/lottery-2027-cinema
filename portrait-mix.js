// Holographic portraits as a small number of readable accents in 2027 and Scatter.
// Shares the ram-spray portrait atlas; no duplicate image fetch, decoding, or storage.
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const hash=n=>{const k=Math.sin(n*78.233+12.93)*43758.5453;return k-Math.floor(k)};

// Poisson-like spread over the actual particle targets: no block-shaped fill or
// portrait overlap. All selections are deterministic across replay/resize.
export function selectPortraitAnchors(mode,targets,limit){
 if(!['text','scatter'].includes(mode)||!targets?.length||limit<=0)return [];
 const minGap=mode==='text'?2.45:4.0,minimum=minGap*minGap;
 const seed=mode==='text'?509:241;
 const candidate=targets.map((p,i)=>({i,p,order:hash(i*13+seed)}))
  .sort((a,b)=>a.order-b.order);
 const chosen=[];
 for(const {i,p} of candidate){
   if(!Number.isFinite(p.x+p.y+p.z))continue;
   if(chosen.every(s=>(p.x-s.x)**2+(p.y-s.y)**2>minimum)){
     chosen.push({index:i,x:p.x,y:p.y});
     if(chosen.length===limit)break;
   }
 }
 return chosen;
}

export function createPortraitMix(THREE,scene,{quality='medium',atlas,getSourceCount=()=>12}={}){
 const limits=quality==='low'?{text:44,scatter:70}:quality==='high'?{text:110,scatter:200}:{text:84,scatter:150};
 const capacity=Math.max(...Object.values(limits));
 const geometry=new THREE.PlaneGeometry(1,1);
 const cardIDs=new Float32Array(capacity);
 for(let i=0;i<capacity;i++)cardIDs[i]=i*7+Math.floor(i/12)*3;
 geometry.setAttribute('tileIndex',new THREE.InstancedBufferAttribute(cardIDs,1));
 const uniforms={atlas:{value:atlas},grid:{value:40},loaded:{value:12},time:{value:0},alpha:{value:.82}};
 const material=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
  vertexShader:`attribute float tileIndex;varying vec2 vUv;varying float vTile;
    void main(){vUv=uv;vTile=tileIndex;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D atlas;uniform float grid,loaded,time,alpha;
    varying vec2 vUv;varying float vTile;
    void main(){
      float tile=mod(floor(vTile+.5),max(1.,loaded));
      vec2 texUv=(vec2(mod(tile,grid),grid-1.-floor(tile/grid))+mix(vec2(.045),vec2(.955),vUv))/grid;
      vec3 photo=texture2D(atlas,texUv).rgb;
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      if(edge<.016)discard;
      float rim=1.-smoothstep(.023,.084,edge);
      float corners=smoothstep(.015,.05,edge);
      vec3 cyan=vec3(.15,.78,1.),violet=vec3(.91,.39,1.);
      vec3 light=mix(cyan,violet,.5+.5*sin(vTile*2.4));
      float scan=.025*sin(vUv.y*125.-time*1.7+vTile);
      vec3 color=photo*(.9+scan)+light*(rim*.49+.027);
      gl_FragColor=vec4(color,alpha*corners*(.83+.17*rim));
    }`
 });
 const cards=new THREE.InstancedMesh(geometry,material,capacity);
 cards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);cards.frustumCulled=false;
 cards.count=0;cards.visible=false;cards.renderOrder=18;scene.add(cards);
 const object=new THREE.Object3D();
 let mode='',available=[],mix=.35,visibleCount=0,lastTime=0;
 function refresh(){
  const max=limits[mode]||0;
  visibleCount=Math.min(available.length,Math.round(max*mix));
  cards.count=visibleCount;cards.visible=visibleCount>0;
 }
 function setMode(next,targets){
  mode=next;
  available=selectPortraitAnchors(next,targets,limits[next]||0);
  refresh();
 }
 function setMix(next){mix=clamp(Number(next));refresh();}
 function update(positions,width,time,emerge=1){
  if(!cards.visible||!positions)return;
  lastTime=time;uniforms.time.value=time;uniforms.alpha.value=.82*clamp(emerge);
  uniforms.loaded.value=Math.max(1,Math.floor(getSourceCount()||12));
  for(let i=0;i<visibleCount;i++){
   const anchor=available[i],point=positions[anchor.index];
   if(!point)continue;
   const pulse=Math.sin(time*.75+i*.73),float=.08*Math.sin(time*.52+i*.43);
   const size=(mode==='text'?1.6:1.83)*(.85+.24*hash(i+29));
   object.position.set(point.x*width,point.y+float,point.z+(mode==='text'?2.4:3.7));
   object.rotation.set(0,.07*Math.sin(time*.37+i*.49),.10*Math.sin(i*4.7)+pulse*.018);
   object.scale.set(size,size*1.27,1);
   object.updateMatrix();cards.setMatrixAt(i,object.matrix);
  }
  cards.instanceMatrix.needsUpdate=true;
 }
 return {setMode,setMix,update,get count(){return visibleCount},get mix(){return mix},
   get mode(){return mode},get sourceCount(){return Math.floor(getSourceCount()||12)},
   dispose(){scene.remove(cards);cards.geometry.dispose();cards.material.dispose();}};
}
