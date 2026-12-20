import React, {useId,useRef,useState} from 'react';
import {t} from './i18n.mjs';

const endpoint='https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp';
const commands=[
 {id:'codex',name:'Codex CLI',value:'codex mcp add tipitaka-public --url '+endpoint},
 {id:'claude',name:'Claude Code',value:'claude mcp add --transport http --scope user tipitaka-public '+endpoint},
];
export default function McpDialog({language='sinhala'}={}){
 const tx=(key,vars)=>t(language,key,vars);
 const dialog=useRef(null),launch=useRef(null),code=useRef({});
 const titleId=useId(),helpId=useId();
 const [feedback,announce]=useState(null);
 function open(){announce(null);dialog.current?.showModal();}
 function closed(){announce(null);launch.current?.focus();}
 async function copy(item){
  try{
   await navigator.clipboard.writeText(item.value);
   announce({id:item.id,success:true});
  }catch{
   const el=code.current[item.id],sel=window.getSelection();
   if(el&&sel){const range=document.createRange();range.selectNodeContents(el);sel.removeAllRanges();sel.addRange(range);}
   announce({id:item.id,success:false});
  }
 }
 return <>
  <button type="button" ref={launch} className="mcp-launch" onClick={open} aria-label={tx('mcpTitle')} title={tx('mcpTitle')}><span className="mcp-label-wide">{tx('mcpLaunch')}</span><span className="mcp-label-compact" aria-hidden="true">MCP</span></button>
  <dialog className="mcp-dialog" ref={dialog} aria-labelledby={titleId} aria-describedby={helpId} onClose={closed}>
   <div className="mcp-dialog-inner">
    <div className="mcp-heading"><div><div className="eyebrow">{tx('mcpKicker')}</div><h2 id={titleId}>{tx('mcpTitle')}</h2></div>
     <form method="dialog"><button type="submit" autoFocus aria-label={tx('mcpClose')}>{tx('close')}</button></form>
    </div>
    <p id={helpId}>{tx('mcpHelp')}</p><p>{tx('mcpPublicNote')}</p>
    {commands.map(item=><section key={item.id} className="mcp-command" aria-label={item.name}>
     <div><h3>{item.name}</h3><button type="button" onClick={()=>copy(item)} aria-label={tx('mcpCopyClient',{client:item.name})}>{feedback?.id===item.id&&feedback.success?tx('copied'):tx('mcpCopy')}</button></div>
     <pre><code ref={el=>{code.current[item.id]=el;}}>{item.value}</code></pre>
    </section>)}
    <p className="mcp-status" role="status" aria-live="polite">{feedback&&(feedback.success?tx('mcpCopied',{client:commands.find(x=>x.id===feedback.id)?.name}):tx('mcpCopyFailed'))}</p>
   </div>
  </dialog>
 </>;
}
