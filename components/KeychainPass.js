'use client';
import {useEffect,useState} from 'react';
import styles from './Keychains.module.css';

const copy={
 pt:{
  trial:'Personalize seu santinho!',
  collection:'O módulo inclui todos os chaveiros Click Sanctis já disponíveis e todos os lançamentos da coleção durante os 12 meses de acesso.',
  all:'Liberar todos os santinhos',active:'Módulo ativo até',expired:'Módulo vencido em',paused:'Módulo suspenso. Validade até',
  terms:'12 meses a partir do pagamento. Renovação manual, separada da assinatura comercial. O acesso completo exige assinatura comercial ativa.',
  commercial:'Ver assinatura comercial',profile:'Atualizar CPF ou CNPJ',unavailable:'Pagamento indisponível no momento.',
  card:'Cartão de crédito',pay:'Gerar cobrança de',open:'Abrir pagamento',pending:'Aguardando confirmação do pagamento.',refresh:'Verificar pagamento',
  error:'Não foi possível confirmar. Atualize a página para consultar a cobrança.',demo:'Simulação privada, sem cobrança.',renew:'Renovar módulo'
 },
 en:{
  trial:'Personalize your saint!',
  collection:'The module includes all current Click Sanctis keychains and every new addition to the collection during your 12 months of access.',
  all:'Unlock all saints',active:'Module active until',expired:'Module expired on',paused:'Module suspended. Valid until',
  terms:'12 months from payment. Renew manually, separately from your commercial subscription. Full access requires an active commercial subscription.',
  commercial:'View commercial subscription',profile:'Update CPF or CNPJ',unavailable:'Payment is currently unavailable.',
  card:'Credit card',pay:'Create payment for',open:'Open payment',pending:'Waiting for payment confirmation.',refresh:'Check payment',
  error:'Could not confirm. Reload to check your payment.',demo:'Private preview without charges.',renew:'Renew module'
 },
 es:{
  trial:'¡Personaliza tu santo!',
  collection:'El módulo incluye todos los llaveros Click Sanctis disponibles y todos los lanzamientos de la colección durante tus 12 meses de acceso.',
  all:'Desbloquear todos los santos',active:'Módulo activo hasta el',expired:'Módulo vencido el',paused:'Módulo suspendido. Válido hasta el',
  terms:'12 meses desde el pago. Renovación manual separada de la suscripción comercial. El acceso completo requiere una suscripción comercial activa.',
  commercial:'Ver suscripción comercial',profile:'Actualizar CPF o CNPJ',unavailable:'Pago no disponible por el momento.',
  card:'Tarjeta de crédito',pay:'Generar cobro de',open:'Abrir pago',pending:'Esperando la confirmación del pago.',refresh:'Verificar pago',
  error:'No se pudo confirmar. Recarga la página para consultar el pago.',demo:'Simulación privada sin cargos.',renew:'Renovar módulo'
 },
 fr:{
  trial:'Personnalisez votre saint !',
  collection:'Le module inclut tous les porte-clés Click Sanctis déjà disponibles et toutes les nouveautés de la collection pendant vos 12 mois d’accès.',
  all:'Débloquer tous les saints',active:'Module actif jusqu’au',expired:'Module expiré le',paused:'Module suspendu. Valable jusqu’au',
  terms:'12 mois à compter du paiement. Renouvellement manuel distinct de l’abonnement commercial. L’accès complet nécessite un abonnement commercial actif.',
  commercial:'Voir l’abonnement commercial',profile:'Mettre à jour le CPF ou le CNPJ',unavailable:'Paiement indisponible pour le moment.',
  card:'Carte de crédit',pay:'Créer un paiement de',open:'Ouvrir le paiement',pending:'En attente de confirmation du paiement.',refresh:'Vérifier le paiement',
  error:'Confirmation impossible. Rechargez la page pour vérifier le paiement.',demo:'Aperçu privé sans frais.',renew:'Renouveler le module'
 }
};

