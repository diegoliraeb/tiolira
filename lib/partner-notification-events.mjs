import {randomUUID} from 'node:crypto';
import {productFiles} from './print-profiles.mjs';

export const MAX_NOTIFICATIONS=200;
// Obras lançadas em 28/12 antes da estreia da central. IDs estáveis preservam as leituras.
export const firstReleases=[
 {id:'6f06bcea-272f-4cd8-84d9-15099d78a9d6',name:'São Longuinho · Click Sanctis III'},
 {id:'d7ac26ec-9e3d-4191-b8d2-e551d25dd116',name:'Nossa Senhora do Carmo · Click Sanctis III'},
 {id:'8fe6045c-3992-45e0-b42c-84f77b572a1a',name:'São José Dormindo · Click Sanctis III'},
 {id:'f9885209-e27c-441f-8300-82085f39f6f9',name:'São João Paulo II · Click Sanctis III'}
].map(product=>({id:product.id,type:'launch',productId:product.id,name:product.name,at:'2026-12-28T12:00:00-03:00'}));
export const allEvents=catalog=>[...firstReleases,...(catalog?.partnerNotifications||[])].slice(-MAX_NOTIFICATIONS);
export const visible=(product,catalog)=>Boolean(product?.published&&!product.inHomologation&&product.access!=='soon'&&catalog.collections?.some(collection=>collection.id===product.collection&&collection.published&&!collection.comingSoon));
const files=product=>JSON.stringify(productFiles(product).map(file=>[file.id,file.filePath]).sort(([a],[b])=>a.localeCompare(b)));

export function catalogNotificationChanges(before,after){
 const previous=new Map((before.products||[]).map(product=>[product.id,product]));
 return (after.products||[]).flatMap(product=>{
  if(!visible(product,after))return [];
  const old=previous.get(product.id);
  if(!visible(old,before))return [{type:'launch',productId:product.id,name:product.name}];
  if(files(old)!==files(product)||(['maker','members'].includes(product.access)&&old.url!==product.url))return [{type:'file-update',productId:product.id,name:product.name}];
  return [];
 });
}

export function appendCatalogNotifications(before,after,at=new Date().toISOString()){
 const changes=catalogNotificationChanges(before,after);
 if(changes.length)after.partnerNotifications=[...(after.partnerNotifications||[]),...changes.map(change=>({...change,id:randomUUID(),at}))].slice(-MAX_NOTIFICATIONS);
 return changes;
}
