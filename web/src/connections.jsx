import React,{useId,useMemo} from 'react';
import {connectedConceptGroups} from './connection-model.mjs';
import {label} from './logic.mjs';
import {relationLabel,t} from './i18n.mjs';

export default function ConnectedConcepts({graph,focus,language='sinhala',openConnection}){
  const id=useId();
  const groups=useMemo(()=>connectedConceptGroups(graph,focus),[graph,focus]);
  const lang=language==='en'?'en':language==='pali'||language==='pi'?'pi-Sinh':'si';
  if(!focus)return null;
  return <section className="connected-concepts" aria-labelledby={id}>
    <h3 id={id}>{t(language,'connectedConcepts')}</h3>
    {!groups.length?<p className="subtle">{t(language,'noConnectedConcepts')}</p>:<>
      <p className="subtle">{t(language,'connectedDirection')}</p>
      {groups.map(group=><div className="connected-group" key={group.id}>
        <h4>
          {!group.outgoing&&<span aria-hidden="true">←</span>}{' '}
          <span>{relationLabel(group.relation,language)}</span>{' '}
          {group.outgoing&&<span aria-hidden="true">→</span>}
          <span className="sr-only"> — {t(language,group.outgoing?'connectionOutgoing':'connectionIncoming')}</span>
        </h4>
        <ul className="connected-chips">{group.items.map(item=><li key={item.node.id}>
          <button className="connected-item" type="button" onClick={()=>openConnection(item.node.id,item.receipts[0])}>
            <strong lang={lang}>{label(item.node,language)}</strong>
            <small><bdi>{item.receipts[0].sutta_ref}</bdi></small>
          </button>
          {item.receipts.length>1&&<details className="connected-more">
            <summary>{t(language,'connectedMore',{count:item.receipts.length-1})}</summary>
            <ul>{item.receipts.slice(1).map(edge=><li key={edge.sutta_ref}><button className="connected-ref" type="button"
              onClick={()=>openConnection(item.node.id,edge)}><bdi>{edge.sutta_ref}</bdi></button></li>)}</ul>
          </details>}
        </li>)}</ul>
      </div>)}
    </>}
  </section>;
}
