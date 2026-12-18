// A walk to the foot of the sky stair. The same terrain and solids are used
// by the walking controller, including tiny railings and the bridge edges.
window.snowPath=function snowPath(env,x,z){
  'use strict';
  const {hypot,round,abs,min}=Math;
  const start={x,z},goal={x:0,z:37};
  if(!Number.isFinite(x)||!Number.isFinite(z)||env.blocked(x,z,.34,env.height(x,z)))return null;
  const pressed=env.blocked(x,z,.46,env.height(x,z));
  const tight=pressed&&env.blocked(x,z,.36,env.height(x,z));
  function clear(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);
    let h=env.height(a.x,a.z),distance=0;
    // Leave half a sample of extra clearance. A player initially pressed
    // against a post can ease out without the usual pathfinding margin.
    while(distance<d){
      const squeeze=a===start&&pressed&&distance<.9;
      distance=min(d,distance+(squeeze?.017:.18));
      const px=a.x+dx*distance/d,pz=a.z+dz*distance/d,y=env.height(px,pz);
      const r=squeeze?(tight&&distance<.22?.34:.37):.46;
      if(abs(y-h)>.54||env.blocked(px,pz,r,y))return false;
      h=y;
    }
    return true;
  }
  if(clear(start,goal))return [goal];

  // Weighted A* on the valley's metre grid. Never round the player's actual
  // location into a wall. Connect to the first grid cells by swept segments.
  const best=new Map(),heap=[];
  function offer(prev,X,Z){
    const key=(X+140)*300+Z+140,cost=prev.cost+hypot(X-prev.x,Z-prev.z);
    const known=best.get(key);
    if(known&&(known.done||known.cost<=cost+1e-6))return;
    const node={x:X,z:Z,key,cost,prev,score:cost+1.34*hypot(X,Z-37)};
    if(!clear(prev,node))return;
    best.set(key,node);
    let i=heap.length;
    while(i>0){
      const parent=(i-1)>>1;
      if(heap[parent].score<=node.score)break;
      heap[i]=heap[parent];i=parent;
    }
    heap[i]=node;
  }
  function pop(){
    const head=heap[0],tail=heap.pop();
    if(heap.length){
      let i=0;
      for(let j=1;j<heap.length;j=2*i+1){
        if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;
        if(tail.score<=heap[j].score)break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=tail;
    }
    return head;
  }
  start.cost=0;
  const X=round(x),Z=round(z);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)offer(start,X+i,Z+j);
  let visits=0;
  while(heap.length){
    const node=pop();
    if(best.get(node.key)!==node||node.done)continue;
    node.done=true;
    const arrived=node.x===0&&node.z===37;
    if(arrived||(++visits%12===0&&clear(node,goal))){
      const turns=arrived?[]:[goal];
      for(let p=node;p.prev;p=p.prev)turns.push({x:p.x,z:p.z});
      // Pull the route taut, but only across another fully walkable chord.
      const path=[];
      for(let a=start,i=turns.length-1;i>=0;){
        let j=i,limit=-1;
        while(j-limit>1){
          const k=(j+limit)>>1;
          if(clear(a,turns[k]))j=k;else limit=k;
        }
        a=turns[j];
        if(a.x!==x||a.z!==z)path.push(a);
        i=j-1;
      }
      return path;
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(i||j)offer(node,node.x+i,node.z+j);
    }
  }
  return null;
};
