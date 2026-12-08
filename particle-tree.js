import * as THREE from "three";

const clamp01 = v => Math.max(0, Math.min(1, v));
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let r = Math.imul(s ^ (s >>> 15), s | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
function gaussianRandom(rand) {
  let spare = null;
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (!u) u = rand();
    while (!v) v = rand();
    const m = Math.sqrt(-2 * Math.log(u)), a = Math.PI * 2 * v;
    spare = m * Math.sin(a);
    return m * Math.cos(a);
  };
}
function makeGlowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,.95)");
  g.addColorStop(.22, "rgba(255,255,255,.62)");
  g.addColorStop(.58, "rgba(255,255,255,.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}
const VERTEX = `
attribute float aMix; attribute float aAccent; attribute float aSpark; attribute float aSize; attribute float aPhase;
uniform float uPixelRatio; uniform float uPointScale; uniform float uTime; uniform float uBurst; uniform float uFlow;
uniform vec3 uLow; uniform vec3 uMid; uniform vec3 uHigh; uniform vec3 uAccent;
varying vec3 vColor; varying float vAlpha; varying float vSpark;
void main(){
  vec3 p=position; float phase=aPhase*6.2831853;
  p.x+=sin(uTime*.82+phase+position.y*1.35)*.018*(.3+position.y/12.);
  p.z+=cos(uTime*.68+phase*1.17)*.012;
  float spin=uTime*uFlow*(.45+aMix*.55);
  float angle=atan(p.z,p.x)+spin, radius=length(p.xz);
  p.x=cos(angle)*radius; p.z=sin(angle)*radius;
  p.xz*=1.+uBurst*.018; p.y+=uBurst*.03*(.2+aSpark);
  gl_PointSize=clamp(aSize*uPixelRatio*uPointScale,1.5,7.4);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  vec3 c=mix(uLow,uMid,smoothstep(0.,.58,aMix));
  c=mix(c,uHigh,smoothstep(.42,1.,aMix)); c=mix(c,uAccent,aAccent);
  float tw=.72+.28*sin(uTime*(1.8+aSpark*2.6)-position.y*1.35+phase);
  vColor=c*(.90+.28*tw+aSpark*.42)*(1.+uBurst*(.18+aSpark*.36));
  vAlpha=mix(.32,.62,aMix)*tw; vSpark=aSpark;
}`;
const FRAGMENT = `
varying vec3 vColor; varying float vAlpha; varying float vSpark;
void main(){
  vec2 p=gl_PointCoord-.5; float d=length(p)*2.; if(d>1.) discard;
  float core=1.-smoothstep(.04,.42,d), halo=1.-smoothstep(.16,1.,d);
  float alpha=(core*.68+halo*.24)*vAlpha;
  gl_FragColor=vec4(vColor*(.90+core*.65+vSpark*.30),alpha);
}`;
function makeMaterial(renderer, colors, blending, pointScale, flowSpeed=0.02) {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:true, toneMapped:false, blending,
    uniforms:{
      uPixelRatio:{value:Math.min(1.5,renderer.getPixelRatio())}, uPointScale:{value:pointScale},
      uTime:{value:0}, uBurst:{value:0}, uFlow:{value:flowSpeed},
      uLow:{value:new THREE.Color(colors.low)}, uMid:{value:new THREE.Color(colors.mid)},
      uHigh:{value:new THREE.Color(colors.high)}, uAccent:{value:new THREE.Color(colors.accent)}
    },
    vertexShader:VERTEX, fragmentShader:FRAGMENT
  });
}
function makeGeometry(p) {
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(p.position,3));
  g.setAttribute("aMix",new THREE.Float32BufferAttribute(p.mix,1));
  g.setAttribute("aAccent",new THREE.Float32BufferAttribute(p.accent,1));
  g.setAttribute("aSpark",new THREE.Float32BufferAttribute(p.spark,1));
  g.setAttribute("aSize",new THREE.Float32BufferAttribute(p.size,1));
  g.setAttribute("aPhase",new THREE.Float32BufferAttribute(p.phase,1));
  g.computeBoundingSphere(); return g;
}

