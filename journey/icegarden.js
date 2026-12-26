// A sheltered landing on the east bank. Meshes come from the Blender scene.
window.makeIceGarden=function(g,crowns,env){
  const x=34,z=-6,y=env.height(x,z),yaw=-.163;
  const shore=g.local(x,y,z,yaw),canopy=crowns.local(x,y,z,yaw);
  window.drawBlenderShore(shore,canopy);
  const [bx,by,bz]=shore.p(-5.87,.26,2.2);
  env.block(bx,bz,.32,true);env.walls.at(-1).h=by+7;
  env.trees.push({x:bx,z:bz,type:'birch'});
  // Sweep the hull with a series of overlapping circles. The low rim can
  // be jumped but the mooring post needs clearance at shoulder height.
  function solid(u,v,r,h){
    const [X,,Z]=shore.p(u,0,v);
    env.block(X,Z,r);env.walls.at(-1).h=y+h;
  }
  for(let i=-5;i<=5;i++){
    const t=i/5;
    solid(5.46+1.52*t,1.23+.8*t,.59-.33*t*t,.62+.103*t*t);
  }
  solid(4.37,2.09,.134,1.31);
  const a=Math.cos(yaw),b=Math.sin(yaw);
  function snowHeight(X,Z){
    const u=(X-x)*a+(Z-z)*b,v=(Z-z)*a-(X-x)*b;
    if(v<.08||v>5.94||Math.abs(u)>10)return -1;
    let h=-1;
    for(const [cx,cz,w,d,j,k] of drifts){
      const q=((u-cx)/w)**2+((v-cz)/d)**2;
      if(q<1)h=Math.max(h,y+j+k*(1-q)**.8);
    }
    return h;
  }
  const drifts=window.shoreDrifts||[];
  return {x,y,z,yaw,snowHeight,distance:(a,b)=>Math.hypot(x-a,z-b)};
};
