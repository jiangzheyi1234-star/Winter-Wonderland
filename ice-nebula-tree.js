import * as THREE from "three";
import { ICE_NEBULA_CONFIG as C } from "./ice-nebula-config.js";
const TAU=Math.PI*2, clamp=v=>Math.max(0,Math.min(1,v));
function rng(seed){let s=seed>>>0;return()=>{s+=0x6d2b79f5;let v=Math.imul(s^(s>>>15),s|1);v^=v+Math.imul(v^(v>>>7),v|61);return((v^(v>>>14))>>>0)/4294967296;};}
function gaussian(r){let spare=null;return()=>{if(spare!==null){const v=spare;spare=null;return v;}let u=0,v=0;while(!u)u=r();while(!v)v=r();const m=Math.sqrt(-2*Math.log(u)),a=TAU*v;spare=m*Math.sin(a);return m*Math.cos(a);};}
function glowTexture(){const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.10,"rgba(240,252,255,.98)");g.addColorStop(.28,"rgba(165,229,255,.68)");g.addColorStop(.58,"rgba(107,184,255,.18)");g.addColorStop(1,"rgba(100,160,255,0)");x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;return t;}
function radiusAt(u){return C.radius*Math.pow(Math.max(0,1-u),.88)*(.96+.04*Math.sin(u*TAU*5));}
function makeCloud(n,r,gauss,mode){
 const pos=[],col=[];
 for(let i=0;i<n;i++){
  const u=Math.pow(r(),mode==="fog"?.84:.93),maxR=radiusAt(u);let rr,a,y;
  if(mode==="branch"){
   const tier=Math.floor(r()*20),tu=tier/20,branches=Math.max(6,Math.round(15-tu*7)),b=Math.floor(r()*branches),s=.12+Math.pow(r(),.72)*.88;
   rr=.12+s*radiusAt(tu)*(.72+r()*.28);a=tier*2.399963+b*TAU/branches+gauss()*.075+Math.sin(s*4+b)*.04;
   y=C.baseY+tu*C.height-.22*s*s+gauss()*.07;
  }else{
   rr=maxR*(mode==="fog"?.12+.88*Math.sqrt(r()):1+r()*.22);a=r()*TAU;y=C.baseY+u*C.height+gauss()*(mode==="fog"?.14:.22);
  }
  pos.push(Math.cos(a)*rr+gauss()*(mode==="fog"?.11:.055),y,Math.sin(a)*rr+gauss()*(mode==="fog"?.11:.055));
  const color=new THREE.Color(C.palette.deep).lerp(new THREE.Color(C.palette.blue),clamp(u*1.3)).lerp(new THREE.Color(C.palette.cyan),clamp((u-.24)*.85));
  const chance=r();if(chance<.12)color.lerp(new THREE.Color(C.palette.violet),.48);if(chance>.965)color.lerp(new THREE.Color(C.palette.white),.82);
  if(mode==="fog")color.multiplyScalar(.64+r()*.32);else if(mode==="branch")color.lerp(new THREE.Color(C.palette.white),r()*.24);else color.lerp(new THREE.Color(C.palette.white),.35+r()*.55);
  col.push(color.r,color.g,color.b);
 }
 return {position:pos,color:col};
}
function points(data,texture,size,opacity,order){
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(data.position,3));g.setAttribute("color",new THREE.Float32BufferAttribute(data.color,3));
 const m=new THREE.PointsMaterial({map:texture,vertexColors:true,size,sizeAttenuation:false,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false});
 const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=order;return {points:p,geometry:g,material:m};
}
function ribbon(seed,color,width,opacity){
 const positions=[],colors=[],uv=[],indices=[],rand=rng(seed),tint=new THREE.Color(color),segments=520;
 for(let i=0;i<=segments;i++){
  const u=i/segments,turns=seed===1?2.75:seed===2?3.45:4.1,a=u*TAU*turns+seed*1.37,rr=radiusAt(u)*(1.045+.025*Math.sin(u*TAU*2+seed)),y=C.baseY+u*C.height+Math.sin(u*TAU*2.1+seed)*.10,radial=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),wave=Math.sin(u*TAU*8+seed)*width*.18;
  for(let side=0;side<2;side++){const sign=side?1:-1,x=Math.cos(a)*(rr+wave)+radial.x*sign*width*.5,z=Math.sin(a)*(rr+wave)+radial.z*sign*width*.5;positions.push(x,y+sign*width*.5,z);const cc=tint.clone().lerp(new THREE.Color(C.palette.white),side?.48:.14),fade=Math.sin(Math.PI*u)*(.65+.35*rand());colors.push(cc.r*fade,cc.g*fade,cc.b*fade);uv.push(u*3.5,side);}
  if(i<segments){const q=i*2;indices.push(q,q+2,q+1,q+1,q+2,q+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);
 const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=7;return {mesh,geometry:g,material:m};
}
function crystal(r){
 const g=new THREE.Group(),size=.12+r()*.18;
 const a=new THREE.Mesh(new THREE.OctahedronGeometry(size,0),new THREE.MeshBasicMaterial({color:r()>.65?C.palette.violet:C.palette.cyan,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false}));
 const b=new THREE.Mesh(new THREE.OctahedronGeometry(size*.42,0),new THREE.MeshBasicMaterial({color:C.palette.white,transparent:true,opacity:.88,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false}));
 a.rotation.set(r()*TAU,r()*TAU,r()*TAU);g.add(a,b);return g;
}
function makeSnowflakeStamp(){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
 const ctx=canvas.getContext("2d");ctx.translate(128,128);ctx.lineCap="round";ctx.lineJoin="round";
 ctx.shadowColor="#8cefff";ctx.shadowBlur=18;ctx.strokeStyle="#effcff";ctx.lineWidth=7;
 for(let i=0;i<6;i++){const a=i*TAU/6,dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx*105,dy*105);ctx.stroke();
  for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(dx*58,dy*58);ctx.lineTo(dx*58+(dx*.35+px*sign*.94)*34,dy*58+(dy*.35+py*sign*.94)*34);ctx.stroke();}
 }
 const t=new THREE.CanvasTexture(canvas);t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;return t;
}
function snowflake(texture){
 const g=new THREE.Group(),v=[],R=.62;
 for(let i=0;i<6;i++){const a=i*TAU/6,dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx,ex=dx*R,ey=dy*R;v.push(0,0,0,ex,ey,0);const bx=dx*R*.56,by=dy*R*.56;for(const sign of [-1,1])v.push(bx,by,0,bx+(dx*.42+px*sign*.91)*.16,by+(dy*.42+py*sign*.91)*.23,0);}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(v,3));
 const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:C.palette.white,transparent:true,opacity:.96,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));
 lines.position.y=C.baseY+C.height+.48;lines.renderOrder=9;g.add(lines);
 const gem=new THREE.Mesh(new THREE.IcosahedronGeometry(.23,1),new THREE.MeshBasicMaterial({color:C.palette.cyan,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));gem.position.copy(lines.position);g.add(gem);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:C.palette.blue,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));halo.position.copy(lines.position);halo.scale.set(2.45,2.45,1);g.add(halo);
 const stampTexture=makeSnowflakeStamp();
 const stamp=new THREE.Sprite(new THREE.SpriteMaterial({map:stampTexture,color:C.palette.white,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));
 stamp.position.copy(lines.position);stamp.scale.set(1.32,1.32,1);stamp.renderOrder=10;g.add(stamp);
 return {group:g,gem,halo,lines,stamp,stampTexture};
}
export function makeIceNebulaTree(renderer){
 const mobile=typeof window!=="undefined"&&window.matchMedia?.("(pointer: coarse)").matches,profile=mobile?C.mobile:C.desktop,r=rng(20261208),gauss=gaussian(r);
 const group=new THREE.Group();group.name="Aurora Ice Nebula Tree";group.userData.action="photonTree";group.scale.setScalar(C.scale);group.position.set(0,.62-C.baseY*C.scale,C.z);
 const texture=glowTexture(),fog=points(makeCloud(profile.nebula,r,gauss,"fog"),texture,mobile?2.0:2.35,.36,3),branch=points(makeCloud(profile.branch,r,gauss,"branch"),texture,mobile?1.65:1.95,.72,4),spark=points(makeCloud(profile.sparkle,r,gauss,"spark"),texture,mobile?3.0:3.7,.94,8),drift=points(makeCloud(profile.drift,r,gauss,"drift"),texture,mobile?1.9:2.3,.56,6);
 group.add(fog.points,branch.points,spark.points,drift.points);
 const trunkCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,C.baseY,0),new THREE.Vector3(.035,C.baseY+C.height*.35,.015),new THREE.Vector3(-.025,C.baseY+C.height*.72,-.012),new THREE.Vector3(0,C.baseY+C.height,0)]);
 const trunkGeo=new THREE.TubeGeometry(trunkCurve,100,.035,6,false),trunkMat=new THREE.MeshBasicMaterial({color:C.palette.cyan,transparent:true,opacity:.36,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false}),trunk=new THREE.Mesh(trunkGeo,trunkMat);trunk.renderOrder=2;group.add(trunk);
 const branchPos=[];for(let tier=0;tier<18;tier++){const u=tier/18,y=C.baseY+u*C.height,n=7+Math.round((1-u)*5);for(let i=0;i<n;i++){const a=(tier*2.399963+i*TAU/n)%TAU,rr=radiusAt(u)*(.78+r()*.12),sr=.05+u*.06;branchPos.push(Math.cos(a)*sr,y+.02,Math.sin(a)*sr,Math.cos(a)*rr,y-.16*(1-u),Math.sin(a)*rr);}}
 const branchGeo=new THREE.BufferGeometry();branchGeo.setAttribute("position",new THREE.Float32BufferAttribute(branchPos,3));const branchMat=new THREE.LineBasicMaterial({color:C.palette.blue,transparent:true,opacity:.24,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false}),branchLines=new THREE.LineSegments(branchGeo,branchMat);branchLines.renderOrder=2;group.add(branchLines);
 const auroraGroup=new THREE.Group(),aurora=[ribbon(1,C.palette.cyan,.32,.72),ribbon(2,C.palette.blue,.24,.60),ribbon(3,C.palette.violet,.18,.48)];aurora.forEach(x=>auroraGroup.add(x.mesh));group.add(auroraGroup);
 const crystalGroup=new THREE.Group();for(let i=0;i<profile.crystals;i++){const u=.10+Math.pow(r(),.82)*.82,a=r()*TAU,rr=radiusAt(u)*(1.015+r()*.10),x=crystal(r);x.position.set(Math.cos(a)*rr,C.baseY+u*C.height,Math.sin(a)*rr);x.rotation.y=r()*TAU;crystalGroup.add(x);}group.add(crystalGroup);
 const core=snowflake(texture);group.add(core.group);
 const hit=new THREE.Mesh(new THREE.ConeGeometry(C.radius,C.height,28,1,true),new THREE.MeshBasicMaterial({transparent:true,opacity:0,colorWrite:false,depthWrite:false}));hit.position.y=C.baseY+C.height*.5;group.add(hit);
 const stats={nebula:profile.nebula,branch:profile.branch,sparkle:profile.sparkle,drift:profile.drift,crystals:profile.crystals,ribbons:3,totalParticles:profile.nebula+profile.branch+profile.sparkle+profile.drift};
 let burstPower=0;
 return {group,stats,baseScale:C.scale,burst(){burstPower=1;},update(time,dt=1/60){
  burstPower=Math.max(0,burstPower-dt*.75);const breath=1+Math.sin(time*C.motion.breathSpeed)*.012+burstPower*.035;
  fog.material.opacity=.30+.10*(.5+.5*Math.sin(time*.72));branch.material.opacity=.62+.14*(.5+.5*Math.sin(time*.88+1));spark.material.opacity=.76+.20*(.5+.5*Math.sin(time*1.7));drift.material.opacity=.40+.22*(.5+.5*Math.sin(time*.52+2));
  auroraGroup.rotation.y=time*C.motion.auroraRotation;crystalGroup.rotation.y=-time*C.motion.crystalRotation;crystalGroup.children.forEach((x,i)=>{x.rotation.x=Math.sin(time*.35+i)*.025;});drift.points.rotation.y=time*C.motion.driftRotation;core.gem.scale.setScalar(breath);core.halo.material.opacity=.48+.22*(.5+.5*Math.sin(time*1.3));core.group.rotation.z=Math.sin(time*.18)*.035;
 },dispose(){
  for(const x of [fog,branch,spark,drift]){x.geometry.dispose();x.material.dispose();}
  for(const x of aurora){x.geometry.dispose();x.material.dispose();}
  trunkGeo.dispose();trunkMat.dispose();branchGeo.dispose();branchMat.dispose();
  crystalGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
  core.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});core.stampTexture.dispose();
  hit.geometry.dispose();hit.material.dispose();texture.dispose();
 }};
}
