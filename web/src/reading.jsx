import {mistakeHref} from './discovery-model.mjs';
import {discoveryCopy} from './discovery-copy.mjs';
import {claimGenre} from './claim-genre.mjs';
import React,{useEffect,useId,useState} from 'react';
import {t,relationLabel} from './i18n.mjs';
import {loadInlineReceipt} from './inline-source.mjs';
import {editorialDisplay,readingOrder,receiptLinks} from './reading-model.mjs';
import '@fontsource/cormorant-garamond/latin-600.css';
import './reading.css';

const HOSTED=import.meta.env.VITE_HOSTED_RECEIPTS==='1';

function SourceLinks({passageRef,anchor,language='sinhala',ordered=readingOrder(language),manifest,record}){
  const links=receiptLinks(passageRef,anchor,manifest,record);
  if(!links)return null;
  return <nav className="reader-originals" aria-label={t(language,'verifiedSource')}>
    {ordered.map(kind=><a key={kind} href={links[kind]} target="_blank" rel="noopener noreferrer">
      {t(language,kind==='pali'?'openPaliSource':'openSinhalaSource')}
    </a>)}
  </nav>;
}

export function EditorialNote({edge,language='sinhala',showOriginal=false}){
  const note=editorialDisplay(edge,language);
  const hasLocal=note.visibleScope||note.visibleConditions.length;
  const originalScope=showOriginal&&language!=='en'?edge?.editorial_scope:note.originalScope;
  const originalConditions=showOriginal&&language!=='en'?(edge?.editorial_conditions??[]):note.originalConditions;
  const hasOriginal=Boolean(originalScope||originalConditions.length);
  if(!hasLocal&&!hasOriginal)return null;
  return <div className="reader-editorial">
    <strong>{t(language,'editorialNote')}</strong>
    {note.visibleScope&&<p>{note.visibleScope}</p>}
    {!!note.visibleConditions.length&&<><p>{t(language,'editorialConditions')}</p><ul>{note.visibleConditions.map((s,i)=><li key={i}>{s}</li>)}</ul></>}
    {hasOriginal&&<details><summary>{t(language,'editorialOriginalEnglish')}</summary>
      {originalScope&&<p lang="en">{originalScope}</p>}
      {!!originalConditions.length&&<ul lang="en">{originalConditions.map((s,i)=><li key={i}>{s}</li>)}</ul>}
    </details>}
  </div>;
}

