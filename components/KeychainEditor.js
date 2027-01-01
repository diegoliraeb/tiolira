'use client';
import {useEffect,useRef,useState} from 'react';
import KeychainPrint from './KeychainPrint';
import styles from './Keychains.module.css';

const copy={
 pt:['Nossa Senhora Aparecida','Sagrado Coração de Jesus','São Francisco de Assis','Use o mesmo nome nos três','Sem nome','Baixar os três em PNG','Limpar','Baixar PNG','Prévia dos chaveiros personalizados','Quatro cores por personagem. A paleta muda entre os modelos.','A prévia não carregou. Confira sua sessão e tente novamente.','Tentar novamente','Mockup ilustrativo em PNG','Carregando prévia…'],
 en:['Our Lady of Aparecida','Sacred Heart of Jesus','Saint Francis of Assisi','Use the same name on all three','No name','Download all three as PNG','Clear','Download PNG','Personalized keychains preview','Four colors per character. Each model has its own palette.','Preview unavailable. Check your session and try again.','Try again','Illustrative PNG mockup','Loading preview…'],
 es:['Nuestra Señora Aparecida','Sagrado Corazón de Jesús','San Francisco de Asís','Usar el mismo nombre en los tres','Sin nombre','Descargar los tres en PNG','Borrar','Descargar PNG','Vista previa de los llaveros','Cuatro colores por personaje. La paleta cambia según el modelo.','No se pudo cargar la imagen. Verifica tu sesión.','Reintentar','Maqueta ilustrativa en PNG','Cargando vista previa…'],
 fr:['Notre-Dame d’Aparecida','Sacré-Cœur de Jésus','Saint François d’Assise','Utiliser le même prénom pour les trois','Sans prénom','Télécharger les trois en PNG','Effacer','Télécharger le PNG','Aperçu des porte-clés personnalisés','Quatre couleurs par personnage. Chaque modèle a sa propre palette.','Aperçu indisponible. Vérifiez votre session.','Réessayer','Maquette illustrative en PNG','Chargement de l’aperçu…']
};
// Coordinates are in pixels on the private 1536 × 1024 master.
const models=[
 {id:'aparecida',x:313,width:348,colors:['#142454','#ffd124','#ae5c2a','#ffeac7'],ink:1,edge:'#a06504'},
 {id:'jesus',x:757,width:322,colors:['#4c291d','#ffba83','#d41020','#fff0d5'],ink:3,edge:'#b38859'},
 {id:'francisco',x:1214,width:322,colors:['#382019','#8c4021','#e79b53','#ffe6b4'],ink:3,edge:'#a67b4b'}
];

function drawName(ctx,model,value) {
 const word=value.normalize().trim();
 if(!word)return;
 const {x,width,colors,ink,edge}=model;
 ctx.save();
 ctx.textAlign='center';
 ctx.letterSpacing='2px';
 const type=size=>{ctx.font='600 '+size+'px "Arial Rounded MT Bold","Avenir Next",Arial,sans-serif';};
 type(71);
 const size=Math.min(71,71*(width-4)/ctx.measureText(word).width);
 type(size);
 const metrics=ctx.measureText(word);
 const y=938+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
 ctx.lineWidth=size*.018;
 ctx.lineJoin='round';
 ctx.fillStyle=ctx.strokeStyle=edge;
 ctx.shadowColor='#000b';ctx.shadowBlur=7;ctx.shadowOffsetY=4;
 ctx.fillText(word,x,y+4,width);
 ctx.shadowColor='transparent';
 for(let depth=4;depth>0;depth--)ctx.fillText(word,x,y+depth,width);
 ctx.fillStyle=ctx.strokeStyle=colors[ink];
 ctx.strokeText(word,x,y,width);ctx.fillText(word,x,y,width);
 ctx.restore();
}

function saveImage(source,model){
 let canvas=source;
 if(model){
  canvas=document.createElement('canvas');
  canvas.width=444;canvas.height=source.height;
  canvas.getContext('2d').drawImage(source,model.x-222,0,444,source.height,0,0,444,source.height);
 }
 const link=document.createElement('a');
 link.download='Click-Sanctis-'+(model?.id||'chaveiros')+'.png';
 link.href=canvas.toDataURL('image/png');
 link.click();
}

export default function KeychainEditor({lang,title,beta}){
 const strings=copy[lang]||copy.pt;
 const [,,,sync,blank,save,clear,download,alt,palette,error,retry,hint,loading]=strings;
 const [names,setNames]=useState(()=>models.map(()=>'Tio Lira'));
 const [linked,setLinked]=useState(true);
 const [image,setImage]=useState(null);
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const canvas=useRef(null);
 const [opened,setOpened]=useState(false);
 const changeName=(i,value)=>setNames(names.map((name,index)=>linked||index===i?value:name));
 useEffect(()=>{
  if(!opened)return;
  const source=new Image();
  source.onload=()=>setImage(source);
  source.onerror=()=>setFailed(true);
  source.src='/api/club/chaveiros/previa';
  return ()=>{source.onload=null;source.onerror=null;};
 },[attempt,opened]);
 useEffect(()=>{
  if(!image)return;
  const ctx=canvas.current.getContext('2d');
  ctx.drawImage(image,0,0,1536,1024);
  models.forEach((model,i)=>drawName(ctx,model,names[i]));
 },[image,names]);
 return <section className={'club-library '+styles.editor}>
  <header className="partner-panel-heading"><p className="eyebrow">CLICK SANCTIS · {beta}</p><h2>{title}</h2><p>{palette}</p></header>
  <KeychainPrint lang={lang} strings={strings} names={names} changeName={changeName}/>
  <details className={styles.mockup} onToggle={e=>{if(e.currentTarget.open)setOpened(true)}}>
  <summary>{hint}</summary>
  {failed?<p role="alert">{error} <button className="text-link" type="button" onClick={()=>{setFailed(false);setAttempt(a=>a+1)}}>{retry}</button></p>:
  <div className={styles.layout}>
   <div className={styles.preview}>
    {!image&&<p role="status">{loading}</p>}
    <canvas ref={canvas} className={styles.sheet} width="1536" height="1024" aria-label={alt} role="img" hidden={!image}/>
   </div>
   <div className={styles.controls}>
    <label className={styles.sync}><input type="checkbox" checked={linked} onChange={e=>{
     setLinked(e.target.checked);if(e.target.checked)setNames(models.map(()=>names[0]));
    }}/>{sync}</label>
    {models.map((model,i)=><div key={model.id} className={styles.field}>
     <label htmlFor={'k-'+model.id}>{strings[i]}</label>
     <div className={styles.row}>
      <input type="text" id={'k-'+model.id} autoComplete="off" placeholder={blank} maxLength={28} value={names[i]}
       onChange={e=>changeName(i,e.target.value)}/>
      <button type="button" disabled={!image} onClick={()=>saveImage(canvas.current,model)} aria-label={download+' · '+strings[i]} title={download}>↓ PNG</button>
     </div>
     <div className={styles.colors}>{model.colors.map(color=><span key={color} style={{backgroundColor:color}} title={color}/>)}</div>
    </div>)}
    <div className={styles.actions}>
     <button type="button" className={styles.primary} disabled={!image} onClick={()=>saveImage(canvas.current)}>{save}</button>
     <button type="button" onClick={()=>setNames(models.map(()=>''))}>{clear}</button>
    </div>

   </div>
  </div>}
  </details>
 </section>;
}
