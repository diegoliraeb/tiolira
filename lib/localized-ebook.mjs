const translations = {
 en: {
  title:'Click Sanctis', subtitle:'Stories of Faith', label:'EBOOK', cta:'Read the ebook',
  alt:'Click Sanctis ebook cover', description:'Discover the stories of the saints in Tio Lira’s collection.',
  open:'Open PDF', locale:'en_US'
 },
 es: {
  title:'Click Sanctis', subtitle:'Historias de fe', label:'LIBRO DIGITAL', cta:'Leer el libro',
  alt:'Portada del libro Click Sanctis', description:'Descubre las historias de los santos de la colección de Tio Lira.',
  open:'Abrir el PDF', locale:'es_ES'
 },
 fr: {
  title:'Click Sanctis', subtitle:'Histoires de foi', label:'LIVRE NUMÉRIQUE', cta:'Lire le livre',
  alt:'Couverture du livre Click Sanctis', description:'Découvrez les histoires des saints de la collection de Tio Lira.',
  open:'Ouvrir le PDF', locale:'fr_FR'
 }
};

export function localizedEbook(book,lang){
 if(!book) return null;
 if(typeof lang!=='string'||!Object.hasOwn(translations,lang)){
  return {...book,lang:'pt-BR',locale:'pt_BR',label:'EBOOK',cta:'Ler o ebook',alt:'Capa do ebook Click Sanctis',
   open:'Abrir ebook em PDF',description:'Conheça as histórias por trás dos santos da coleção Tio Lira.',url:'/api/ebook'};
 }
 const path='/assets/ebook-click-sanctis-'+lang;
 return {...translations[lang],lang,cover:path+'.jpg',file:path+'.pdf',url:'/api/ebook?lang='+lang};
}
