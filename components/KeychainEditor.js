'use client';
import {useState} from 'react';
import {keychains} from '../lib/keychain-layout.mjs';
import {keychainLabels} from '../lib/keychain-labels.mjs';
import KeychainPass from './KeychainPass';
import KeychainPrint from './KeychainPrint';
import styles from './Keychains.module.css';

const copy={
 pt:['santinhos disponíveis. Cada modelo usa quatro cores.','A prévia não carregou. Confira sua sessão e tente novamente.','Tentar novamente','Carregando prévia…','Digite o nome do santinho','Nenhum santinho encontrado.'],
 en:['saints available. Each model uses four colors.','Preview unavailable. Check your session and try again.','Try again','Loading preview…','Type a saint’s name','No saints found.'],
 es:['santos disponibles. Cada modelo usa cuatro colores.','No se pudo cargar la imagen. Verifica tu sesión.','Reintentar','Cargando vista previa…','Escribe el nombre del santo','No se encontraron santos.'],
 fr:['saints disponibles. Chaque modèle utilise quatre couleurs.','Aperçu indisponible. Vérifiez votre session.','Réessayer','Chargement de l’aperçu…','Saisissez le nom du saint','Aucun saint trouvé.']
};

export default function KeychainEditor({lang,title,beta,access,onChange}){
 const [palette,error,retry,loading,placeholder,empty]=copy[lang]||copy.pt;
 const [demo,setDemo]=useState(false);
 const trial=demo||!access.full;
 const [name,setName]=useState('Tio Lira');
 return <section className={'club-library '+styles.editor}>
  <header className="partner-panel-heading"><p className="eyebrow">CLICK SANCTIS · {beta}</p><h2>{title}</h2>{!trial&&<p>{keychains.length} {palette}</p>}</header>
  {access.pilot&&<button type="button" className="text-link" aria-pressed={demo} onClick={()=>setDemo(!demo)}>
   {demo?'Voltar ao módulo completo':'Simular teste grátis de São Francisco'}
  </button>}
  {(trial||!access.pilot)&&<KeychainPass access={access} onChange={onChange} lang={lang}/>}
  <KeychainPrint key={trial?'trial':'full'} trial={trial} lang={lang} labels={keychainLabels(lang)} messages={{error,retry,loading,placeholder,empty}} name={name} setName={setName}/>
 </section>;
}
