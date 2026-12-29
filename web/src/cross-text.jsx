import {canonicalName} from './canonical-books.mjs';
import React,{useId,useMemo,useRef,useState} from 'react';
import {label} from './logic.mjs';
import {compareAcrossTexts,isSemanticComparison,partitionPendingChapters} from './cross-text-model.mjs';
import {t,collectionLabel,relationLabel} from './i18n.mjs';
import {EditorialNote} from './reading.jsx';
import './cross-text.css';

const pageSize=4;
const lookup=(data,id)=>data.nodes instanceof Map?data.nodes.get(id):data.nodes.find(n=>n.id===id);

export default function CrossTextComparison({focus,data,language='sinhala',onSelectReceipt,onRequestBook,includeSingle=false}){
  const comparison=useMemo(()=>compareAcrossTexts(data,focus,{includeSingle}),[data,focus,includeSingle]);
  return comparison?<ComparisonTabs key={comparison.id} {...{comparison,data,language,onSelectReceipt,onRequestBook}}/>:null;
}

function ComparisonTabs({comparison,data,language,onSelectReceipt,onRequestBook}){
  const base=useId(), tabs=useRef([]);
  const tx=(key,vars)=>t(language,key,vars);
  const bookList=comparison.sections;
  const [active,change]=useState(()=>Math.max(0,bookList.findIndex(b=>b.receiptCount)));
  const [shown,setShown]=useState({});
  const b=bookList[active]??bookList[0];
  const visible=shown[b.id]??pageSize;
  const pending=partitionPendingChapters(b.chapters);
  const loadChapter=ch=><button key={ch.id} data-compare-chapter={ch.id} className="cross-text-more" type="button" onClick={()=>onRequestBook(ch.id)}>{tx('loadPassages',{book:b.chapters.length===1?canonicalName(b,language):collectionLabel(ch.id,language,data.books)})}</button>;
  const coverage=book=><p className="cross-text-count" data-comparison-indexed={book.receiptCount} data-comparison-available={book.loadedReceiptCount}>{tx('compareLoadedCounts',{indexed:book.receiptCount,loaded:book.loadedReceiptCount,semantic:book.semanticCount})}</p>;
  const switchByKey=(e,index)=>{
    let next=index;
    if(e.key==='ArrowRight')next=(index+1)%bookList.length;
    else if(e.key==='ArrowLeft')next=(index+bookList.length-1)%bookList.length;
    else if(e.key==='Home')next=0;
    else if(e.key==='End')next=bookList.length-1;
    else return;
    e.preventDefault();
    change(next);
    tabs.current[next]?.focus();
  };
  return <section className="cross-text" aria-labelledby={base+'-title'}>
    <header className="cross-text-head">
      <div>
        <p className="cross-text-kicker">{tx('compareKicker')}</p>
        <h3 id={base+'-title'}>{tx('compareTitle')}</h3>
      </div>
      <span className="cross-text-badge">{tx('compareBookCount',{count:comparison.bookCount,total:bookList.length})}</span>
    </header>
    <p className="cross-text-concept">{label(comparison.node,language)}</p>
    <div className="cross-text-tabs" role="tablist" aria-label={tx('compareTablist')}>
      {bookList.map((book,i)=><button type="button" key={book.id} role="tab"
        aria-controls={base+'-panel-'+book.id} aria-selected={i===active} id={base+'-tab-'+book.id}
        tabIndex={i===active?0:-1} ref={el=>{tabs.current[i]=el;}}
        onKeyDown={e=>switchByKey(e,i)} onClick={()=>change(i)}>
        {canonicalName(book,language)}
      </button>)}
    </div>
    {bookList.map((book,i)=><div key={book.id} className="cross-text-panel" role="tabpanel"
      id={base+'-panel-'+book.id} aria-labelledby={base+'-tab-'+book.id} tabIndex={0} hidden={i!==active}>
      {i===active&&book.needsLoad&&onRequestBook&&<div className="cross-text-chapters">
        <div className="cross-text-chapter-grid">{pending.first.map(loadChapter)}</div>
        {pending.rest.length>0&&<details className="cross-text-chapter-disclosure"><summary>{tx('receiptMoreCollections',{count:pending.rest.length})}</summary><div className="cross-text-chapter-grid">{pending.rest.map(loadChapter)}</div></details>}
      </div>}
      {i===active&&(!book.items.length?
      book.receiptCount>0?coverage(book):<p className="cross-text-note">{tx('compareNoMatch')}</p>:
      <>
        {coverage(book)}
        <ol className="cross-text-list">
          {book.items.slice(0,visible).map(({edge,ref,sourcePali,sourceSinhala})=>{
            const semantic=isSemanticComparison(edge);
            const actor=label(lookup(data,edge.source_id),language)||edge.source_id;
            const target=label(lookup(data,edge.target_id),language)||edge.target_id;
            return <li key={[ref,edge.source_id,edge.relation_type,edge.target_id].join('|')} className="cross-text-card">
              <div className="cross-text-meta"><span>{ref}</span><small>{tx(semantic?'compareSemantic':'compareMention')}</small></div>
              {semantic?<p className="cross-text-predicate"><strong>{actor}</strong>
                <span> <span aria-hidden="true">→ </span>{relationLabel(edge.relation_type,language)}<span aria-hidden="true"> →</span> </span>
                <strong>{target}</strong></p>:<p className="cross-text-predicate">{tx('compareMentionNote',{target})}</p>}
              <EditorialNote edge={edge} language={language}/>
              <div className="cross-text-actions">
                {onSelectReceipt&&<button type="button" onClick={()=>onSelectReceipt(ref,edge)}>{tx('compareOpenReceipt')}</button>}
                <a href={sourcePali} target="_blank" rel="noreferrer" aria-label={tx('compareOpenPali',{ref})}>{tx('compareBjtPali')}</a>
                <a href={sourceSinhala} target="_blank" rel="noreferrer" aria-label={tx('compareOpenSinhala',{ref})}>{tx('compareBjtSinhala')}</a>
              </div>
            </li>
          })}
        </ol>
        {visible<book.items.length&&<button className="cross-text-more" type="button"
          onClick={()=>setShown({...shown,[book.id]:visible+pageSize})}>{tx('compareMore',{count:book.items.length-visible})}</button>}
        <p className="cross-text-note">{tx('compareNotInterchangeable')}</p>
      </>)}
    </div>)}
  </section>;
}
