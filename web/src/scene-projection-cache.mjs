// Pure screen-space cache: only actual projected samples from existing summary
// curves are indexed. No semantic relationships or pick identities change.
export function polylineBounds(points) {
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,segments=0,prev=null;
 for(const p of points){
  if(prev&&p){left=Math.min(left,p.x,prev.x);right=Math.max(right,p.x,prev.x);top=Math.min(top,p.y,prev.y);bottom=Math.max(bottom,p.y,prev.y);segments++;}
  prev=p;
 }
 return segments?{left,right,top,bottom}:null;
}
export function inPaddedBounds(box,x,y,pad) {
 return Boolean(box&&x>=box.left-pad&&x<=box.right+pad&&y>=box.top-pad&&y<=box.bottom+pad);
}
export function segmentDistance(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,u=d?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/d)):0;
 return Math.hypot(x-a.x-u*dx,y-a.y-u*dy);
}
export function createScreenPickCache({project,nodes,curves,radius}) {
 let key=null,nodeScreens=[],arcScreens=[],builds=0,checks=0,sampleProjections=0;
 const ensure=(next)=>{
  if(key===next)return;
  key=next;builds++;
  nodeScreens=nodes().flatMap(n=>{const p=project(n.x,n.y,n.z);return p?[{p,r:Math.max(9,radius(n)*.6)}]:[];});
  arcScreens=curves.map(f=>{
    // A cubic Bezier's screen projection is inside the projected control
    // hull when all controls are inside the frustum (positive perspective
    // weights). If clipping obscures any control, do not reject: fall back
    // to the exact sampled polyline and its visible-segment AABB.
    const control=f.controls?.map(p=>project(p.x,p.y,p.z));
    const coarse=control?.length===4&&control.every(Boolean)?{left:Math.min(...control.map(p=>p.x)),right:Math.max(...control.map(p=>p.x)),top:Math.min(...control.map(p=>p.y)),bottom:Math.max(...control.map(p=>p.y))}:null;
    return {f,coarse,points:null,box:null};
  });
 };
 return {
  invalidate(){key=null;},
  hit(next,x,y,tolerance){
   ensure(next);
   if(nodeScreens.some(({p,r})=>Math.hypot(x-p.x,y-p.y)<r))return null;
   let winner=null,best=tolerance;
   for(const row of arcScreens){
    if(row.coarse&&!inPaddedBounds(row.coarse,x,y,best))continue;
    if(!row.points){row.points=row.f.points.map(p=>{sampleProjections++;return project(p.x,p.y,p.z);});row.box=polylineBounds(row.points);}
    if(!inPaddedBounds(row.box,x,y,best))continue;
    let prev=null;for(const p of row.points){if(prev&&p){checks++;const d=segmentDistance(x,y,prev,p);if(d<best){winner=row.f.record;best=d;}}prev=p;}
   }
   return winner;
  },
  diagnostics(){return {builds,segmentChecks:checks,sampleProjections};}
 };
}
// Geometry read phase is event-driven. A short bounded transition window may
// refresh overlay rectangles, but stationary RAFs reuse the last snapshot.
export function createLayoutCache(read,{now=()=>performance.now()}={}) {
 let value=null,dirty=true,until=0,reads=0;
 return {
  invalidate(ms=0){dirty=true;if(ms>0)until=Math.max(until,now()+ms);},
  get(){if(dirty||!value||until>0){dirty=false;value=read();reads++;if(now()>=until)until=0;}return value;},
  pending(){return dirty||!value||until>0;},reads(){return reads;}
 };
}
