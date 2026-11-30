import {instagramUrl} from './instagram.mjs';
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
 if(!Array.isArray(instagram)||instagram.length>2||!Array.isArray(other)||other.length>3)fail('Cadastre até dois Instagram e três outros canais.');
 const result={instagram:instagram.map(normalizeInstagram).filter(Boolean),shopee:urlFor(input.shopee,'Shopee',['shopee.com.br','shopee.com']),mercadoLivre:urlFor(input.mercadoLivre,'Mercado Livre',['mercadolivre.com.br','mercadolibre.com','mercadolibre.com.ar','mercadolibre.com.mx']),other:other.map(value=>urlFor(value,'Outro canal')).filter(Boolean)};
 const keys=channelEntries(result).map(row=>row.key);
 if(new Set(keys).size!==keys.length)fail('O mesmo canal foi informado mais de uma vez.');
 return result;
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
 return [...(channels.instagram||[]).map(url=>({platform:'Instagram',url,key:channelKey(url)})),...(channels.shopee?[{platform:'Shopee',url:channels.shopee,key:channelKey(channels.shopee)}]:[]),...(channels.mercadoLivre?[{platform:'Mercado Livre',url:channels.mercadoLivre,key:channelKey(channels.mercadoLivre)}]:[]),...(channels.other||[]).map(url=>({platform:'Outro',url,key:channelKey(url)}))];
}
export function memberSalesChannels(member){return member.salesChannels||{instagram:instagramUrl(member.instagram)?[instagramUrl(member.instagram)]:[],shopee:'',mercadoLivre:'',other:[]}}
export function salesChannelRows(members,subscriptions,now=Date.now()){
 const status=new Map(subscriptions.map(row=>[row.memberId,row]));
 return members.flatMap(member=>channelEntries(memberSalesChannels(member)).map(channel=>{
  const license=status.get(member.id);
  return {...channel,memberId:member.id,name:member.name,email:member.email,active:license?.active===true&&Date.parse(license.validUntil)>now,validUntil:license?.validUntil||null};
 }));
}
