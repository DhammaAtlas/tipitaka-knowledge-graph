// Fixed Galaxy positions do not need repulsion or a long force simulation,
// but the graph renderer must actually publish their object transforms
// before zoomToFit() reads geometry bounds.
export const FIXED_GALAXY_LAYOUT_TICKS=2;

// three-forcegraph fires onEngineStop *before* its graphRender.tickFrame
// writes the final node positions, and before the renderer updates world
// matrices. Fit on the following render frame, not in the stop callback.
export function createSettledGalaxyFit({
 requestFrame=requestAnimationFrame,cancelFrame=cancelAnimationFrame,
 isAlive,updateWorld,commitFit,
}){
 let pending=null;
 return {
   schedule(){
     if(pending!==null)cancelFrame(pending);
     pending=requestFrame(()=>{
       pending=null;if(!isAlive())return;
       updateWorld();commitFit();
     });
   },
   cancel(){
     if(pending!==null)cancelFrame(pending);
     pending=null;
   }
 };
}
