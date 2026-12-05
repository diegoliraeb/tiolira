export const PREMIUM_PACK_ID='click-sanctis-i-premium-pack';
export const PREMIUM_PACK_DISCOUNT_PERCENT=10;
const names=[
 'Nossa Senhora Aparecida','Sagrado Coração de Jesus','Santa Rita de Cássia',
 'Santa Teresinha','Santo Antônio','São Bento','São Francisco de Assis',
 'São Jorge','São José','São Miguel Arcanjo'
].map(name=>`Caixa Premium I - ${name}`);

export function premiumPackMembers(products){
 const members=names.map(name=>products.find(product=>product.name===name));
 return members.every(Boolean)&&new Set(members.map(product=>product.id)).size===names.length?members:[];
}

export function premiumPackPrice(products){
 return Math.round(products.reduce((sum,product)=>sum+product.priceCents,0)*(100-PREMIUM_PACK_DISCOUNT_PERCENT)/100);
}
