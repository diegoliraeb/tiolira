'use client';
import {useState} from 'react';
import KeychainPrint from './KeychainPrint';
import styles from './Keychains.module.css';

const copy={
 pt:['Nossa Senhora Aparecida','Sagrado Coração de Jesus','São Francisco de Assis','Quatro cores por personagem. A paleta muda entre os modelos.','A prévia não carregou. Confira sua sessão e tente novamente.','Tentar novamente','Carregando prévia…','Digite o nome do santinho','Nenhum santinho encontrado.'],
 en:['Our Lady of Aparecida','Sacred Heart of Jesus','Saint Francis of Assisi','Four colors per character. Each model has its own palette.','Preview unavailable. Check your session and try again.','Try again','Loading preview…','Type a saint’s name','No saints found.'],
 es:['Nuestra Señora Aparecida','Sagrado Corazón de Jesús','San Francisco de Asís','Cuatro colores por personaje. La paleta cambia según el modelo.','No se pudo cargar la imagen. Verifica tu sesión.','Reintentar','Cargando vista previa…','Escribe el nombre del santo','No se encontraron santos.'],
 fr:['Notre-Dame d’Aparecida','Sacré-Cœur de Jésus','Saint François d’Assise','Quatre couleurs par personnage. Chaque modèle a sa propre palette.','Aperçu indisponible. Vérifiez votre session.','Réessayer','Chargement de l’aperçu…','Saisissez le nom du saint','Aucun saint trouvé.']
};

export default function KeychainEditor({lang,title,beta}){
 const [aparecida,jesus,francisco,palette,error,retry,loading,placeholder,empty]=copy[lang]||copy.pt;
 const [name,setName]=useState('Tio Lira');
 return <section className={'club-library '+styles.editor}>
  <header className="partner-panel-heading"><p className="eyebrow">CLICK SANCTIS · {beta}</p><h2>{title}</h2><p>{palette}</p></header>
  <KeychainPrint lang={lang} labels={{aparecida,jesus,francisco}} messages={{error,retry,loading,placeholder,empty}} name={name} setName={setName}/>
 </section>;
}
