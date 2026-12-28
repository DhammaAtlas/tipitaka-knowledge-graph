import React,{Suspense,lazy,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Discovery from './discovery.jsx';
import {entryView} from './discovery-model.mjs';
import {initialLanguage} from './locale-preference.mjs';
import {discoveryCopy} from './discovery-copy.mjs';
const Cosmos=lazy(()=>import('./main.jsx'));
const view=entryView(location,(()=>{try{return localStorage;}catch{return null;}})());
function Root(){
 useEffect(()=>{if(view==='cosmos')try{localStorage.setItem('tipitaka-discovery-seen','1');}catch{}},[]);
 return view==='cosmos'?<Suspense fallback={<p role="status">{discoveryCopy(initialLanguage(location.search),'loading')}</p>}><Cosmos/></Suspense>:<Discovery daily={view==='daily'}/>;
}
createRoot(document.getElementById('root')).render(<Root/>);
