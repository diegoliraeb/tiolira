'use client';
import {useEffect,useRef,useState} from 'react';
import {keychains,TRIAL_SAINT} from '../lib/keychain-layout.mjs';
import styles from './Keychains.module.css';

function searchable(text){
 return text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
}

export function LockIcon(){
 return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
  <rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>
 </svg>;
}

export default function SaintPicker({labels,messages,index,onSelect,disabled,renders,trial,lockedText,freeText}){
 const [query,setQuery]=useState(null);
 const [cursor,setCursor]=useState(0);

 const list=useRef(null);
 const open=query!==null;
 const terms=searchable(query||'').split(/\s+/);
 const options=keychains.map(({id,label},i)=>({id,i,text:labels[id]||label,label,locked:trial&&id!==TRIAL_SAINT}))
  .filter(({text,label})=>terms.every(term=>searchable(text+' '+label).includes(term)));
 const active=options[cursor];
 useEffect(()=>{
  if(open&&active)list.current?.children[cursor]?.scrollIntoView({block:'nearest'});
 },[open,cursor,active?.id]);
 function show(){if(!open){setQuery('');setCursor(index);}}
 function select(option){
  if(option)onSelect(option.i);
  setQuery(null);
 }
 function keyDown(event){
  if(event.nativeEvent.isComposing)return;
  if(event.key==='Escape'&&open){event.preventDefault();setQuery(null);}
  if(event.key==='Enter'&&open){event.preventDefault();if(active)select(active);}
  if(event.key==='ArrowUp'||event.key==='ArrowDown'){
   event.preventDefault();
   if(!open){show();return;}
   if(options.length)setCursor((cursor+(event.key==='ArrowDown'?1:-1)+options.length)%options.length);
  }
 }
 const model=keychains[index];
 return <div className={styles.picker}>
  <input id="saint" type="text" role="combobox" aria-autocomplete="list" aria-expanded={open}
   aria-controls={open?'saint-options':undefined} aria-activedescendant={open&&active?'saint-'+active.id:undefined}
   autoComplete="off" spellCheck={false} disabled={disabled} placeholder={messages.placeholder}
   value={query??labels[model.id]??model.label} onFocus={show} onClick={show}
   onChange={e=>{setQuery(open?e.target.value:(e.nativeEvent.data??e.target.value));setCursor(0)}} onKeyDown={keyDown} onBlur={()=>setQuery(null)}/>
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
   <circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>
  </svg>
  {open&&<div className={styles.results}>
   <ul id="saint-options" role="listbox" ref={list} aria-label={messages.placeholder}>
    {options.map((option,i)=><li key={option.id} id={'saint-'+option.id} role="option" aria-selected={index===option.i}
     aria-label={trial?option.text+' · '+(option.locked?lockedText:freeText):option.text}
     data-active={i===cursor} onMouseDown={e=>e.preventDefault()} onClick={()=>select(option)}>
     <img src={'data:image/webp;base64,'+renders[option.id]} alt="" width="24" height="44"/>
     {option.text}
     {trial?<span className={option.locked?styles.lock:styles.free} aria-hidden="true">
      {option.locked?<LockIcon/>:freeText}
     </span>:index===option.i&&<span aria-hidden="true">✓</span>}
    </li>)}
   </ul>
   {!options.length&&<p role="status">{messages.empty}</p>}
  </div>}
 </div>;
}
