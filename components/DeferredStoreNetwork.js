'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';

const StoreNetwork=dynamic(()=>import('./StoreNetwork'),{ssr:false});

export default function DeferredStoreNetwork({lang}){
 const anchor=useRef(null),[ready,setReady]=useState(false),[catalog,setCatalog]=useState(null),[error,setError]=useState(false);
 useEffect(()=>{
  const node=anchor.current;
  if(!node)return;
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setReady(true);observer.disconnect();}},{rootMargin:'600px'});
  observer.observe(node);
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!ready)return;
  const controller=new AbortController();
  fetch('/api/public-directory',{signal:controller.signal}).then(response=>{if(!response.ok)throw Error('directory');return response.json()}).then(setCatalog).catch(()=>{if(!controller.signal.aborted)setError(true)});
  return()=>controller.abort();
 },[ready]);
 return <div ref={anchor} id="lojas">{catalog?<StoreNetwork lang={lang} catalog={catalog}/>:<div className="wrap section" role="status">{error?<button className="button outline" onClick={()=>{setError(false);setReady(false);requestAnimationFrame(()=>setReady(true))}}>Carregar rede de parceiros novamente</button>:ready?'Carregando a rede de parceiros…':null}</div>}</div>;
}
