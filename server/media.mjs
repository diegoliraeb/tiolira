import {get} from '@vercel/blob';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import sharp from 'sharp';

// Published image copies keep the catalog independent of private download quotas.
const catalogCopies={
 'images/63bd1653-ddae-497e-8907-589628aa885c.png':'/assets/catalog/prece-em-familia.webp',
 'images/6227c0c7-7e2c-4a1b-b716-b0b68ebf36df.png':'/assets/catalog/prece-em-familia-detalhe.webp',
 'images/e656fe5f-c279-4c91-ad21-982a53346e89.png':'/assets/catalog/nazare.webp',
 'images/15209811-5e1f-48c3-abd0-89f4de58b7db.png':'/assets/643c6e11015bd4b0.jpg',
 'images/49992931-24fc-4812-a0f4-f105035bf577.png':'/assets/catalog/saci.webp',
 'images/139f92e3-605d-4d0f-8e60-1ce64d27e828.png':'/assets/catalog/curupira.webp',
 'images/49b3db80-4f81-4cc0-8624-5292f043b16e.png':'/assets/catalog/boitata.webp',
 'images/dcccce7d-7290-4ce9-8019-ecd2fab129ec.png':'/assets/catalog/cuca.webp',
 'images/ac5a3430-75d8-4adc-9bd1-264bae0e4319.png':'/assets/catalog/mula.webp',
};

export async function serveCatalogImage(path,res,readBlob=get,{head=false,width=null}={}){
 if(!/^images\/[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp)$/.test(path||''))throw Object.assign(new Error('Imagem não encontrada.'),{status:404});
 if(width!==null&&!['320','640','960','1280'].includes(String(width)))throw Object.assign(new Error('Tamanho de imagem inválido.'),{status:400});
 if(catalogCopies[path]){res.statusCode=307;res.setHeader('Location',catalogCopies[path]);res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400');res.end();return;}
 let blob;
 try{blob=await readBlob(path,{access:'private'});}
 catch(error){
  // Keep storage credentials and signed URLs out of operational logs.
  const message=String(error.message||'').replace(/https?:\/\/\S+/g,'[url]').replace(/(?:vercel_blob_rw_|Bearer )[\S]+/g,'[credential]').replace(/eyJ[A-Za-z0-9_.-]+/g,'[token]');
  console.error('Catalog image storage failure',message.slice(0,400));
  throw error;
 }
 if(!blob?.stream)throw Object.assign(new Error('Imagem não encontrada.'),{status:404});
 res.setHeader('Content-Type',width?'image/webp':blob.blob.contentType);
 res.setHeader('Cache-Control','public, max-age=86400, s-maxage=86400');
 if(head){await blob.stream.cancel();res.end();return;}
 if(width){
  const bytes=Buffer.from(await new Response(blob.stream).arrayBuffer());
  const image=await sharp(bytes,{limitInputPixels:30_000_000,failOn:'error'}).rotate().resize({width:Number(width),withoutEnlargement:true}).webp({quality:82,effort:4}).toBuffer();
  res.end(image);return;
 }
 await pipeline(Readable.fromWeb(blob.stream),res);
}
