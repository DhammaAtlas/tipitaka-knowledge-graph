// Preserve the actual settled macro framing across portal content epochs.
// The renderer/camera remain the same, while ForceGraph's graph bounding
// boxes can briefly refer to the old portal topology during a return.
export function createCameraHomeStore(limit=8){
 const homes=new Map(),xyz=v=>({x:Number(v.x),y:Number(v.y),z:Number(v.z)});
 return {
  remember(width,height,position,target){
   if(!Number.isFinite(width)||!Number.isFinite(height)||!width||!height)return false;
   const p=xyz(position),t=xyz(target);
   if(![...Object.values(p),...Object.values(t)].every(Number.isFinite))return false;
   const key=width+'x'+height;homes.delete(key);homes.set(key,{position:p,target:t});
   if(homes.size>limit)homes.delete(homes.keys().next().value);return true;
  },
  recall(width,height){const home=homes.get(width+'x'+height);return home?{position:{...home.position},target:{...home.target}}:null;},
  get size(){return homes.size;},
 };
}
