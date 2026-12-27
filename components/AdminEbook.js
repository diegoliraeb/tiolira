'use client';
import {useEffect,useState} from 'react';
import {uploadPresigned} from '@vercel/blob/client';
import Link from 'next/link';
import './AdminEbook.css';

const imageExtension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
export default function AdminEbook(){
 const [book,setBook]=useState(null),[revision,setRevision]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[progress,setProgress]=useState(0);
 useEffect(()=>{fetch('/api/admin/ebook').then(async r=>{const value=await r.json();if(!r.ok)throw Error(value.error);setBook(value.book);setRevision(value.revision)}).catch(e=>setMessage(e.message));},[]);
 function change(key,value){setBook(b=>({...b,[key]:value}));setMessage('');}
 async function upload(file,kind){
  if(!file)return;
  if(kind==='pdf'&&(file.type!=='application/pdf'||file.size>100_000_000)){setMessage('Escolha um PDF de até 100 MB.');return;}
  if(kind==='cover'&&(!imageExtension[file.type]||file.size>10_000_000)){setMessage('Escolha uma capa JPG, PNG ou WEBP de até 10 MB.');return;}
  setBusy(true);setProgress(0);setMessage('');
  try{
   const path=kind==='pdf'?`models/${crypto.randomUUID()}.pdf`:`images/${crypto.randomUUID()}.${imageExtension[file.type]}`;
   const result=await uploadPresigned(path,file,{access:'private',handleUploadUrl:'/api/blob-upload',multipart:file.size>5_000_000,onUploadProgress:e=>setProgress(e.percentage||0)});
   change(kind==='pdf'?'filePath':'coverPath',result.pathname);
   setMessage('Arquivo enviado. Clique em “Salvar alterações” para atualizar o site.');
  }catch(e){setMessage(e.message||'Não foi possível enviar o arquivo.')}finally{setBusy(false);}
 }
 async function save(event){
  event.preventDefault();setBusy(true);setMessage('');
  try{const response=await fetch('/api/admin/ebook',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({book,revision})});const value=await response.json();if(!response.ok)throw Error(value.error);setBook(value.book);setRevision(value.revision);setMessage('Ebook atualizado no site.');}
  catch(e){setMessage(e.message||'Não foi possível salvar.')}finally{setBusy(false)}
 }
 return <main className="ebook-admin"><Link href="/admin">← Voltar à administração</Link><header><span>GESTÃO DO ATELIÊ</span><h1>Ebook Click Sanctis</h1><p>Atualize o PDF, a capa e a tarja exibida na página inicial.</p></header>{!book?<p role="status">{message||'Carregando…'}</p>:<form onSubmit={save}><div className="ebook-admin-grid"><section className="ebook-admin-card"><label>Título<input required maxLength={120} value={book.title} onChange={e=>change('title',e.target.value)}/></label><label>Subtítulo<input maxLength={220} value={book.subtitle} onChange={e=>change('subtitle',e.target.value)}/></label><label>Arquivo PDF<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>upload(e.target.files?.[0],'pdf')}/></label><p className="ebook-admin-file">{book.filePath?'PDF pronto para publicação':'Nenhum PDF enviado'}</p><label>Capa da tarja<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>upload(e.target.files?.[0],'cover')}/></label><p className="ebook-admin-file">{book.coverPath?'Capa personalizada enviada':'Será usada a capa atual do Click Sanctis'}</p><label className="ebook-admin-check"><input type="checkbox" checked={book.published} disabled={busy||!book.filePath} onChange={e=>change('published',e.target.checked)}/>Mostrar a tarja no site</label>{busy&&<p role="status">Enviando ou salvando… {Math.round(progress)}%</p>}<button type="submit" disabled={busy}>Salvar alterações</button>{message&&<p role="status">{message}</p>}</section><aside className="ebook-admin-preview"><img src={book.coverPath?`/api/media?path=${encodeURIComponent(book.coverPath)}`:'/assets/ebook-click-sanctis.jpg'} alt="Capa do ebook"/><div><small>EBOOK · CLICK SANCTIS</small><h2>{book.title}</h2><p>{book.subtitle}</p>{book.published&&<a href="/api/ebook" target="_blank" rel="noopener noreferrer">Abrir ebook ↗</a>}</div></aside></div></form>}</main>;
}
