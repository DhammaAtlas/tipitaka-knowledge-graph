// Cap actual rendered pixels, not CSS dimensions or input/layout coordinates.
// HTML labels and inspector retain their full native browser resolution.
export const MAX_FRAMEBUFFER_PIXELS=1_000_000;
export const MAX_DEVICE_SCALE=1.75;
export function framebufferPolicy(width,height,dpr=1,mode='galaxy'){
 const w=Math.max(1,Math.floor(Number.isFinite(width)?width:1));
 const h=Math.max(1,Math.floor(Number.isFinite(height)?height:1));
 const ratio=Math.max(.1,Number.isFinite(dpr)&&dpr>0?dpr:1);
 const maximum=mode==='full'?1.35:MAX_DEVICE_SCALE;
 const pixelRatio=Math.min(ratio,maximum,Math.sqrt(MAX_FRAMEBUFFER_PIXELS/(w*h)));
 const pixelWidth=Math.max(1,Math.floor(w*pixelRatio)),pixelHeight=Math.max(1,Math.floor(h*pixelRatio));
 return {pixelRatio,pixelWidth,pixelHeight,pixelCount:pixelWidth*pixelHeight,antialias:false};
}
