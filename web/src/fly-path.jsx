import React,{useEffect,useMemo,useState} from 'react';
import {verifiedFlyStops} from './fly-path-model.mjs';
import {dossierText} from './dossier-copy.mjs';
import {label} from './logic.mjs';
import {collectionLabel,relationLabel,t} from './i18n.mjs';
import {EditorialNote,ReceiptBody} from './reading.jsx';
import './fly-path.css';

export default function FlyPath({data,steps,kind='route',activeIndex,onStep,language,loader,flyFocus,enabled=true}){
 const model=useMemo(()=>verifiedFlyStops(data,steps,kind),[data,steps,kind]);
 // Changing the route creates a clean controller rather than continuing an
 // old timer on a different sequence.
 return <PathPlayer key={model.signature} {...{model,data,activeIndex,onStep,language,loader,flyFocus,enabled}}/>;
}
function PathPlayer({model,data,activeIndex,onStep,language,loader,flyFocus,enabled}){
 const [open,setOpen]=useState(false),[playing,setPlaying]=useState(false),[cursor,setCursor]=useState(0);
 const [reduced,setReduced]=useState(()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false);
 const tx=(k,v)=>dossierText(language,k,v),stops=model.stops,current=stops[cursor];
 useEffect(()=>{const q=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');if(!q)return;
 const sync=()=>{setReduced(q.matches);if(q.matches)setPlaying(false);};q.addEventListener('change',sync);return()=>q.removeEventListener('change',sync);},[]);
 useEffect(()=>{if(!enabled){setPlaying(false);setOpen(false);}},[enabled]);
 useEffect(()=>{if(!open||!enabled||!current)return;flyFocus?.(current.edge.id);return()=>flyFocus?.(null);},[open,enabled,current?.edge.id,flyFocus]);
 const choose=index=>{
  if(index<0||index>=stops.length)return;
  setCursor(index);onStep?.(stops[index].index,stops[index]);if(index===stops.length-1)setPlaying(false);
 };
 useEffect(()=>{if(!open)return;const selected=stops.findIndex(s=>s.index===activeIndex);
  if(selected<0){setPlaying(false);setOpen(false);return;}
  if(selected!==cursor){setCursor(selected);setPlaying(false);}
 },[activeIndex,open]);
 useEffect(()=>{if(!open||!enabled||!playing||reduced)return;
  if(cursor>=stops.length-1){setPlaying(false);return;}
  const timer=setTimeout(()=>choose(cursor+1),8000);return()=>clearTimeout(timer);
 },[open,enabled,playing,reduced,cursor,model.signature]);
 if(!stops.length)return <div className="fly-path" aria-label={tx('fly')}><p className="subtle">{tx('unavailable')}</p></div>;
 return <section className="fly-path" data-fly-active={open?'true':'false'} aria-label={tx('fly')}>
  <h4>{tx('fly')}</h4><p className="subtle">{tx('flyDescription')}</p>
  {model.missing>0&&<p className="subtle">{tx('missingSteps',{count:model.missing})}</p>}
  {!open?<button type="button" disabled={!enabled} onClick={()=>{setOpen(true);const selected=stops.findIndex(s=>s.index===activeIndex);choose(Math.max(0,selected));}}>{tx('start')}</button>:<>
   <p className="fly-progress" role="status">{tx('progress',{current:cursor+1,total:stops.length})}</p>
   <div className="fly-actions" role="group" aria-label={tx('fly')}>
    <button type="button" disabled={cursor===0} onClick={()=>{setPlaying(false);choose(cursor-1);}}>{tx('previous')}</button>
    <button type="button" aria-pressed={playing} disabled={reduced||cursor===stops.length-1} onClick={()=>setPlaying(!playing)}>{tx(playing?'pause':'play')}</button>
    <button type="button" disabled={cursor===stops.length-1} onClick={()=>{setPlaying(false);choose(cursor+1);}}>{tx('next')}</button>
    <button type="button" onClick={()=>{setPlaying(false);setOpen(false);}}>{tx('close')}</button>
   </div>
   {reduced&&<p className="subtle">{tx('motion')}</p>}
   <article className="fly-evidence" data-fly-ref={current.edge.sutta_ref}>
    <p className="fly-original">{collectionLabel(current.edge.book,language,data.books)} · <bdi>{current.edge.sutta_ref}</bdi> · {t(language,'verified')}</p>
    <p className="fly-predicate"><strong>{label(data.nodes.get(current.edge.source_id),language)}</strong> → {relationLabel(current.edge.relation_type,language)} → <strong>{label(data.nodes.get(current.edge.target_id),language)}</strong></p>
    <EditorialNote edge={current.edge} language={language} showOriginal/>
    <ReceiptBody edge={current.edge} anchor={current.anchor} record={current.record} manifest={data.manifest} {...{loader,language}}/>
   </article>
  </>}
 </section>;
}
