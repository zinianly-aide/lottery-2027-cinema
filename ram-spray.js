// Fourth mode: portrait cards emerge above the original depth-particle ram,
// spiral along both horn curves and settle into two GPU-instanced portrait walls.
// Independent of the lottery winner list and existing photo-horn mode.
import {HORN_PHASE,SPRAY_PHASE,createHornTracks,createPortraitCloud,createExitToCloudCurve,getHornPose} from './ram-spray-motion.js';

export function createRamSpray(T, scene, {quality='medium',maxTextureSize=4096,parent=scene}={}) {
  const maxCount=quality==='low'?240:quality==='high'?1600:1200;
  const countLimit=Math.min(maxCount,1600);
  const grid=40, tile=maxTextureSize<2000?36:48, size=grid*tile;
  const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
  const ctx=sheet.getContext('2d');const tex=new T.CanvasTexture(sheet);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  const uniforms={atlas:{value:tex},grid:{value:grid},loaded:{value:12},glow:{value:1}};
  const geo=new T.PlaneGeometry(1,1);
  const indices=new Float32Array(countLimit);
  for(let i=0;i<countLimit;i++)indices[i]=i;
  geo.setAttribute('tileIndex',new T.InstancedBufferAttribute(indices,1));
  const mat=new T.ShaderMaterial({
    uniforms, transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute float tileIndex; varying vec2 vUv;varying float vTile;
    void main(){vUv=uv;vTile=tileIndex;vec4 p=instanceMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader:`uniform sampler2D atlas;uniform float grid,loaded,glow;
    varying vec2 vUv;varying float vTile;
    void main(){float cell=mod(vTile,max(loaded,1.));
      vec2 uv=(vec2(mod(cell,grid),grid-1.-floor(cell/grid))+mix(vec2(.038),vec2(.962),vUv))/grid;
      vec3 color=texture2D(atlas,uv).rgb;
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      if(edge<.015)discard;float outline=1.-smoothstep(.02,.073,edge);
      vec3 tint=mod(vTile,2.)<1.?vec3(.08,.8,1.):vec3(1.,.16,.85);
      color=mix(color,tint*1.8,outline*.82);
      gl_FragColor=vec4(color*glow,smoothstep(.015,.045,edge)*.96);}`
  });
  const cards=new T.InstancedMesh(geo,mat,countLimit);cards.frustumCulled=false;cards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  cards.renderOrder=15;cards.count=0;cards.visible=false;parent.add(cards);
  const dummy=new T.Object3D(),scratch=new T.Vector3(),poseScratch={};
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const horn=createHornTracks(T),settled=new Uint8Array(countLimit);
  const exitRoll=horn.map(track=>{const n=track.length-1,a=track[n-1],b=track[n];return Math.atan2(b.y-a.y,b.x-a.x)*.16;});
  let wall=[],flightCurves=[];
  function rebuildCloud(){
    wall=createPortraitCloud(active);
    flightCurves=wall.map((spot,i)=>createExitToCloudCurve(T,horn[i%2],spot));
    settled.fill(0);
  }
  let visible=false,start=0,active=Math.min(1200,countLimit),loadedCount=0,version=0,lastTime=0;
  rebuildCloud();
  function paintPlaceholder(){ctx.clearRect(0,0,size,size);for(let i=0;i<12;i++){
    const x=(i%grid)*tile;ctx.fillStyle=i%2?'#462054':'#174568';ctx.fillRect(x,0,tile,tile);
    ctx.font=`${Math.floor(tile*.58)}px sans-serif`;ctx.textAlign='center';ctx.fillText('🐑',x+tile/2,tile*.72);
  }tex.needsUpdate=true;uniforms.loaded.value=12;}
  paintPlaceholder();
  function loadDemo(){const token=++version;return new Promise(resolve=>{
    const image=new Image();image.onload=()=>{
      if(token!==version)return resolve({cancelled:true});ctx.clearRect(0,0,size,size);
      for(let i=0;i<12;i++)ctx.drawImage(image,i*80,0,80,80,i*tile,0,tile,tile);
      uniforms.loaded.value=12;loadedCount=12;tex.needsUpdate=true;resolve({loaded:12});};
    image.onerror=()=>resolve({loaded:0});
    image.src=new URL('./assets/demo-portraits/atlas.jpg',import.meta.url).href;
  });}
  const demoReady=loadDemo();
  async function importFiles(files){const token=++version,images=Array.from(files).filter(x=>x.type.startsWith('image/')).slice(0,countLimit);
    if(!images.length)return {loaded:0};
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d');let done=0,failed=0;
    for(const file of images){let bitmap;try{bitmap=await createImageBitmap(file);
      if(token!==version)return {cancelled:true};const d=Math.min(bitmap.width,bitmap.height);
      c.drawImage(bitmap,(bitmap.width-d)/2,(bitmap.height-d)/2,d,d,(done%grid)*tile,Math.floor(done/grid)*tile,tile,tile);done++;
    }catch{failed++}finally{bitmap?.close();} if((done+failed)%40===0)await new Promise(r=>setTimeout(r,0));}
    if(token!==version)return {cancelled:true};if(done){ctx.clearRect(0,0,size,size);ctx.drawImage(canvas,0,0);uniforms.loaded.value=done;loadedCount=done;tex.needsUpdate=true;}
    return {loaded:done,failed};
  }
  function setCount(n){
    active=Math.floor(clamp(Math.round(Number(n)||0),0,countLimit)/2)*2;
    rebuildCloud();
    cards.count=0;
    return active;
  }
  function setVisible(v,time=0){
    if(v&&!visible){start=time;settled.fill(0);cards.count=0;}
    visible=!!v;cards.visible=visible;if(!visible)cards.count=0;
  }
  function replay(time=0){start=time;settled.fill(0);cards.count=0;}
  function update(time){
    if(!visible)return;
    lastTime=time;
    const elapsed=Math.max(0,time-start),now=elapsed<1.15?0:Math.min(active,Math.floor((elapsed-1.15)/.0034)+1);
    let changed=cards.count!==now;
    cards.count=now;
    for(let i=0;i<now;i++){
      // Once a card has docked, its matrix remains frozen. Its shared parent
      // still follows the gentle ram motion without any per-card CPU work.
      if(settled[i])continue;
      const delay=i*.0034,u=clamp((elapsed-1.15-delay)/6.6),spot=wall[i];
      let scale,roll=0,tilt=0;
      if(u<=HORN_PHASE){
        const pose=getHornPose(horn[i%2],u/HORN_PHASE,i,scratch,poseScratch);
        scale=pose.scale;roll=pose.roll;tilt=.16*pose.envelope*Math.sin(i*1.7);
      }else{
        const v=clamp((u-HORN_PHASE)/SPRAY_PHASE);
        flightCurves[i].getPoint(v,scratch);
        const tail=1-v;
        roll=exitRoll[i%2]*tail*tail+tail*v*.18*Math.sin(v*8);
        tilt=.14*Math.sin(i+v*10)*tail;
        scale=1+(spot.scale-1)*(v*v*(3-2*v));
      }
      if(u>=1){
        scratch.set(spot.x,spot.y,spot.z);scale=spot.scale;roll=tilt=0;
        settled[i]=1;
      }
      dummy.position.copy(scratch);
      dummy.rotation.set(tilt,.13*Math.sin(i*.61+u*8)*(1-u),roll);
      dummy.scale.set(scale*1.58,scale*2.03,1);
      dummy.updateMatrix();
      cards.setMatrixAt(i,dummy.matrix);
      changed=true;
    }
    if(changed)cards.instanceMatrix.needsUpdate=true;
  }
  return {atlas:tex,setVisible,update,replay,setCount,importFiles,demoReady,reset:loadDemo,
    setIntensity(v){uniforms.glow.value=clamp(Number(v),.15,2.2)},
    get count(){return active},get visible(){return visible},get loadedCount(){return loadedCount},
    get elapsed(){return Math.max(0,lastTime-start)},get settledCount(){return settled.reduce((a,b)=>a+b,0)},
    dispose(){cards.geometry.dispose();cards.material.dispose();tex.dispose();parent.remove(cards)} };
}
