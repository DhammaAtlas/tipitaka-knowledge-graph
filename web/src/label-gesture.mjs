// The browser's native click belongs to the button that received the press.
// Moving/replacing projected HTML labels between pointerdown and pointerup
// can otherwise discard the click or send it to the canvas. Hold layout
// briefly on hover and throughout a valid primary pointer gesture. Never
// synthesize a click; preserve keyboard activation and reject drags.
export function createLabelGestureGuard({now=()=>performance.now(),setTimer=setTimeout,clearTimer=clearTimeout,onChange=()=>{},hoverMs=250,dragPx=8}={}){
 let hover=null,hoverUntil=0,active=null,lastRejected=null,timer=null;
 const resetTimer=()=>{if(timer!==null){clearTimer(timer);timer=null;}};
 const changed=()=>onChange();
 const clearActive=()=>{resetTimer();active=null;changed();};
 const expire=()=>{timer=null;if(active?.released){if(!active.valid)lastRejected={key:active.key,until:now()+500};active=null;changed();}};
 return {
  enter(key){if(active)return;hover=key;hoverUntil=now()+hoverMs;changed();},
  leave(key){if(hover===key){hover=null;hoverUntil=0;changed();}},
  locked(){return Boolean(active)||Boolean(hover&&now()<hoverUntil);},
  pressed(){return Boolean(active);},
  begin(key,e){
    if(e.isPrimary===false||e.button!==0||active)return false;
    resetTimer();lastRejected=null;active={key,pointerId:e.pointerId,x:e.clientX,y:e.clientY,released:false,valid:true};changed();return true;
  },
  end(key,e,cancel=false){
    if(!active||active.released||active.key!==key||active.pointerId!==e.pointerId)return;
    active.released=true;active.valid=!cancel&&Math.hypot(e.clientX-active.x,e.clientY-active.y)<=dragPx;
    resetTimer();timer=setTimer(expire,0);
  },
  activate(key,e){
    if(e.detail===0)return true; // native keyboard / assistive activation
    if(active){
      const valid=active.key===key&&active.released&&active.valid;
      if(!valid)lastRejected={key,until:now()+500};
      clearActive();return valid;
    }
    if(lastRejected?.key===key&&now()<lastRejected.until)return false;
    return true;
  },
  cancel(){hover=null;hoverUntil=0;lastRejected=null;clearActive();},
 };
}
