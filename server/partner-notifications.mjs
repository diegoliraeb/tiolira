import {MAX_NOTIFICATIONS,allEvents,visible,appendCatalogNotifications} from '../lib/partner-notification-events.mjs';
import {readRecord,updateRecord} from './store.mjs';
export {appendCatalogNotifications};

const readKey=member=>`partner-notification-reads/${member.id}.json`;
export async function partnerNotifications(member){
 const [catalog,reads]=await Promise.all([readRecord('catalog.json'),readRecord(readKey(member))]);
 const current=new Map((catalog?.data?.products||[]).filter(product=>visible(product,catalog.data)).map(product=>[product.id,product]));
 const seen=new Set(reads?.data?.ids||[]);
 const items=allEvents(catalog?.data).filter(event=>current.has(event.productId)).reverse().map(event=>({...event,image:current.get(event.productId).image||'',slug:current.get(event.productId).slug,read:seen.has(event.id)}));
 return {items,unread:items.filter(item=>!item.read).length};
}

export async function markPartnerNotificationsRead(member,ids){
 if(!Array.isArray(ids)||ids.length<1||ids.length>MAX_NOTIFICATIONS||ids.some(id=>typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)))throw Object.assign(Error('Seleção de avisos inválida.'),{status:400});
 const catalog=(await readRecord('catalog.json'))?.data;
 const valid=new Set(allEvents(catalog).map(event=>event.id));
 if(ids.some(id=>!valid.has(id)))throw Object.assign(Error('Aviso não encontrado.'),{status:404});
 await updateRecord(readKey(member),old=>({ids:[...new Set([...(old?.ids||[]),...ids])].filter(id=>valid.has(id)).slice(-MAX_NOTIFICATIONS)}));
 return partnerNotifications(member);
}
