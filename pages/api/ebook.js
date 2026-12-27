import {serveEbook} from '../../server/ebook.mjs';
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.statusCode=405;return res.end('Método não permitido.');}
 try{return await serveEbook(res);}catch{res.statusCode=503;return res.end('Ebook temporariamente indisponível.');}
}
