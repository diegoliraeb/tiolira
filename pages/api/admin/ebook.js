import {requireAdmin,assertOrigin} from '../../../server/auth.mjs';
import {readJsonBody} from '../../../server/request-security.mjs';
import {readEbook,saveEbook} from '../../../server/ebook.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 try{
  await requireAdmin(req);
  if(req.method==='GET')return res.status(200).json(await readEbook());
  if(req.method==='PUT'){
   assertOrigin(req);
   return res.status(200).json(await saveEbook(await readJsonBody(req,4096)));
  }
  return res.status(405).json({error:'Método não permitido.'});
 }catch(error){return res.status(error.status||400).json({error:error.issues?.map(x=>x.message).join(' ')||error.message||'Não foi possível salvar.'});}
}
