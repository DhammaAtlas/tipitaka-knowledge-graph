import React,{useEffect,useId,useRef,useState} from 'react';
import {t,localizedJourney} from './i18n.mjs';
import {COMMAND_GROUPS,commandCopy} from './command-search.mjs';
const names={concept:'commandConcepts',sutta:'commandSuttas',verse:'commandVerses',guide:'commandGuides'};
export default function CommandPalette({language,launcher,open,onClose,query,onQuery,groups,onChoose,onHover,busy,error,coverage={loaded:0,total:0},titleBusy=false,titleError='',onLoadTitles,searchMetrics={}}){
 const dialog=useRef(null),input=useRef(null),id=useId(),[cursor,setCursor]=useState(0);
 const ordered=COMMAND_GROUPS.flatMap(kind=>groups.get(kind)??[]);
 const items=useRef(new Map());
 useEffect(()=>{
   if(open&&!dialog.current?.open){
     dialog.current?.showModal();
     input.current?.focus();
     input.current?.select();
   }else if(!open&&dialog.current?.open)dialog.current.close();
 },[open]);
 useEffect(()=>{setCursor(0);},[query]);
 const chosen=ordered[cursor]??ordered[0],complete=coverage.total>0&&coverage.loaded===coverage.total;
 const groupName=kind=>kind==='book'?commandCopy(language,'books'):t(language,names[kind]);
 const optionId=item=>id+'-'+item.kind+'-'+item.id;
 const keyDown=e=>{
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     if(!ordered.length)return;
     e.preventDefault();
     const change=e.key==='ArrowDown'?1:-1,index=(cursor+change+ordered.length)%ordered.length;
     setCursor(index);items.current.get(optionId(ordered[index]))?.scrollIntoView({block:'nearest'});
   }else if(e.key==='Enter'&&chosen&&!busy){e.preventDefault();onChoose(chosen);}
 };
 const close=()=>{onHover?.(null);onClose();requestAnimationFrame(()=>launcher?.current?.focus());};
 return <dialog className="command-dialog glass" ref={dialog} aria-labelledby={id+'-title'}
  onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
  <div className="command-inner">
   <header className="command-heading"><h2 id={id+'-title'}>{t(language,'commandTitle')}</h2>
    <button type="button" className="icon-button" aria-label={t(language,'commandClose')} onClick={close}>×</button></header>
   <label className="sr-only" htmlFor={id+'-input'}>{t(language,'commandSearch')}</label>
   <input ref={input} id={id+'-input'} className="command-input" type="search" aria-controls={id+'-results'}
    aria-activedescendant={chosen?optionId(chosen):undefined} role="combobox" aria-expanded={open&&ordered.length>0} aria-autocomplete="list"
    value={query} onChange={e=>onQuery(e.target.value)} onKeyDown={keyDown} placeholder={t(language,'commandPlaceholder')}/>
   <div id={id+'-results'} className="command-results" role="listbox" aria-busy={busy} data-search-query={searchMetrics.query} data-search-ms={searchMetrics.ms?.toFixed(3)} data-search-index-ms={searchMetrics.indexMs?.toFixed(3)} data-search-indexed={searchMetrics.indexed} data-search-scope={searchMetrics.scope} data-title-covered={coverage.loaded} data-title-total={coverage.total}>
    {COMMAND_GROUPS.map(kind=>{const list=groups.get(kind)??[];
      return list.length>0&&<section className="command-group" key={kind} role="group" aria-label={groupName(kind)}>
        <h3>{groupName(kind)}</h3>
        {list.map(item=><button type="button" className="command-option" role="option" tabIndex={-1} ref={el=>{if(el)items.current.set(optionId(item),el);else items.current.delete(optionId(item));}}
          key={item.id} id={optionId(item)} aria-selected={item===chosen} disabled={busy} onMouseEnter={()=>{setCursor(ordered.indexOf(item));onHover?.(item);}} onMouseLeave={()=>onHover?.(null)} onClick={()=>onChoose(item)}>
          <span>{item.guide?localizedJourney(item.guide,language).title:item.title}</span>{item.kind==='sutta'||item.kind==='verse'?<small>{item.title!==item.id?item.id:''}</small>:null}
        </button>)}
      </section>;
    })}
   </div>
   <div className="command-status" role="status">{error?t(language,'commandMissing',{ref:error}):busy?t(language,'loadingCollection'):query.trim()&&!ordered.length?(complete?t(language,'commandNoResults'):commandCopy(language,'none')):t(language,'commandHint')}</div>
   <div className="command-status" aria-live="polite" data-title-coverage>
    <p>{complete?commandCopy(language,'complete'):commandCopy(language,'loaded')} {commandCopy(language,'partial',coverage)}</p>
    {titleError&&<p role="alert">{titleError}</p>}
    {!complete&&onLoadTitles&&<button type="button" data-command-search-all-titles={searchMetrics.scope==='all'?'true':undefined} data-command-load-titles aria-busy={titleBusy} disabled={titleBusy} onClick={onLoadTitles}>{commandCopy(language,titleBusy?'loading':searchMetrics.scope==='all'?'allTitles':'scopedTitles')}</button>}
   </div>
  </div>
 </dialog>;
}