export function ReceiptBody({edge,anchor,language='sinhala',loader,manifest,record}){
  const [remote,setRemote]=useState(null),[attempt,retry]=useState(0);
  const ref=edge?.sutta_ref;
  const sourceAnchor=remote?.ref===ref&&remote?.expected===anchor&&remote?.attempt===attempt?remote.anchor??anchor:anchor;
  const links=receiptLinks(ref,sourceAnchor,manifest,record);
  const local=!loader&&!HOSTED&&edge?.evidence_quote_pali&&edge?.evidence_quote_sinhala
    ?{pali:edge.evidence_quote_pali,sinhala:edge.evidence_quote_sinhala}:null;
  useEffect(()=>{
    if(!ref||(!loader&&(!HOSTED||!links)))return;
    let active=true;
    const prepare=loader?loader.loadReceipt(ref,anchor):Promise.resolve({anchor});
    prepare.then(async source=>{
      const pair=source.pali&&source.sinhala?{pali:source.pali,sinhala:source.sinhala}:await loadInlineReceipt({sutta_ref:ref,bjt_anchor:source.anchor,manifest:source.manifest??manifest,record:source.record??record});
      if(active)setRemote({ref,expected:anchor,attempt,pair,anchor:source.anchor,manifest:source.manifest,record:source.record});
    }).catch(()=>{if(active)setRemote({ref,expected:anchor,attempt,failed:true});});
    return()=>{active=false;};
  },[ref,anchor,attempt,loader,manifest,record]);
  const current=remote?.ref===ref&&remote?.expected===anchor&&remote?.attempt===attempt?remote:null;
  const pair=local??current?.pair;
  const order=readingOrder(language);
  const report=mistakeHref(ref,ref);
  const genre=claimGenre(edge);
  if(!edge)return null;
  return <div className="reading-receipt">
    {genre&&<span className="reading-genre" data-claim-genre={genre}>{discoveryCopy(language,genre==="narrative_character_speech"?"genreStory":"genreAllegory")}</span>}
    {pair?<div className="reading-pair" data-first-language={order[0]}>
      {order.map(kind=><div key={kind}>
        <h4>{t(language,kind==='pali'?'paliText':'sinhalaText')}</h4>
        <blockquote lang={kind==='pali'?'pi-Sinh':'si'}>{pair[kind]}</blockquote>
      </div>)}
    </div>:current?.failed?<div className="reader-source-state" role="status">
      <p>{t(language,'sourceError')}</p>
      <button type="button" onClick={()=>retry(attempt+1)}>{t(language,'sourceRetry')}</button>
    </div>:(links||loader)?<div className="reader-source-state pending-receipt" role="status" aria-busy="true"><p>{t(language,'sourceLoading')}</p><i/><i/><i/></div>:
      <p className="reader-source-state" role="status">{t(language,'readingMissing')}</p>}
    {report&&links&&<a className="receipt-mistake" href={report} target="_blank" rel="noopener noreferrer">{discoveryCopy(language,"report")}</a>}
    <SourceLinks anchor={sourceAnchor} language={language} ordered={order} passageRef={ref} manifest={current?.manifest??manifest} record={current?.record??record}/>
  </div>;
}

export function ReadingTimeline({title,description,steps=[],activeIndex,onStep,language='sinhala'}){
  const labelId=useId();
  const current=steps[activeIndex];
  const previous=steps.findLastIndex((s,i)=>i<activeIndex&&s.available!==false&&s.edge);
  const next=steps.findIndex((s,i)=>i>activeIndex&&s.available!==false&&s.edge);
  return <section className="reading-timeline" aria-labelledby={labelId}>
    <header><h3 id={labelId}>{title||t(language,'readingTimeline')}</h3>{description&&<p>{description}</p>}</header>
    {!steps.length?<p className="reader-source-state">{t(language,'readingEmpty')}</p>:
    <ol>
      {steps.map((step,index)=>{
        const edge=step.edge;
        const ref=edge?.sutta_ref??step.ref;
        const opened=step.available!==false&&Boolean(edge);
        const selected=index===activeIndex;
        return <li key={step.id??(ref??'step')+'-'+index} data-active={selected?'true':'false'}>
          <span className="reading-step-number" aria-hidden="true">{index+1}</span>
          <div className="reading-step">
            <button type="button" disabled={!opened||!onStep} onClick={()=>onStep?.(index,step)} aria-current={selected?'step':undefined}>
              {step.title||t(language,'readingJump')}
            </button>
            {opened?<div className="reading-step-meta">
              <span className="reading-relation">{relationLabel(edge.relation_type,language)}</span>
              <span>{t(language,'reference')} <bdi>{ref}</bdi></span>
            </div>:<p className="reader-source-state">{t(language,'readingMissing')}</p>}
            {opened&&step.reverse&&<p className="reader-reverse">{t(language,'reverseTraversal')}</p>}
            {opened&&<SourceLinks passageRef={ref} anchor={step.anchor} language={language} manifest={step.manifest} record={step.record}/>}
          </div>
        </li>;
      })}
    </ol>}
    {current&&onStep&&(previous>=0||next>=0)&&<div className="reading-timeline-actions">
      {previous>=0&&<button type="button" onClick={()=>onStep(previous,steps[previous])}>{t(language,'previousPassage')}</button>}
      {next>=0&&<button type="button" onClick={()=>onStep(next,steps[next])}>{t(language,'nextPassage')}</button>}
    </div>}
  </section>;
}
