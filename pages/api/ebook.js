import {publicEbook,readEbook,serveEbook} from '../../server/ebook.mjs';
import {ebookPreviewHtml,isEbookPreviewBot} from '../../server/ebook-preview.mjs';
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Vary','User-Agent');
 if(req.method!=='GET'){res.statusCode=405;return res.end('Método não permitido.');}
 try{
  if(isEbookPreviewBot(req.headers['user-agent'])){
   const ebook=publicEbook((await readEbook()).book);
   if(!ebook){res.statusCode=404;return res.end('Ebook não disponível.');}
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.setHeader('Cache-Control','private, no-store');
   return res.status(200).end(ebookPreviewHtml(ebook));
  }
  return await serveEbook(res);
 }catch{res.statusCode=503;return res.end('Ebook temporariamente indisponível.');}
}
