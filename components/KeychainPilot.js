'use client';
import {useEffect, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import styles from './Keychains.module.css';

const Editor = dynamic(() => import('./KeychainEditor'));
const copy = {
 pt:['Chaveiros','Personalize a base dos três personagens com nomes e baixe a prévia em PNG.','Abrir personalizador','Em breve','Teste privado','Verificando acesso…','Não foi possível verificar o acesso.','Tentar novamente'],
 en:['Keychains','Personalize the three characters with names and download a PNG preview.','Open editor','Coming soon','Private test','Checking access…','Could not check access.','Try again'],
 es:['Llaveros','Personaliza la base de las tres figuras con nombres y descarga la vista previa en PNG.','Abrir editor','Próximamente','Prueba privada','Verificando acceso…','No se pudo verificar el acceso.','Volver a intentar'],
 fr:['Porte-clés','Personnalisez les trois personnages avec des prénoms et téléchargez l’aperçu PNG.','Ouvrir l’éditeur','Bientôt disponible','Test privé','Vérification de l’accès…','Impossible de vérifier l’accès.','Réessayer']
};

export default function KeychainPilot({lang,aiCopy,open,onBack,children}) {
 const [title,description,action,soon,beta,loading,error,retry]=copy[lang]||copy.pt;
 const [state,setState]=useState('checking');
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/club/chaveiros',{cache:'no-store',signal:controller.signal})
   .then(async response=>{
    if(!response.ok) throw Error();
    const data=await response.json();
    if(!controller.signal.aborted) setState(data.enabled===true?'allowed':'locked');
   }).catch(()=>{if(!controller.signal.aborted)setState('failed');});
  return ()=>controller.abort();
 },[attempt]);
 const allowed=state==='allowed';
 const back=useRef(null);
 useEffect(()=>{
  if(open && allowed)back.current?.scrollIntoView({block:'start'});
 },[open,allowed]);
 if(open && allowed) return <>
  <button type="button" ref={back} className={"text-link plaquinha-back "+styles.back} onClick={onBack}>← {aiCopy.title}</button>
  <Editor lang={lang} title={title} beta={beta}/>
 </>;
 if(open && state==='checking') return <p role="status">{loading}</p>;
 return <section className="club-library">
  <header className="partner-panel-heading"><p className="eyebrow">CLICK SANCTIS</p><h2>{aiCopy.title}</h2><p>{aiCopy.intro}</p></header>
  {children}
  <button type="button" className={'partner-ai-card '+styles.card} disabled={!allowed}
   onClick={()=>{window.location.hash='chaveiros';}}>
   <span className={styles.art} aria-hidden="true">
    <svg viewBox="0 0 180 120" width="165" height="110" fill="none">
     <circle cx="90" cy="24" r="20" stroke="#bc8e3f" strokeWidth="5"/>
     <rect x="78" y="34" width="24" height="34" rx="12" fill="#173451"/>
     <rect x="15" y="53" width="150" height="57" rx="13" fill="#0d2439"/>
     <rect x="15" y="48" width="150" height="57" rx="13" fill="#193c58"/>
     <path d="M90 31v19" stroke="#e3b866" strokeWidth="6" strokeLinecap="round"/>
     <text x="90" y="85" textAnchor="middle" fontFamily="Georgia,serif" fontSize="25" fill="#ffe2a2">Tio Lira</text>
    </svg>
   </span>
   <span className="partner-ai-card-copy"><small>CLICK SANCTIS · {allowed?beta:state==='checking'?loading:state==='failed'?error:soon}</small>
    <strong>{title}</strong><span>{description}</span>{allowed&&<b>{action} →</b>}
   </span>
  </button>
  {state==='failed'&&<button type="button" className="text-link" onClick={()=>{setState('checking');setAttempt(a=>a+1)}}>{retry}</button>}
 </section>;
}