export default function KeychainPass({access,onChange,lang,offer,annual,showOffer}){
 const text=copy[lang]||copy.pt;
 const {term,commercial,pilot,priceCents,courtesyUntil}=access;
 const close=({pt:'Fechar',en:'Close',es:'Cerrar',fr:'Fermer'})[lang]||'Fechar';
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [method,setMethod]=useState('PIX');
 const price=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang,{style:'currency',currency:'BRL'}).format(priceCents/100);
 const date=term?.validUntil&&new Date(term.validUntil).toLocaleDateString(lang==='pt'?'pt-BR':lang,{timeZone:'America/Maceio'});
 // Read the site's webhook result without creating a charge or polling Asaas.
 useEffect(()=>{
  if(pilot||busy||courtesyUntil||!term?.pending)return;
  const controller=new AbortController();
  let checking=false;
  async function check(){
   if(document.hidden||checking)return;
   checking=true;
   try{
    const res=await fetch('/api/club/chaveiros',{cache:'no-store',signal:controller.signal});
    if(!res.ok)return;
    const next=await res.json();
    if(!controller.signal.aborted&&next.enabled&&(!next.term?.pending||next.full))onChange(next);
   }catch{
    // Manual verification remains available if the network fails.
   }finally{checking=false;}
  }
  const timer=setInterval(check,15000);
  const stop=setTimeout(()=>clearInterval(timer),300000);
  window.addEventListener('focus',check);
  document.addEventListener('visibilitychange',check);
  return ()=>{
   controller.abort();
   clearTimeout(stop);
   clearInterval(timer);
   window.removeEventListener('focus',check);
   document.removeEventListener('visibilitychange',check);
  };
 },[pilot,busy,courtesyUntil,term?.pending,onChange]);
 if(courtesyUntil){
  const label={pt:'Cortesia do gerador válida até',en:'Complimentary keychain access until',es:'Acceso gratuito al generador hasta el',fr:'Accès gratuit au générateur jusqu’au'};
  return <aside className={styles.pass} aria-live="polite"><div>
   <strong>{label[lang]||label.pt} {new Date(courtesyUntil).toLocaleDateString(lang==='pt'?'pt-BR':lang,{timeZone:'America/Maceio'})}</strong>
   <p>{text.collection}</p>
  </div></aside>;
 }
 async function request(refresh){
  if(pilot||busy)return;
  setBusy(true);setError(false);
  try{
   const res=await fetch('/api/club/chaveiros/'+(refresh?'atualizar':'pagar'),{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(refresh?{}:{lang,billingType:method,consent:true,priceCents})});
   if(!res.ok)throw Error();
   onChange(await res.json());
  }catch{setError(true);}
  finally{setBusy(false);}
 }
 return <>
  <aside className={styles.pass} aria-live="polite">
   <div>
    {!term?.active&&<>
     <strong>{text.trial}</strong>
     <p>{text.collection}</p>
    </>}
    {date&&<strong>{term.active?(commercial?text.active:text.paused):text.expired} {date}</strong>}
    {term?.active&&<p>{text.terms}</p>}
   </div>
   {term?.active?(!commercial&&<a href="#assinatura">{text.commercial} →</a>):
    <button type="button" aria-haspopup="dialog" onClick={showOffer}>
     {term?.pending?text.refresh:date?text.renew:text.all} · {annual}
    </button>}
  </aside>
  {(!term?.active||!commercial)&&<dialog className={styles.offer} ref={offer} aria-labelledby="keychain-offer-title">
   <div className={styles.pass}>
    <div>
     <h3 id="keychain-offer-title">{term?.active?text.commercial:date?text.renew:text.all}</h3>
     <button className={styles.close} type="button" aria-label={close} onClick={()=>offer.current.close()}>×</button>
    </div>
    {!term?.active&&<strong>{annual}</strong>}
    <p>{text.terms}</p>
    {pilot&&<small>{text.demo}</small>}
    {!pilot&&!commercial?<a href="#assinatura">{text.commercial} →</a>:
     term?.pending?<div aria-live="polite">
      <strong>{text.pending}</strong>
      {term.pending.url&&<a href={term.pending.url} target="_blank" rel="noreferrer">{text.open} · {price} ↗</a>}
      <button type="button" disabled={busy} onClick={()=>request(true)}>{text.refresh}</button>
     </div>:!pilot&&!term.documentValid?<a href="#cadastro">{text.profile} →</a>:
     !pilot&&!term.ready?<small>{text.unavailable}</small>:
     <div>
      <label><input type="radio" name="payment" checked={method==='PIX'} onChange={()=>setMethod('PIX')}/> Pix</label>
      <label><input type="radio" name="payment" checked={method==='CREDIT_CARD'} onChange={()=>setMethod('CREDIT_CARD')}/> {text.card}</label>
      <button type="button" disabled={busy||pilot} onClick={()=>request(false)}>{text.pay} {price}</button>
     </div>}
    {error&&<p role="alert">{text.error}</p>}
   </div>
  </dialog>}
 </>;
}
