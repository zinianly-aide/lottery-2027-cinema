// Pure, deterministic motion geometry for the stage's portrait spray.
// Geometry is shared by the animation and node-based regression tests.
export const HORN_PHASE = 0.52;
export const SPRAY_PHASE = 1 - HORN_PHASE;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hash=n=>{const v=Math.sin(n*83.71+4.87)*43758.5;return v-Math.floor(v)};

export function createHornTracks(T){
  return [-1,1].map(side=>{
    const curves=[
      new T.CubicBezierCurve3(new T.Vector3(0,7.8,10),new T.Vector3(side*5.6,13.4,10),new T.Vector3(side*13.0,19.2,8),new T.Vector3(side*21.5,16.4,7)),
      new T.CubicBezierCurve3(new T.Vector3(side*21.5,16.4,7),new T.Vector3(side*28.5,12.4,6.6),new T.Vector3(side*28.0,3.5,8.7),new T.Vector3(side*19.8,2.0,10)),
      new T.CubicBezierCurve3(new T.Vector3(side*19.8,2.0,10),new T.Vector3(side*14.0,1.3,11),new T.Vector3(side*13.5,8.2,11.8),new T.Vector3(side*18.3,8.6,11.5))
    ];
    const samples=[];
    for(const curve of curves)for(let j=samples.length?1:0;j<=84;j++)samples.push(curve.getPoint(j/84));
    return samples;
  });
}

export function createPortraitCloud(count){
  const out=[],half=Math.ceil(count/2);
  const extent=clamp(Math.sqrt(count/1200),.6,1.1);
  for(let i=0;i<count;i++){
    const side=i%2===0?-1:1,j=Math.floor(i/2);
    const theta=j*2.39996323 + (side<0?.14:-.25);
    const radius=Math.sqrt((j+.5)/half)*(0.96+hash(i+57)*.08);
    // Golden-angle spiral: dense center, irregular feathered edges, no rectangular walls.
    const x=side*(49+16*extent*radius*Math.cos(theta)+.7*radius*Math.sin(3*theta+side));
    const y=25*extent*radius*Math.sin(theta)+.9*radius*Math.cos(2*theta+side);
    const z=4+hash(i+44)*5.2+radius*1.3;
    const scale=(.78+.17*(1-radius)+.13*hash(i+23));
    out.push({x,y,z,side,scale});
  }
  return out;
}

// A cubic Hermite-equivalent exit: its first derivative exactly matches the
// final horn segment; the repeated last control point gives a zero dock velocity.
export function createExitToCloudCurve(T,track,target){
  const exit=track[track.length-1];
  const lastStep=exit.clone().sub(track[track.length-2]);
  const velocity=lastStep.multiplyScalar((track.length-1)/HORN_PHASE);
  const control=exit.clone().addScaledVector(velocity,SPRAY_PHASE/3);
  const end=new T.Vector3(target.x,target.y,target.z);
  return new T.CubicBezierCurve3(exit.clone(),control,end.clone(),end);
}

export function getHornPose(track,normalized,seed,out,pose={}){
  const s=clamp(normalized),at=s*(track.length-1),index=Math.min(track.length-2,Math.floor(at));
  const a=track[index],b=track[index+1],t=at-index;
  const tx=b.x-a.x,ty=b.y-a.y,len=Math.max(1e-6,Math.hypot(tx,ty));
  const envelope=Math.sin(Math.PI*s)**2;
  const phase=8*Math.PI*s+hash(seed+9)*Math.PI*2;
  const radius=(.18+hash(seed+8)*.28)*envelope;
  out.set(a.x+(b.x-a.x)*t-ty/len*Math.cos(phase)*radius,
          a.y+(b.y-a.y)*t+tx/len*Math.cos(phase)*radius,
          a.z+(b.z-a.z)*t+Math.sin(phase)*radius*.68);
  pose.roll=Math.atan2(ty,tx)*.16+Math.sin(phase)*.2*envelope;
  pose.scale=.36+.64*clamp(s/.12)**2*(3-2*clamp(s/.12));
  pose.envelope=envelope;return pose;
}