/** Native high-density particle canopy fitted to the original snow-globe tree. */
export function makeDenseParticleTree(renderer) {
  const mobile=typeof window!=="undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  const foliageTarget=mobile?14500:18000, surfaceTarget=mobile?3500:7000;
  const groundCount=mobile?800:1250, moteCount=mobile?100:175;
  const group=new THREE.Group(); group.name="High-density particle Christmas tree"; group.userData.action="photonTree";
  // Match the patched continuous canopy and put the luminous shell just outside its surface.
  const scale=.547, baseY=.32, height=9.66, baseRadius=3.75;
  group.scale.setScalar(scale); group.position.set(0,.62-baseY*scale,-.4);

  const rand=seededRandom(20261224), gauss=gaussianRandom(rand), golden=Math.PI*(3-Math.sqrt(5));
  const radiusAt=u=>baseRadius*Math.max(0,1-u)+.075;
  const foliage={position:[],mix:[],accent:[],spark:[],size:[],phase:[]};
  const add=(x,y,z,m,a,s,size,phase)=>{
    foliage.position.push(x,y,z); foliage.mix.push(clamp01(m)); foliage.accent.push(a?1:0);
    foliage.spark.push(s?1:0); foliage.size.push(size); foliage.phase.push(phase);
  };

  // Branch whorls form the silhouette; the shell fills gaps for a continuous canopy.
  for(let tier=0;tier<19;tier++){
    const u=tier/18,y=baseY+u*height,radius=radiusAt(u),branches=Math.max(5,Math.round(15-7*u));
    for(let b=0;b<branches;b++){
      const a0=tier*golden+b*Math.PI*2/branches+rand()*.34-.17;
      const length=radius*(.68+rand()*.365)+.07,droop=(.10+.42*length/baseRadius)*(.82+rand()*.36);
      const samples=Math.round(16+24*(1-u));
      for(let j=0;j<samples;j++){
        const s=(j+rand())/samples,r=.10+s*length,a=a0+Math.sin(s*4.2+b)*.032+gauss()*.032;
        const x=Math.cos(a)*r+gauss()*.045,z=Math.sin(a)*r+gauss()*.045;
        const yy=Math.max(.06,y-droop*Math.pow(s,1.7)+Math.sin(s*Math.PI)*.035+gauss()*.045);
        const mix=.05+.70*u+.30*s+gauss()*.065,accent=rand()<.0055,spark=!accent&&rand()<.016;
        add(x,yy,z,mix,accent,spark,(1.05+rand()*1.2)*(1+.20*s)*(1-.20*u),rand());
      }
    }
  }
  while(foliage.size.length<foliageTarget){
    const u=Math.pow(rand(),.74),y=baseY+u*height,r=radiusAt(u)*(.20+.83*Math.sqrt(rand())),a=rand()*Math.PI*2;
    const x=Math.cos(a)*r+gauss()*.035,z=Math.sin(a)*r+gauss()*.035,yy=y+gauss()*.075;
    const mix=.08+.67*u+.27*rand()+gauss()*.045,accent=rand()<.0035,spark=!accent&&rand()<.013;
    add(x,yy,z,mix,accent,spark,(.95+rand()*1.05)*(1-.18*u),rand());
  }
  for(let i=0;i<70;i++){
    const a=rand()*Math.PI*2,r=rand()*.16;
    add(Math.cos(a)*r,baseY+height+rand()*.26-.04,Math.sin(a)*r,.88+rand()*.12,false,true,1.5+rand()*1.3,rand());
  }

  // A dedicated outer skin is the key visibility fix: points sit just beyond the
  // original opaque canopy, so the physical tree no longer hides the particle effect.
  const surface={position:[],mix:[],accent:[],spark:[],size:[],phase:[]};
  for(let i=0;i<surfaceTarget;i++){
    const u=1-Math.sqrt(rand())*.985;
    const y=baseY+u*height+gauss()*.022;
    const r=radiusAt(u)*(1.018+rand()*.022);
    const a=rand()*Math.PI*2;
    const x=Math.cos(a)*r+gauss()*.012, z=Math.sin(a)*r+gauss()*.012;
    const mix=.22+.70*u+rand()*.08;
    const accent=rand()<.012, spark=!accent&&rand()<.065;
    surface.position.push(x,y,z); surface.mix.push(clamp01(mix));
    surface.accent.push(accent?1:0); surface.spark.push(spark?1:0);
    surface.size.push(1.65+rand()*1.55); surface.phase.push(rand());
  }

  const leafMat=makeMaterial(renderer,{low:0x062a20,mid:0x0d6843,high:0x75c98b,accent:0xffd37b},THREE.NormalBlending,1.25,.008);
  const leaves=new THREE.Points(makeGeometry(foliage),leafMat); leaves.frustumCulled=false; group.add(leaves);
  const surfaceMat=makeMaterial(renderer,{low:0x0b6845,mid:0x20bd80,high:0x8affd0,accent:0xffd783},THREE.NormalBlending,1.72,.028);
  const surfacePoints=new THREE.Points(makeGeometry(surface),surfaceMat);
  surfacePoints.frustumCulled=false; surfacePoints.renderOrder=5; group.add(surfacePoints);

  // 1,550 warm animated points spiral up the branches.
  const garlandCount=1550,garland={position:[],mix:[],accent:[],spark:[],size:[],phase:[]},helix=[];
  for(let i=0;i<garlandCount;i++){
    const u=i/(garlandCount-1),y=baseY+.10+u*(height-.24),a=u*Math.PI*2*6.25+.45;
    const r=radiusAt(u)*1.008+.055+Math.sin(u*Math.PI*7)*.018,spark=rand()<.30;
    garland.position.push(Math.cos(a)*r+gauss()*.012,y+gauss()*.018,Math.sin(a)*r+gauss()*.012);
    garland.mix.push(.82);garland.accent.push(1);garland.spark.push(spark?1:0);
    garland.size.push(spark?2.5+rand()*1.7:2.0+rand()*1.35);garland.phase.push(rand());
    if(i%3===0)helix.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));
  }
  const garlandMat=makeMaterial(renderer,{low:0xffbd66,mid:0xffd995,high:0xffefc6,accent:0xffd27a},THREE.AdditiveBlending,1.48,.16);
  const garlandPoints=new THREE.Points(makeGeometry(garland),garlandMat);
  garlandPoints.frustumCulled=false;garlandPoints.renderOrder=6;group.add(garlandPoints);
  const curve=new THREE.CatmullRomCurve3(helix);
  const garlandTube=new THREE.Mesh(new THREE.TubeGeometry(curve,720,.022,5,false),
    new THREE.MeshBasicMaterial({color:0xf2c66d,transparent:true,opacity:.30,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  garlandTube.renderOrder=5;group.add(garlandTube);

  // Ground glints and fireflies extend the effect beyond the tree silhouette.
  const glow=makeGlowTexture(),gp=new Float32Array(groundCount*3),gc=new Float32Array(groundCount*3);
  const localGroundY=(.12-group.position.y)/scale;
  for(let i=0;i<groundCount;i++){
    const a=rand()*Math.PI*2,r=i%3===0?2.3+rand()*2.4:2.2+5.4*Math.sqrt(rand()),fade=Math.max(.25,1-(r-2.2)/6.2);
    gp[i*3]=Math.cos(a)*r;gp[i*3+1]=localGroundY;gp[i*3+2]=Math.sin(a)*r;
    const w=rand(),c=w<.16?[1,.70,.34]:w<.55?[.58,.84,1]:[.86,.94,1];
    gc[i*3]=c[0]*fade;gc[i*3+1]=c[1]*fade;gc[i*3+2]=c[2]*fade;
  }
  const groundGeo=new THREE.BufferGeometry();
  groundGeo.setAttribute("position",new THREE.BufferAttribute(gp,3));groundGeo.setAttribute("color",new THREE.BufferAttribute(gc,3));
  const ground=new THREE.Points(groundGeo,new THREE.PointsMaterial({map:glow,vertexColors:true,size:.105,transparent:true,opacity:.46,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  ground.frustumCulled=false;group.add(ground);

  const mp=new Float32Array(moteCount*3);
  for(let i=0;i<moteCount;i++){const a=rand()*Math.PI*2,r=4.2+rand()*2;mp[i*3]=Math.cos(a)*r;mp[i*3+1]=.5+rand()*9.6;mp[i*3+2]=Math.sin(a)*r;}
  const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute("position",new THREE.BufferAttribute(mp,3));
  const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({map:glow,color:0xffd995,size:.12,transparent:true,opacity:.48,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  motes.frustumCulled=false;group.add(motes);

  let burst=0;
  const stats={foliage:foliage.size.length,surface:surface.size.length,garland:garlandCount,ground:groundCount,motes:moteCount,
    points:foliage.size.length+surface.size.length+garlandCount+groundCount+moteCount};
  group.userData.particleStats=stats;
  return {
    group,stats,burst(){burst=1;},
    update(time,dt=1/60){
      burst=Math.max(0,burst-dt*.95);const ratio=Math.min(1.5,renderer.getPixelRatio());
      for(const m of [leafMat,surfaceMat,garlandMat]){m.uniforms.uTime.value=time;m.uniforms.uBurst.value=burst;m.uniforms.uPixelRatio.value=ratio;}
      motes.rotation.y=time*.025;
    },
    dispose(){
      for(const o of [leaves,surfacePoints,garlandPoints,garlandTube,ground,motes]){
        o.geometry?.dispose?.();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose?.();
      }
      leafMat.dispose();surfaceMat.dispose();garlandMat.dispose();glow.dispose();
    }
  };
}
