import {get} from '@vercel/blob';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {z} from 'zod';
import {readRecord,writeRecord,Conflict} from './store.mjs';

const filePath=z.string().regex(/^models\/[a-f0-9-]{36}\.pdf$/i);
const coverPath=z.string().regex(/^images\/[a-f0-9-]{36}\.(?:png|jpg|jpeg|webp)$/i);
const ebookSchema=z.object({
 title:z.string().trim().min(1).max(120),
 subtitle:z.string().trim().max(220),
 filePath:filePath.or(z.literal('/assets/ebook-click-sanctis.pdf')).or(z.literal('')),
 coverPath:coverPath.or(z.literal('')),
 published:z.boolean()
}).refine(book=>!book.published||Boolean(book.filePath),{message:'Envie um PDF antes de publicar.'});

const initial={title:'Ebook Click Sanctis',subtitle:'Histórias de fé',filePath:'/assets/ebook-click-sanctis.pdf',coverPath:'',published:true};
export async function readEbook(){const record=await readRecord('click-sanctis-ebook.json');return {book:record?.data||initial,revision:record?.etag||null};}
export async function saveEbook(input){
 const book=ebookSchema.parse(input.book),current=await readEbook();
 if(current.revision!==input.revision)throw new Conflict();
 return {book,revision:await writeRecord('click-sanctis-ebook.json',book,current.revision)};
}
export function publicEbook(book){return book.published&&book.filePath?{title:book.title,subtitle:book.subtitle,cover:book.coverPath?`/api/media?path=${encodeURIComponent(book.coverPath)}`:'/assets/ebook-click-sanctis.jpg',url:'/api/ebook'}:null;}
export async function serveEbook(res,readBlob=get){
 const {book}=await readEbook();
 if(!publicEbook(book)){res.statusCode=404;return res.end('Ebook não disponível.');}
 if(book.filePath==='/assets/ebook-click-sanctis.pdf'){
  res.statusCode=307;res.setHeader('Location',book.filePath);return res.end();
 }
 const blob=await readBlob(book.filePath,{access:'private'});
 if(!blob?.stream){res.statusCode=404;return res.end('Ebook não disponível.');}
 res.statusCode=200;
 res.setHeader('Content-Type','application/pdf');
 res.setHeader('Content-Disposition','inline; filename="Click-Sanctis-Historias-de-fe.pdf"');
 res.setHeader('Cache-Control','public, max-age=60');
 return pipeline(Readable.fromWeb(blob.stream),res);
}
