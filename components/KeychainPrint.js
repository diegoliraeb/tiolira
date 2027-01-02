'use client';
import {useEffect,useState} from 'react';
import {KEYCHAIN_CONSENT_VERSION} from '../lib/download-consent.mjs';
import {keychains,TRIAL_SAINT,keychainLayout,keychainView,normalizeName,MAX_NAME_LENGTH} from '../lib/keychain-layout.mjs';
import SaintPicker,{LockIcon} from './SaintPicker';
import styles from './Keychains.module.css';

const copy={
 pt:['Escolha o santinho','Nome na base','Baixar chaveiro 3MF','Gerando 3MF…','Digite um nome.','Abrevie o nome para que as letras fiquem legíveis.','Use letras latinas, números e pontuação simples.','Abra o projeto no Bambu Studio, confira as cores do AMS e fatie. A argola metálica é colocada após a impressão.','Alisamento superior','Aguarde um minuto e tente novamente.','Não foi possível gerar o arquivo. Confira seu acesso e tente novamente.'],
 en:['Choose a saint','Name on the base','Download 3MF keychain','Generating 3MF…','Enter a name.','Shorten the name to keep the letters legible.','Use Latin letters, numbers and simple punctuation.','Open the project in Bambu Studio, check AMS colors and slice. Metal ring not included.','Top surface ironing','Wait a minute and try again.','Could not generate the file. Check your access and try again.'],
 es:['Elige el santo','Nombre en la base','Descargar llavero 3MF','Generando 3MF…','Escribe un nombre.','Acorta el nombre para que sea legible.','Usa letras latinas, números y puntuación sencilla.','Abre el proyecto en Bambu Studio, revisa los colores del AMS y lamina. Aro metálico no incluido.','Alisado superior','Espera un minuto e inténtalo de nuevo.','No se pudo generar el archivo. Revisa tu acceso e inténtalo de nuevo.'],
 fr:['Choisissez un saint','Prénom sur le socle','Télécharger le porte-clés 3MF','Génération du 3MF…','Entrez un prénom.','Raccourcissez le prénom pour garder les lettres lisibles.','Utilisez des lettres latines, des chiffres et une ponctuation simple.','Ouvrez le projet dans Bambu Studio, vérifiez les couleurs de l’AMS et découpez. Anneau métallique non inclus.','Lissage supérieur','Attendez une minute puis réessayez.','Échec de la génération. Vérifiez votre accès puis réessayez.']
};
const agree={
 pt:'Li e concordo com os termos de uso do arquivo 3MF.',
 en:'I have read and agree to the terms of use for the 3MF file.',
 es:'He leído y acepto las condiciones de uso del archivo 3MF.',
 fr:'J’ai lu et j’accepte les conditions d’utilisation du fichier 3MF.'
};
const options={
 pt:['Sem nome','Cada arquivo 3MF é de uso pessoal e pode ser rastreado até a sua conta. O modelo é protegido por direitos autorais. É proibido compartilhar, vender ou disponibilizar o arquivo a terceiros. O descumprimento pode resultar em medidas judiciais.'],
 en:['No name','Each 3MF file is for your personal use and can be traced back to your account. The design is protected by copyright. You may not share, sell or make the file available to anyone else. Violations may result in legal action.'],
 es:['Sin nombre','Cada archivo 3MF es de uso personal y puede rastrearse hasta tu cuenta. El modelo está protegido por derechos de autor. Está prohibido compartir, vender o poner el archivo a disposición de terceros. El incumplimiento puede dar lugar a acciones judiciales.'],
 fr:['Sans prénom','Chaque fichier 3MF est réservé à votre usage personnel et peut être relié à votre compte grâce à son code de traçabilité. Le modèle est protégé par le droit d’auteur. Il est interdit de partager, de vendre ou de mettre le fichier à la disposition de tiers. Toute infraction peut entraîner des poursuites judiciaires.']
};
const formats={
 pt:['Formato do chaveiro','Com nome','Sem base','Só o santinho com contorno fino e argola, sem a plaquinha.','A plaquinha fica lisa, sem letras.'],
 en:['Keychain style','With name','No base','Just the saint with a thin outline and a loop, without the nameplate.','The nameplate stays blank.'],
 es:['Formato del llavero','Con nombre','Sin base','Solo el santo con un borde fino y una anilla, sin la placa.','La placa queda lisa, sin letras.'],
 fr:['Format du porte-clés','Avec prénom','Sans socle','La figurine seule avec un contour fin et un anneau, sans plaque.','La plaque reste vierge.']
};
const lengthHints={
 pt:'Até 10 caracteres, contando espaços.',
 en:'Up to 10 characters, including spaces.',
 es:'Hasta 10 caracteres, incluidos los espacios.',
 fr:'10 caractères maximum, espaces compris.'
};
const imageUrl=render=>'data:image/webp;base64,'+render;

