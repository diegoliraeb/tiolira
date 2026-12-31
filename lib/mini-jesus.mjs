// Use the original work's immutable ID even if its public title changes.
export const VIA_SACRA_PRODUCT_ID = '72bfdcf3-743c-4e82-a956-778aaee6843c';
export const isMiniJesus = p => p?.slug === 'mini-jesus-crucificado' &&
  p.collection === 'fe' && p.access === 'paid' && p.subscriberPurchaseOnly === true;

export function miniGiftId(data, purchased) {
  if (!purchased.has(VIA_SACRA_PRODUCT_ID)) return;
  const mini = data.products.find(p => isMiniJesus(p) && p.published);
  if (mini && !purchased.has(mini.id)) return mini.id;
}

// Derive file access from settled purchases on every read. No fabricated order
// or purchase license. A refund removes the benefit unless another purchase remains.
export function downloadIds(data, purchased, granted = []) {
  const ids = new Set([...purchased, ...granted]);
  const gift = miniGiftId(data, purchased);
  if (gift) ids.add(gift);
  return ids;
}

export const miniCopy = {
  pt: {badge:'Venda exclusiva para assinantes',gift:'Presente da Via Sacra',note:'Quem comprou ou comprar Jesus Crucificado · Via Sacra ganha o Mini. Entre no Clube com a mesma conta para baixar sem custo, mesmo sem assinatura ativa.'},
  en: {badge:'Subscriber-only purchase',gift:'Via Sacra gift',note:'All past and future purchases of Crucified Jesus · Via Sacra include the Mini. Sign in to the Club with the same account to download it for free, even without an active subscription.'},
  es: {badge:'Venta exclusiva para suscriptores',gift:'Regalo del Vía Crucis',note:'Si compraste o compras Jesús Crucificado · Vía Crucis, recibes el Mini de regalo. Entra al Club con la misma cuenta para descargarlo gratis, incluso sin suscripción activa.'},
  fr: {badge:'Vente réservée aux abonnés',gift:'Cadeau du Chemin de croix',note:'Tout achat passé ou futur de Jésus crucifié · Chemin de croix inclut le Mini. Connectez-vous au Club avec le même compte pour le télécharger gratuitement, même sans abonnement actif.'}
};
