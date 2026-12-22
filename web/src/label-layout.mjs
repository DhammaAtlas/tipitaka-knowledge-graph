// Deterministic, bounded screen-space label placement in CSS pixels.
// Anchors remain fixed. The renderer can draw a leader for displaced labels.
export const LABEL_ZOOM=Object.freeze({local:1.2,detail:1.65});
const defaults={width:0,height:0,mode:'canonical',zoom:1,showAllCanonical:false,margin:7,gap:3};
const placements=[
 [0,1], [0,-1], [1,0], [-1,0], [1,1], [-1,1], [1,-1], [-1,-1],
];
const finite=Number.isFinite;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const mandatory=n=>Boolean(n.selected||n.endpoint||n.path||n.neighbor);
const priority=n=>n.selected?0:n.endpoint?1:n.path?2:n.neighbor?3:n.hovered?4:n.galaxyTitle?4.5:n.flagship?4.75:n.bridge?5:n.local?6:n.canonical?7:n.vagga?8:9;
const rect=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height,width,height});
const overlap=(a,b,gap)=>a.left<b.right+gap&&a.right+gap>b.left&&a.top<b.bottom+gap&&a.bottom+gap>b.top;

function obstacleRect(o,width,height){
 if(!o||![o.left,o.top,o.right,o.bottom].every(finite))return null;
 const left=clamp(o.left,0,width),top=clamp(o.top,0,height);
 const w=clamp(o.right,0,width)-left,h=clamp(o.bottom,0,height)-top;
 return w>0&&h>0?rect(left,top,w,h):null;
}
function collisionGrid(gap){
 const cells=new Map(),cellSize=48;
 function visit(box,fn,extra=0){
  const l=Math.floor((box.left-extra)/cellSize), r=Math.floor((box.right+extra)/cellSize);
  const t=Math.floor((box.top-extra)/cellSize), b=Math.floor((box.bottom+extra)/cellSize);
  for(let i=l;i<=r;i++)for(let j=t;j<=b;j++)if(fn(i+','+j))return true;
  return false;
 }
 return {
  insert(box){visit(box,key=>{const set=cells.get(key);if(set)set.push(box);else cells.set(key,[box]);});},
  blocked(box){
   const checked=new Set();
   return visit(box,key=>{
    for(const record of cells.get(key)??[]){
      if(checked.has(record))continue;
      if(overlap(box,record,gap))return true;
      checked.add(record);
    }
    return false;
   },gap);
  },
 };
}
function eligible(n,options){
 const {mode,zoom,showAllCanonical}=options;
 if(mandatory(n)||n.hovered||n.bridge)return true;
 // Scope/graph filtering preselects what nodes are visible; this is labels only.
 if(showAllCanonical&&n.canonical&&!n.contextual)return true;
 if(mode==='full'){
  if(zoom<LABEL_ZOOM.local)return false;
  if(zoom<LABEL_ZOOM.detail)return Boolean(n.local);
  return Boolean(n.local||n.canonical||n.vagga||n.contextual);
 }
 if(n.canonical&&!n.contextual)return true;
 return Boolean((mode==='contextual'&&zoom>=LABEL_ZOOM.local&&n.local)||zoom>=LABEL_ZOOM.detail);
}
function findBox(n,grid,settings,previous){
 const {width,height,margin}=settings,w=n.width,h=n.height;
 if(w>width-2*margin||h>height-2*margin)return null;
 const levels=mandatory(n)?7:(n.bridge||n.hovered)?3:2;
 const radius=finite(n.radius)?clamp(n.radius,0,30):8;
 const maxSlots=levels*placements.length;
 const tested=new Set();
 const trySlot=slot=>{
  const [sx,sy]=placements[slot%placements.length],level=Math.floor(slot/placements.length);
  const xOffset=radius+3+level*Math.min(24,Math.max(12,w/4));
  const yOffset=radius+3+level*Math.min(28,Math.max(12,h+3));
  // Clamp screen edges, while rejecting placements that would cover the anchor.
  const left=clamp(n.x+(sx<0?-w-xOffset:sx>0?xOffset:-w/2),margin,width-margin-w);
  const top=clamp(n.y+(sy<0?-h-yOffset:sy>0?yOffset:-h/2),margin,height-margin-h);
  const key=left+','+top;
  if(tested.has(key))return null;
  tested.add(key);
  const box=rect(left,top,w,h);
  const nodeBox=rect(n.x-radius+1,n.y-radius+1,Math.max(2,2*radius-2),Math.max(2,2*radius-2));
  if(overlap(box,nodeBox,0)||grid.blocked(box))return null;
  return {...box,slot,displaced:slot!==0||left!==n.x-w/2||top!==n.y+yOffset};
 };
 if(Number.isInteger(previous?.slot)&&previous.slot>=0&&previous.slot<maxSlots){
  const reused=trySlot(previous.slot);if(reused)return reused;
 }
 for(let slot=0;slot<maxSlots;slot++){
  const result=trySlot(slot);if(result)return result;
 }
 return null;
}

export function layoutLabels(candidates,input={}){
 const settings={...defaults,...input};
 for(const key of ['width','height','zoom','margin','gap']){
  if(!finite(settings[key]))settings[key]=defaults[key];
 }
 // Browser dimensions should be in CSS px. Bound visited grid cells for bad inputs.
 const width=clamp(settings.width,0,16384),height=clamp(settings.height,0,16384);
 settings.width=width;settings.height=height;
 settings.margin=clamp(settings.margin,0,Math.floor(Math.min(width,height)/2));
 settings.gap=clamp(settings.gap,0,16);
 const grid=collisionGrid(settings.gap),labels=[],hiddenMandatory=[];
 for(const o of settings.obstacles??[]){
  const box=obstacleRect(o,width,height);if(box)grid.insert(box);
 }
 const previous=settings.previous instanceof Map?settings.previous:new Map();
 const attempted=candidates.filter(n=>n&&typeof n.id==='string'&&eligible(n,settings));
 attempted.sort((a,b)=>priority(a)-priority(b)||(finite(b.degree)?b.degree:0)-(finite(a.degree)?a.degree:0)||byId(a,b));
 const seen=new Set();
 let omittedOptional=0;
 for(const n of attempted){
  if(seen.has(n.id))continue;
  seen.add(n.id);
  const visible=n.visible!==false&&[n.x,n.y,n.width,n.height].every(finite)&&n.width>0&&n.height>0&&n.x>=0&&n.x<=width&&n.y>=0&&n.y<=height;
  const box=visible?findBox(n,grid,settings,previous.get(n.id)):null;
  if(box){
   grid.insert(box);labels.push({...n,...box,rect:{left:box.left,top:box.top,right:box.right,bottom:box.bottom,width:box.width,height:box.height}});
  }else if(mandatory(n))hiddenMandatory.push(n.id);
  else omittedOptional++;
 }
 return {labels,hiddenMandatory,omittedOptional};
}
