import React,{useId,useMemo,useRef,useState} from 'react';
import {label} from './logic.mjs';
import {compareAcrossTexts,isSemanticComparison,relationLabel} from './cross-text-model.mjs';
import './cross-text.css';

const pageSize=4;
const lookup=(data,id)=>data.nodes instanceof Map?data.nodes.get(id):data.nodes.find(n=>n.id===id);

export default function CrossTextComparison({focus,data,language='sinhala',onSelectReceipt}){
  const comparison=useMemo(()=>compareAcrossTexts(data,focus),[data,focus]);
  return comparison?<ComparisonTabs key={comparison.id} {...{comparison,data,language,onSelectReceipt}}/>:null;
}

function ComparisonTabs({comparison,data,language,onSelectReceipt}){
  const base=useId(), tabs=useRef([]);
  const bookList=comparison.sections;
  const [active,change]=useState(()=>bookList.findIndex(b=>b.items.length));
  const [shown,setShown]=useState({});
  const b=bookList[active];
  const visible=shown[b.id]??pageSize;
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
        <p className="cross-text-kicker">Collection evidence</p>
        <h3 id={base+'-title'}>Cross-Text Comparison</h3>
      </div>
      <span className="cross-text-badge">{comparison.bookCount} / {bookList.length} books</span>
    </header>
    <p className="cross-text-concept">{label(comparison.node,language)}</p>
    <div className="cross-text-tabs" role="tablist" aria-label="Compare evidence by collection">
      {bookList.map((book,i)=><button type="button" key={book.id} role="tab"
        aria-controls={base+'-panel-'+book.id} aria-selected={i===active} id={base+'-tab-'+book.id}
        tabIndex={i===active?0:-1} ref={el=>{tabs.current[i]=el;}}
        onKeyDown={e=>switchByKey(e,i)} onClick={()=>change(i)}>
        {book.label}
      </button>)}
    </div>
    {bookList.map((book,i)=><div key={book.id} className="cross-text-panel" role="tabpanel"
      id={base+'-panel-'+book.id} aria-labelledby={base+'-tab-'+book.id} tabIndex={0} hidden={i!==active}>
      {i===active&&(!book.items.length?
      <p className="cross-text-note">No verified connection in this indexed collection. That does not establish absence from the original text.</p>:
      <>
        <p className="cross-text-count">{book.receiptCount} cited {book.receiptCount===1?'passage':'passages'} · {book.semanticCount} semantic {book.semanticCount===1?'link':'links'}</p>
        <ol className="cross-text-list">
          {book.items.slice(0,visible).map(({edge,ref,sourcePali,sourceSinhala})=>{
            const semantic=isSemanticComparison(edge);
            const actor=label(lookup(data,edge.source_id),language)||edge.source_id;
            const target=label(lookup(data,edge.target_id),language)||edge.target_id;
            return <li key={[ref,edge.source_id,edge.relation_type,edge.target_id].join('|')} className="cross-text-card">
              <div className="cross-text-meta"><span>{ref}</span><small>{semantic?'Semantic relation':'Bilingual mention'}</small></div>
              {semantic?<p className="cross-text-predicate"><strong>{actor}</strong>
                <span> <span aria-hidden="true">→ </span>{relationLabel(edge.relation_type)}<span aria-hidden="true"> →</span> </span>
                <strong>{target}</strong></p>:<p className="cross-text-predicate">Attests <strong>{target}</strong>; this is a word mention, not a causal claim.</p>}
              {edge.editorial_scope&&<p className="cross-text-editorial"><strong>Editorial scope:</strong> {edge.editorial_scope}</p>}
              {!!edge.editorial_conditions?.length&&<div className="cross-text-editorial"><strong>Conditions</strong>
                <ul>{edge.editorial_conditions.map((condition,i)=><li key={i}>{condition}</li>)}</ul></div>}
              <div className="cross-text-actions">
                {onSelectReceipt&&<button type="button" onClick={()=>onSelectReceipt(ref,edge)}>Show receipt</button>}
                <a href={sourcePali} target="_blank" rel="noreferrer" aria-label={'Open BJT Pāli source '+ref}>BJT Pāli</a>
                <a href={sourceSinhala} target="_blank" rel="noreferrer" aria-label={'Open BJT Sinhala source '+ref}>BJT Sinhala</a>
              </div>
            </li>
          })}
        </ol>
        {visible<book.items.length&&<button className="cross-text-more" type="button"
          onClick={()=>setShown({...shown,[book.id]:visible+pageSize})}>Show more · {book.items.length-visible} left</button>}
        <p className="cross-text-note">Comparing citations does not make the passages interchangeable. Editorial notes are not source quotations.</p>
      </>)}
    </div>)}
  </section>;
}
