'use client';
import {useEffect, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import styles from './Keychains.module.css';

const Editor = dynamic(() => import('./KeychainEditor'));
const copy = {
 pt:['Gerador de chaveiros','Personalize seu santinho com o nome que quiser e imprima seu chaveiro.','Abrir gerador','Em breve','Teste privado','Verificando acesso…','Não foi possível verificar o acesso.','Tentar novamente'],
 en:['Keychains','Choose your saint, add a name and print your keychain.','Open editor','Coming soon','Private test','Checking access…','Could not check access.','Try again'],
 es:['Llaveros','Personaliza tu santo con el nombre que quieras e imprime tu llavero.','Abrir editor','Próximamente','Prueba privada','Verificando acceso…','No se pudo verificar el acceso.','Volver a intentar'],
 fr:['Porte-clés','Choisissez votre saint, ajoutez le prénom de votre choix et imprimez votre porte-clés.','Ouvrir l’éditeur','Bientôt disponible','Test privé','Vérification de l’accès…','Impossible de vérifier l’accès.','Réessayer']
};

export default function KeychainPilot({lang,aiCopy,open,onBack,children}) {
 const [title,description,action,soon,beta,loading,error,retry]=copy[lang]||copy.pt;
 const [access,setAccess]=useState(null);
 const [state,setState]=useState('checking');
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/club/chaveiros',{cache:'no-store',signal:controller.signal})
   .then(async response=>{
    if(!response.ok) throw Error();
    const data=await response.json();
    if(!controller.signal.aborted){setAccess(data);setState(data.enabled===true?'allowed':'locked');}
   }).catch(()=>{if(!controller.signal.aborted)setState('failed');});
  return ()=>controller.abort();
 },[attempt]);
 const allowed=state==='allowed'&&access?.enabled===true;
 const badge=access?.pilot?beta:access?.full?({pt:'Módulo ativo',en:'Active',fr:'Actif',es:'Activo'})[lang]:({pt:'Teste grátis',en:'Free trial',fr:'Essai gratuit',es:'Prueba gratis'})[lang];
 const back=useRef(null);
 useEffect(()=>{
  if(open && allowed)back.current?.scrollIntoView({block:'start'});
 },[open,allowed]);
 if(open && allowed) return <>
  <button type="button" ref={back} className={"text-link plaquinha-back "+styles.back} onClick={onBack}>← {aiCopy.title}</button>
  <Editor lang={lang} title={title} beta={badge} access={access} onChange={setAccess}/>
 </>;
 if(open && state==='checking') return <p role="status">{loading}</p>;
 return <section className="club-library">
  <header className="partner-panel-heading"><p className="eyebrow">CLICK SANCTIS</p><h2>{aiCopy.title}</h2><p>{aiCopy.intro}</p></header>
  {children}
  <button type="button" className={'partner-ai-card '+styles.card} disabled={!allowed}
   onClick={()=>{window.location.hash='chaveiros';}}>
   <span className={styles.art} aria-hidden="true">
    <img src="/assets/click-sanctis-chaveiros.webp" alt="" width="900" height="600"/>
   </span>
   <span className="partner-ai-card-copy"><small>CLICK SANCTIS · {allowed?badge:state==='checking'?loading:state==='failed'?error:soon}</small>
    <strong>{title}</strong><span>{description}</span>{allowed&&<b>{action} →</b>}
   </span>
  </button>
  {state==='failed'&&<button type="button" className="text-link" onClick={()=>{setState('checking');setAttempt(a=>a+1)}}>{retry}</button>}
 </section>;
}
