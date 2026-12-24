export const VIA_SACRA_SLUG = 'jesus-crucificado-via-sacra';
export const VIA_SACRA_RELEASE_AT = Date.parse('2026-12-25T00:01:00-03:00');
export const VIA_SACRA_PUBLIC_PRICE_CENTS = 5990;
export const VIA_SACRA_SUBSCRIBER_PRICE_CENTS = 2990;

export const isViaSacra = product => product?.slug === VIA_SACRA_SLUG;
export const viaSacraReleased = (now = Date.now()) => Number(now) >= VIA_SACRA_RELEASE_AT;
export const viaSacraCopy = {
  pt: {offer: 'R$ 59,90 para o público · R$ 29,90 para assinantes ativos (mais de 50% de desconto).', license: 'A compra avulsa libera o arquivo digital para uso pessoal. Para imprimir e vender as peças físicas, é necessária uma assinatura comercial ativa. A assinatura não substitui a compra do arquivo.', action: 'Assine para ter o desconto e a licença comercial', publicPurchase: 'Comprar sem assinatura · R$ 59,90', subscriberPurchase: 'Sou assinante · comprar por R$ 29,90', purchaseAccount: 'As duas opções pedem um cadastro gratuito no Clube. O desconto é aplicado automaticamente para assinantes ativos.', personal: 'Arquivo adquirido para uso pessoal. Para vender as peças impressas, ative ou mantenha sua assinatura comercial.'},
  en: {offer: 'R$59.90 standard · R$29.90 for active subscribers (over 50% off).', license: 'The individual purchase grants personal access to the digital file. Printing and selling physical pieces requires an active commercial subscription. The subscription does not replace the file purchase.', action: 'Subscribe for the discount and commercial license', publicPurchase: 'Buy without a subscription · R$59.90', subscriberPurchase: 'I subscribe · buy for R$29.90', purchaseAccount: 'Both options require a free Club account. The subscriber price is applied automatically to active subscribers.', personal: 'File purchased for personal use. Selling physical prints requires an active commercial subscription.'},
  es: {offer: 'R$ 59,90 público general · R$ 29,90 suscriptores activos (más del 50 % de descuento).', license: 'La compra individual da acceso personal al archivo digital. Para imprimir y vender las piezas físicas se requiere una suscripción comercial activa. La suscripción no sustituye la compra del archivo.', action: 'Suscríbete para obtener el descuento y la licencia comercial', publicPurchase: 'Comprar sin suscripción · R$ 59,90', subscriberPurchase: 'Soy suscriptor · comprar por R$ 29,90', purchaseAccount: 'Ambas opciones requieren una cuenta gratuita en el Club. El descuento se aplica automáticamente a los suscriptores activos.', personal: 'Archivo adquirido para uso personal. La venta de piezas impresas requiere una suscripción comercial activa.'},
  fr: {offer: '59,90 R$ tarif public · 29,90 R$ abonnés actifs (plus de 50 % de réduction).', license: 'L’achat à l’unité donne accès au fichier numérique pour un usage personnel. L’impression et la vente de pièces physiques exigent un abonnement commercial actif. L’abonnement ne remplace pas l’achat du fichier.', action: 'Abonnez-vous pour la remise et la licence commerciale', publicPurchase: 'Acheter sans abonnement · 59,90 R$', subscriberPurchase: 'Je suis abonné · 29,90 R$', purchaseAccount: 'Les deux options nécessitent un compte Club gratuit. La remise s’applique automatiquement aux abonnés actifs.', personal: 'Fichier acheté pour un usage personnel. La vente de pièces imprimées exige un abonnement commercial actif.'}
};

// The saved work stays "soon" in Admin. Every public and checkout read switches
// together at the release instant, without a scheduled editor or cron job.
export function releasedCatalog(data, now = Date.now()) {
  if (!viaSacraReleased(now)) return data;
  const target = data.products.find(isViaSacra);
  if (!target || !target.published || !target.filePath) return data;
  if (target.access === 'paid' && target.priceCents > 0) return data;
  return {
    ...data,
    products: data.products.map(product => isViaSacra(product)
      ? {...product, access: 'paid', priceCents: VIA_SACRA_PUBLIC_PRICE_CENTS}
      : product),
    collections: data.collections.map(collection => collection.id === target.collection
      ? {...collection, comingSoon: false}
      : collection)
  };
}
