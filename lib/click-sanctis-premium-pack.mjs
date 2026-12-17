export const PREMIUM_PACK_ID='click-sanctis-i-premium-pack';
export const PREMIUM_PACK_II_ID='click-sanctis-ii-premium-pack';
export const PREMIUM_PACK_COMBO_ID='click-sanctis-i-ii-premium-pack';
export const PREMIUM_PACK_DISCOUNT_PERCENT=10;
export const PREMIUM_PACK_COMBO_DISCOUNT_PERCENT=15;
const names=[
 'Nossa Senhora Aparecida','Sagrado Coração de Jesus','Santa Rita de Cássia',
 'Santa Teresinha','Santo Antônio','São Bento','São Francisco de Assis',
 'São Jorge','São José','São Miguel Arcanjo'
].map(name=>`Caixa Premium I - ${name}`);

export function premiumPackMembers(products,packId=PREMIUM_PACK_ID){
 if(packId===PREMIUM_PACK_COMBO_ID){
  const first=premiumPackMembers(products,PREMIUM_PACK_ID),second=premiumPackMembers(products,PREMIUM_PACK_II_ID);
  return first.length===10&&second.length===10?[...first,...second]:[];
 }
 if(packId===PREMIUM_PACK_II_ID){
  const members=products.filter(product=>product.name?.startsWith('Caixa Especial II · '));
  return members.length===10&&new Set(members.map(product=>product.id)).size===10?members:[];
 }
 const members=names.map(name=>products.find(product=>product.name===name));
 return members.every(Boolean)&&new Set(members.map(product=>product.id)).size===names.length?members:[];
}

export function premiumPackPrice(products,percent=PREMIUM_PACK_DISCOUNT_PERCENT){
 return Math.round(products.reduce((sum,product)=>sum+product.priceCents,0)*(100-percent)/100);
}
