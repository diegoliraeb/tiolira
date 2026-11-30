import {instagramUrl} from './instagram.mjs';
export const additionalChannelOptions=[
 {value:'shopee',label:'Shopee'},
 {value:'mercadoLivre',label:'Mercado Livre'},
 {value:'elo7',label:'Elo7'},
 {value:'etsy',label:'Etsy'},
 {value:'amazon',label:'Amazon'},
 {value:'olx',label:'OLX'},
 {value:'tiktokShop',label:'TikTok Shop'},
 {value:'facebookMarketplace',label:'Facebook Marketplace'},
 {value:'magalu',label:'Magalu'},
 {value:'enjoei',label:'Enjoei'},
 {value:'nuvemshop',label:'Nuvemshop'},
 {value:'youtube',label:'YouTube'},
 {value:'pinterest',label:'Pinterest'},
 {value:'other',label:'Outro'}
];
const optionLabels=new Map(additionalChannelOptions.map(option=>[option.value,option.label]));
const fail=message=>{throw Object.assign(new Error(message),{status:400});};
const clean=value=>typeof value==='string'?value.trim():'';
const urlFor=(value,label,hosts)=>{
 const raw=clean(value);if(!raw)return '';
 if(raw.length>500)fail(`${label}: endereço muito longo.`);
 let url;try{url=new URL(raw)}catch{fail(`${label}: informe o link completo, começando com https://.`)}
 if(url.protocol!=='https:'||url.username||url.password||url.port)fail(`${label}: use um link HTTPS válido.`);
 const host=url.hostname.toLowerCase().replace(/^www\./,'');
 if(hosts&&!hosts.some(domain=>host===domain||host.endsWith('.'+domain)))fail(`${label}: o link precisa pertencer à plataforma indicada.`);
 url.hash='';url.hostname=host;url.pathname=url.pathname.replace(/\/+$/,'')||'/';
 for(const key of [...url.searchParams.keys()])if(/^utm_|^(fbclid|gclid|spm|ref)$/i.test(key))url.searchParams.delete(key);
 url.searchParams.sort();
 return url.toString();
};
export function normalizeInstagram(value){
 const raw=clean(value);if(!raw)return '';
 const url=instagramUrl(raw);
 if(!url)fail('Instagram: informe um @usuário ou link de perfil válido.');
 return url;
}
export function normalizeSalesChannels(input){
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Canais inválidos.');
 const instagram=input.instagram||[],other=input.other||[];
 if(!Array.isArray(instagram)||instagram.length>2||!Array.isArray(other))fail('Cadastre até dois Instagram e informe os demais canais em uma lista.');
 const result={instagram:instagram.map(normalizeInstagram).filter(Boolean),shopee:urlFor(input.shopee,'Shopee',['shopee.com.br','shopee.com']),mercadoLivre:urlFor(input.mercadoLivre,'Mercado Livre',['mercadolivre.com.br','mercadolibre.com','mercadolibre.com.ar','mercadolibre.com.mx']),other:other.map((entry,index)=>{
  if(typeof entry==='string')entry={platform:'other',name:legacyChannelName(entry),url:entry};
  if(!entry||typeof entry!=='object'||Array.isArray(entry))fail(`Canal ${index+1}: dados inválidos.`);
  const platform=clean(entry.platform),name=clean(entry.name),rawUrl=clean(entry.url);
  if(!platform&&!name&&!rawUrl)return null;
  if(!optionLabels.has(platform))fail(`Canal ${index+1}: selecione a plataforma.`);
  if(name.length>80)fail(`Canal ${index+1}: o nome deve ter até 80 caracteres.`);
  if(platform==='other'&&!name)fail(`Canal ${index+1}: informe o nome da plataforma ou loja.`);
  if(!rawUrl)fail(`Canal ${index+1}: informe o link.`);
  const url=urlFor(rawUrl,`Canal ${index+1}`),host=new URL(url).hostname;
  if(host==='instagram.com'||host.endsWith('.instagram.com'))fail('Perfis do Instagram devem usar um dos dois campos próprios.');
  return {platform,name:name||optionLabels.get(platform),url};
 }).filter(Boolean)};
 const keys=channelEntries(result).map(row=>row.key);
 if(new Set(keys).size!==keys.length)fail('O mesmo canal foi informado mais de uma vez.');
 return result;
}
function legacyChannelName(value){try{return new URL(value).hostname.replace(/^www\./,'').slice(0,80)}catch{return 'Outro canal'}}
export function otherChannelDraft(value){
 if(typeof value==='string')return {platform:'other',name:legacyChannelName(value),url:value};
 return {platform:value?.platform||'',name:value?.name||'',url:value?.url||''};
}
export function channelKey(value){
 const raw=clean(value);if(!raw)return '';
 try{
  const url=new URL(raw);
  const host=url.hostname.toLowerCase().replace(/^www\./,'');
  const path=url.pathname.replace(/\/+$/,'').toLowerCase();
  if(host==='instagram.com'&&/^\/[a-z0-9._]+$/.test(path))return 'instagram:'+path.slice(1);
  for(const key of [...url.searchParams.keys()])if(/^utm_|^(fbclid|gclid|spm|ref)$/i.test(key))url.searchParams.delete(key);
  url.searchParams.sort();
  return host+path+url.search;
 }catch{return /^[a-zA-Z0-9._]{1,30}$/.test(raw.replace(/^@/,''))?'instagram:'+raw.replace(/^@/,'').toLowerCase():raw.toLowerCase()}
}
export function channelEntries(channels={}){
 return [...(channels.instagram||[]).map(url=>({platform:'Instagram',channelName:'Instagram',url,key:channelKey(url)})),...(channels.shopee?[{platform:'Shopee',channelName:'Shopee',url:channels.shopee,key:channelKey(channels.shopee)}]:[]),...(channels.mercadoLivre?[{platform:'Mercado Livre',channelName:'Mercado Livre',url:channels.mercadoLivre,key:channelKey(channels.mercadoLivre)}]:[]),...(channels.other||[]).map(value=>{const entry=otherChannelDraft(value);return {platform:optionLabels.get(entry.platform)||'Outro',channelName:entry.name||legacyChannelName(entry.url),url:entry.url,key:channelKey(entry.url)}})];
}
export function memberSalesChannels(member){return member.salesChannels||{instagram:instagramUrl(member.instagram)?[instagramUrl(member.instagram)]:[],shopee:'',mercadoLivre:'',other:[]}}
export function salesChannelRows(members,subscriptions,now=Date.now()){
 const status=new Map(subscriptions.map(row=>[row.memberId,row]));
 return members.flatMap(member=>channelEntries(memberSalesChannels(member)).map(channel=>{
  const license=status.get(member.id);
  return {...channel,memberId:member.id,name:member.name,email:member.email,active:license?.active===true&&Date.parse(license.validUntil)>now,validUntil:license?.validUntil||null};
 }));
}
