import React, {useId,useRef,useState} from 'react';

const endpoint='https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp';
const commands=[
 {id:'codex',name:'Codex CLI',value:'codex mcp add tipitaka-public --url '+endpoint},
 {id:'claude',name:'Claude Code',value:'claude mcp add --transport http --scope user tipitaka-public '+endpoint},
];
export default function McpDialog(){
 const dialog=useRef(null),launch=useRef(null),code=useRef({});
 const titleId=useId(),helpId=useId();
 const [feedback,announce]=useState(null);
 function open(){announce(null);dialog.current?.showModal();}
 function closed(){announce(null);launch.current?.focus();}
 async function copy(item){
  try{
   await navigator.clipboard.writeText(item.value);
   announce({id:item.id,text:item.name+' command copied.'});
  }catch{
   const el=code.current[item.id],sel=window.getSelection();
   if(el&&sel){const range=document.createRange();range.selectNodeContents(el);sel.removeAllRanges();sel.addRange(range);}
   announce({id:item.id,text:'Clipboard unavailable here. Select and copy the command manually.'});
  }
 }
 return <>
  <button type="button" ref={launch} className="mcp-launch" onClick={open}>Connect Your AI (MCP)</button>
  <dialog className="mcp-dialog" ref={dialog} aria-labelledby={titleId} aria-describedby={helpId} onClose={closed}>
   <div className="mcp-dialog-inner">
    <div className="mcp-heading"><div><div className="eyebrow">TIPIṬAKA COSMOS · READ-ONLY ACCESS</div><h2 id={titleId}>Connect Your AI (MCP)</h2></div>
     <form method="dialog"><button type="submit" autoFocus aria-label="Close MCP connection dialog">Close</button></form>
    </div>
    <p id={helpId}>Copy the command for your client and run it in your terminal. It adds the public Tipiṭaka Cosmos MCP server to your AI client.</p>
    {commands.map(item=><section key={item.id} className="mcp-command" aria-label={item.name}>
     <div><h3>{item.name}</h3><button type="button" onClick={()=>copy(item)} aria-label={'Copy '+item.name+' command'}>{feedback?.id===item.id&&feedback.text.endsWith('copied.')?'Copied':'Copy command'}</button></div>
     <pre><code ref={el=>{code.current[item.id]=el;}}>{item.value}</code></pre>
    </section>)}
    <p className="mcp-status" role="status" aria-live="polite">{feedback?.text??''}</p>
   </div>
  </dialog>
 </>;
}
