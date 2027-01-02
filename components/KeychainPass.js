'use client';
import {useState} from 'react';
import styles from './Keychains.module.css';

const copy={
 pt:{
  trial:'Teste grátis com São Francisco de Assis',all:'Liberar todos os santinhos',active:'Módulo ativo até',expired:'Módulo vencido em',paused:'Módulo suspenso. Validade até',
  terms:'12 meses a partir do pagamento. Renovação manual, separada da assinatura comercial. O acesso completo exige assinatura comercial ativa.',
  commercial:'Ver assinatura comercial',profile:'Atualizar CPF ou CNPJ',unavailable:'Pagamento indisponível no momento.',
  card:'Cartão de crédito',pay:'Gerar cobrança de',open:'Abrir pagamento',pending:'Aguardando confirmação do pagamento.',refresh:'Verificar pagamento',
  error:'Não foi possível confirmar. Atualize a página para consultar a cobrança.',demo:'Simulação privada, sem cobrança.',renew:'Renovar módulo'
 },
 en:{
  trial:'Try Saint Francis of Assisi for free',all:'Unlock all saints',active:'Module active until',expired:'Module expired on',paused:'Module suspended. Valid until',
  terms:'12 months from payment. Renew manually, separately from your commercial subscription. Full access requires an active commercial subscription.',
  commercial:'View commercial subscription',profile:'Update CPF or CNPJ',unavailable:'Payment is currently unavailable.',
  card:'Credit card',pay:'Create payment for',open:'Open payment',pending:'Waiting for payment confirmation.',refresh:'Check payment',
  error:'Could not confirm. Reload to check your payment.',demo:'Private preview without charges.',renew:'Renew module'
 },
 es:{
  trial:'Prueba gratis con San Francisco de Asís',all:'Desbloquear todos los santos',active:'Módulo activo hasta el',expired:'Módulo vencido el',paused:'Módulo suspendido. Válido hasta el',
  terms:'12 meses desde el pago. Renovación manual separada de la suscripción comercial. El acceso completo requiere una suscripción comercial activa.',
  commercial:'Ver suscripción comercial',profile:'Actualizar CPF o CNPJ',unavailable:'Pago no disponible por el momento.',
  card:'Tarjeta de crédito',pay:'Generar cobro de',open:'Abrir pago',pending:'Esperando la confirmación del pago.',refresh:'Verificar pago',
  error:'No se pudo confirmar. Recarga la página para consultar el pago.',demo:'Simulación privada sin cargos.',renew:'Renovar módulo'
 },
 fr:{
  trial:'Essayez gratuitement saint François d’Assise',all:'Débloquer tous les saints',active:'Module actif jusqu’au',expired:'Module expiré le',paused:'Module suspendu. Valable jusqu’au',
  terms:'12 mois à compter du paiement. Renouvellement manuel distinct de l’abonnement commercial. L’accès complet nécessite un abonnement commercial actif.',
  commercial:'Voir l’abonnement commercial',profile:'Mettre à jour le CPF ou le CNPJ',unavailable:'Paiement indisponible pour le moment.',
  card:'Carte de crédit',pay:'Créer un paiement de',open:'Ouvrir le paiement',pending:'En attente de confirmation du paiement.',refresh:'Vérifier le paiement',
  error:'Confirmation impossible. Rechargez la page pour vérifier le paiement.',demo:'Aperçu privé sans frais.',renew:'Renouveler le module'
 }
};

export default function KeychainPass({access,onChange,lang}){
 const text=copy[lang]||copy.pt;
 const {term,commercial,pilot,priceCents}=access;
 const [expanded,setExpanded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [method,setMethod]=useState('PIX');
 const price=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang,{style:'currency',currency:'BRL'}).format(priceCents/100);
 const date=term?.validUntil&&new Date(term.validUntil).toLocaleDateString(lang==='pt'?'pt-BR':lang,{timeZone:'America/Maceio'});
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
 return <aside className={styles.pass} aria-live="polite">
  <div>
   {!term?.active&&<strong>{text.trial}</strong>}
   {date&&<strong>{term.active?(commercial?text.active:text.paused):text.expired} {date}</strong>}
   <p>{!pilot&&!commercial&&!term?.active&&<b>{price} · </b>}{text.terms}</p>
   {pilot&&<small>{text.demo}</small>}
  </div>
  {!pilot&&!commercial?<a href="#assinatura">{text.commercial} →</a>:
   term?.active?null:term?.pending?<div>
    <strong>{text.pending}</strong>
    {term.pending.url&&<a href={term.pending.url} target="_blank" rel="noreferrer">{text.open} · {price} ↗</a>}
    <button type="button" disabled={busy} onClick={()=>request(true)}>{text.refresh}</button>
   </div>:!pilot&&!term.documentValid?<a href="#cadastro">{text.profile} →</a>:
   !pilot&&!term.ready?<small>{text.unavailable}</small>:
   <div>
    <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{date?text.renew:text.all} · {price}</button>
    {expanded&&<>
     <label><input type="radio" name="payment" checked={method==='PIX'} onChange={()=>setMethod('PIX')}/> Pix</label>
     <label><input type="radio" name="payment" checked={method==='CREDIT_CARD'} onChange={()=>setMethod('CREDIT_CARD')}/> {text.card}</label>
     <button type="button" disabled={busy||pilot} onClick={()=>request(false)}>{text.pay} {price}</button>
    </>}
   </div>}
  {error&&<p role="alert">{text.error}</p>}
 </aside>;
}
