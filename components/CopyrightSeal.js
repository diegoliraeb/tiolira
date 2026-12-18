import {hasClickSanctisRegistration} from '../lib/registered-click-sanctis.mjs';

const labels = {
  pt: 'Registro de autoria',
  en: 'Authorship registered',
  es: 'Autoría registrada',
  fr: 'Paternité enregistrée',
};
const descriptions = {
  pt: 'Registro individual no Safe Creative',
  en: 'Individual registration on Safe Creative',
  es: 'Registro individual en Safe Creative',
  fr: 'Enregistrement individuel sur Safe Creative',
};

export default function CopyrightSeal({product,lang='pt'}){
  if(!hasClickSanctisRegistration(product))return null;
  return <span className="copyright-seal" title={descriptions[lang]||descriptions.pt}><span aria-hidden="true">©</span> Tio Lira <span className="copyright-seal-divider" aria-hidden="true">·</span> {labels[lang]||labels.pt}</span>;
}