const trialCopy={
 pt:['Download bloqueado','Grátis','Liberar módulo','Você pode personalizar este modelo. Para baixar o 3MF, libere o módulo completo.'],
 en:['Download locked','Free','Unlock module','Personalize this model for free. Unlock the full module to download its 3MF.'],
 es:['Descarga bloqueada','Gratis','Desbloquear módulo','Personaliza este modelo gratis. Desbloquea el módulo completo para descargar el 3MF.'],
 fr:['Téléchargement verrouillé','Gratuit','Débloquer le module','Personnalisez ce modèle gratuitement. Débloquez le module complet pour télécharger le 3MF.']
};
export default function KeychainPrint({lang,labels,messages,name,setName,trial,annual,showOffer}){
 const [lockedText,freeText,unlock,lockedHint]=trialCopy[lang]||trialCopy.pt;
 const [choose,label,download,wait,empty,long,glyph,help,finish,limit,error]=copy[lang]||copy.pt;
 const [format,setFormat]=useState('named');
 const outline=format==='outline',blank=format!=='named';
 const [formatLabel,withName,withoutBase,outlineHint,blankHint]=formats[lang]||formats.pt;
 const [accepted,setAccepted]=useState(false);
 const [withoutName,traceNotice]=options[lang]||options.pt;
 const [index,select]=useState(()=>trial?keychains.findIndex(m=>m.id===TRIAL_SAINT):0);
 const [previews,setPreviews]=useState({});
 const kind=outline?'outline':'plate';
 const data=previews[kind];
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 useEffect(()=>{
  if(data!==undefined)return;
  const controller=new AbortController();
  const store=value=>{if(!controller.signal.aborted)setPreviews(prev=>({...prev,[kind]:value}));};
  fetch('/api/club/chaveiros/moldes'+(outline?'?formato=contorno':''),{cache:'no-store',signal:controller.signal})
   .then(response=>{if(!response.ok)throw Error();return response.json();})
   .then(value=>{
    if(!value.renders||outline&&!value.dimensions||!outline&&!value.glyphs)throw Error();
    store(value);
   })
   .catch(()=>store(false));
  return ()=>controller.abort();
 },[data,kind,outline]);
 const formatPicker=<fieldset className={styles.formats} disabled={busy}>
  <legend>{formatLabel}</legend>
  <div>{[['named',withName],['blank',withoutName],['outline',withoutBase]].map(([id,text])=>
   <label key={id}><input type="radio" name="keychain-format" value={id} checked={format===id}
    onChange={()=>{setFormat(id);setAccepted(false);setNotice('')}}/>{text}</label>
  )}</div>
 </fieldset>;
 if(!data)return <div className={styles.controls}>{formatPicker}
  {data===false?<p role="alert">{messages.error} <button type="button" className="text-link"
   onClick={()=>{setPreviews(prev=>({...prev,[kind]:undefined}))}}>{messages.retry}</button></p>:
   <p role="status">{messages.loading}</p>}
 </div>;
 const {glyphs,renders}=data;
 const model=keychains[index];
 const shape=outline?data.dimensions[model.id]:model;
 const locked=trial&&model.id!==TRIAL_SAINT;
 const [left,top,width,height]=keychainView(shape);
 const layout=blank?{}:keychainLayout(model,name,glyphs);
 const hint=(lengthHints[lang]||lengthHints.pt).replace('10',String(MAX_NAME_LENGTH));
 const count=normalizeName(name).length;
 async function save(event){
  event.preventDefault();
  if(locked||busy||layout.error||!accepted)return;
  setBusy(true);setNotice('');
  try{
   const res=await fetch('/api/club/chaveiros/3mf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    saint:model.id,blank:format==='blank',outline,name:blank?undefined:name,accepted,version:KEYCHAIN_CONSENT_VERSION,lang
   })});
   if(res.status===429){setNotice(limit);return;}
   if(!res.ok||!res.headers.get('content-type')?.includes('model/3mf'))throw Error();
   const link=document.createElement('a');
   link.download=res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1]||model.id+'.3mf';
   link.href=URL.createObjectURL(await res.blob());
   document.body.append(link);link.click();link.remove();
   setAccepted(false);
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }catch{setNotice(error);}
  finally{setBusy(false);}
 }
 return <div className={styles.print}>
  <form onSubmit={save} className={styles.controls}>
   <label htmlFor="saint">{choose}</label>
   <SaintPicker trial={trial} lockedText={lockedText} freeText={freeText} labels={labels} messages={messages} index={index} disabled={busy} renders={renders}
    onSelect={i=>{select(i);setAccepted(false);setNotice('')}}/>
   {formatPicker}
   {blank?<small className={styles.formatHint}>{outline?outlineHint:blankHint}</small>:<>
   <label htmlFor="saint-name">{label}</label>
   <input id="saint-name" disabled={busy} autoComplete="off" maxLength={80} aria-describedby="print-length" value={name} aria-invalid={!!layout.error}
    onChange={e=>{setName(e.target.value);setAccepted(false);setNotice('')}}/>
   <small id="print-length" className={styles.counter} aria-live="polite">
    <span>{hint}</span><b>{count}/{MAX_NAME_LENGTH}</b>
   </small>
   </>}
   {(layout.error||notice)&&<p role="alert">{{empty,long,glyph,limit:long}[layout.error]||notice}</p>}
   <div className={styles.spec}>
    <div className={styles.colors}>AMS {model.colors.map(color=><span key={color} style={{backgroundColor:color}} title={color}/>)}</div>
    <small>Bambu Lab A1 · Ø 0,4 mm · PLA<br/>PEI · 0,20 mm · {finish}</small>
   </div>
   {locked?<div className={styles.unlock} aria-live="polite">
    <button type="button" className={styles.primary} aria-haspopup="dialog" onClick={showOffer}>
     <LockIcon/> {unlock} · {annual}
    </button>
    <small>{lockedHint}</small>
   </div>:<>
    <div className={styles.terms}>
     <small id="keychain-terms">{traceNotice}</small>
     <label>
      <input type="checkbox" required autoComplete="off" aria-describedby="keychain-terms"
       checked={accepted} disabled={busy} onChange={e=>setAccepted(e.target.checked)}/>
      {agree[lang]||agree.pt}
     </label>
    </div>
    <button type="submit" disabled={busy||!!layout.error||!accepted} className={styles.primary}>{busy?wait:download}</button>
    <small>{help}</small>
   </>}
  </form>
  <div className={styles.render}>
   <svg viewBox={[left,top,width,height].join(' ')} role="img" aria-label={(labels[model.id]||model.label)+' · '+(outline?withoutBase:blank?withoutName:name)}>
    <image x={left} y={top} width={width} height={height} preserveAspectRatio="none" href={imageUrl(renders[model.id])}/>
    <g transform="scale(1 -1)" fill={model.colors[model.ink]}>
     {layout.letters?.map(({ch,x,y},i)=><path key={i} d={glyphs[ch].d} fillRule="nonzero" transform={`translate(${x} ${y}) scale(${layout.size})`}/>)}
    </g>
   </svg>
   <strong>{labels[model.id]||model.label}</strong>
   <small>{shape.width.toFixed(1)} × {shape.height.toFixed(1)} × {shape.thickness??4.2} mm</small>
  </div>
 </div>;
}
