import {localizedEbook} from '../../lib/localized-ebook.mjs';
import {publicEbook,readEbook,serveEbook} from '../../server/ebook.mjs';
import {ebookPreviewHtml,isEbookPreviewBot} from '../../server/ebook-preview.mjs';
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Vary','User-Agent');
 if(req.method!=='GET'){res.statusCode=405;return res.end('Método não permitido.');}
 try{
  const lang=req.query?.lang;
  const preview=isEbookPreviewBot(req.headers['user-agent']);
  let ebook;
  if(preview || lang){
   ebook=publicEbook((await readEbook()).book);
   if(!ebook){res.statusCode=404;return res.end('Ebook não disponível.');}
   const edition=localizedEbook(ebook,lang);
   if(!preview && edition.file) return res.redirect(307,edition.file);
  }
  if(preview){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.setHeader('Cache-Control','private, no-store');
   return res.status(200).end(ebookPreviewHtml(ebook,lang));
  }
  return await serveEbook(res);
 }catch{res.statusCode=503;return res.end('Ebook temporariamente indisponível.');}
}
