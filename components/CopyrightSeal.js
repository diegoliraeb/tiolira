import {hasClickSanctisRegistration} from '../lib/registered-click-sanctis.mjs';

const labels = {
  pt: 'Obra registrada com direitos autorais',
  en: 'Registered copyrighted work',
  es: 'Obra registrada con derechos de autor',
  fr: 'Œuvre enregistrée avec droits d’auteur',
};

export default function CopyrightSeal({product,lang='pt'}){
  if(!hasClickSanctisRegistration(product))return null;
  return <span className="copyright-seal"><span aria-hidden="true">©</span> Tio Lira <span className="copyright-seal-divider" aria-hidden="true">·</span> {labels[lang]||labels.pt}</span>;
}
