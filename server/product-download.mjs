import {subscriptionDashboard} from './maker-subscriptions.mjs';
import {canDownloadProduct,isSubscriptionProduct} from '../lib/subscriber-access.mjs';
import {get} from '@vercel/blob';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {prepareTracedCopy} from './three-mf-copy.mjs';
import {isPaidProduct,memberHasAccess,purchaseAccess,recordDownload} from './commerce.mjs';
import {resolveProductFile} from '../lib/print-profiles.mjs';
import {releasedCatalog} from '../lib/via-sacra-release.mjs';
const fail=(message,status)=>{throw Object.assign(new Error(message),{status});};
export async function authorizeProductDownload({member,data,productId,profileId},{hasAccess=memberHasAccess,hasPurchased=purchaseAccess,subscription=subscriptionDashboard}={}){
 data=releasedCatalog(data);
 const product=data.products.find(p=>p.id===productId);
 const collection=product&&data.collections.find(c=>c.id===product.collection);
 const retired=Boolean(collection&&!collection.published&&collection.buyersOnlyDownloads&&product.access==='paid');
 if(!product||!['site','paid','subscribers','maker'].includes(product.access)||product.exclusive||!collection||!collection.published&&!retired||!product.published&&!retired)fail('Arquivo não disponível para download direto.',404);
 if(retired){
  if(!await hasPurchased(member,product.id))fail('Este arquivo está disponível apenas para quem já comprou.',403);
  const file=resolveProductFile(product,profileId);
  if(!file)fail('Perfil de impressão não disponível.',404);
  return {product,file};
 }
 if(product.access==='maker'){
  if(product.filePath||product.printProfiles?.length!==1)fail('Perfil de impressão não disponível.',404);
  if(!profileId||profileId==='original')fail('Perfil de impressão não disponível.',404);
  const file=resolveProductFile(product,profileId);
  if(!file||!product.printProfiles?.some(profile=>profile.id===file.id))fail('Perfil de impressão não disponível.',404);
  if((await subscription(member)).active!==true)fail('Este perfil é exclusivo para assinantes ativos.',403);
  return {product,file};
 }
 const owned=(isPaidProduct(product)||product.access==='subscribers')&&await hasAccess(member,product.id,data);
 const annual=isSubscriptionProduct(product)&&!owned&&(await subscription(member)).active===true;
 if(!canDownloadProduct(product,{owned,annual}))fail(isSubscriptionProduct(product)?'Assine ou compre esta obra para liberar o download.':'Compre esta peça para liberar o download.',403);
 const file=resolveProductFile(product,profileId);
 if(!file)fail('Perfil de impressão não disponível.',404);
 return {product,file};
}
export async function serveProductDownload({member,data,productId,profileId,res,acceptance},deps={}){
 const {readBlob=get,record=recordDownload,prepare=prepareTracedCopy}=deps;
 const {product,file}=await authorizeProductDownload({member,data,productId,profileId},deps);
 const blob=await readBlob(file.filePath,{access:'private',useCache:false});
 if(!blob?.stream)fail('Arquivo ainda não enviado.',404);
 const suffix=file.id==='original'?'':`-${file.id}`;
 const name=`${product.slug}${suffix}.${file.filePath.split('.').pop()}`.replace(/[^a-zA-Z0-9._-]/g,'-');
 let copy;
 try{
  // No fallback to an unmarked 3MF: recording must succeed before any bytes leave.
  if(/\.3mf$/i.test(file.filePath))copy=await prepare({stream:blob.stream,member,product,file,acceptance});
  await record(member,product);
  res.setHeader('Content-Type','application/octet-stream');
  res.setHeader('Content-Disposition',`attachment; filename="${name}"`);
  res.setHeader('Cache-Control','private, no-store');
  if(copy)res.setHeader('X-TioLira-Download-Code',copy.id);
  // Streaming avoids the platform's buffered-response size limit.
  await pipeline(copy?copy.stream:Readable.fromWeb(blob.stream),res);
  if(copy)await copy.finish('streamed');
 }catch(error){
  if(copy)await copy.finish('interrupted').catch(()=>{});
  if(res.headersSent||res.destroyed){if(!res.destroyed)res.destroy(error);return;}
  throw error;
 }finally{await copy?.cleanup();}
}
