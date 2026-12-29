import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localizedEbook} from '../lib/localized-ebook.mjs';
import {ebookPreviewHtml} from '../server/ebook-preview.mjs';

const book={title:'Ebook Click Sanctis',subtitle:'Histórias de fé',cover:'/custom.jpg',url:'/api/ebook'};
test('Portuguese retains the live book and invalid locales cannot set a file path',()=>{
 for(const lang of ['pt',undefined,'constructor','../fr',['es']]){
  const edition=localizedEbook(book,lang);
  assert.equal(edition.url,book.url);
  assert.equal(edition.title,book.title);
  assert.equal(edition.cover,book.cover);
  assert.equal(edition.file,undefined);
 }
});
for(const [lang,subtitle] of Object.entries({en:'Stories of Faith',es:'Historias de fe',fr:'Histoires de foi'})){
 test('localized book, files and sharing preview in '+lang,()=>{
  assert.equal(localizedEbook(null,lang),null);
  const edition=localizedEbook(book,lang);
  assert.equal(edition.subtitle,subtitle);
  assert.equal(edition.url,'/api/ebook?lang='+lang);
  assert.equal(readFileSync(new URL('../public'+edition.file,import.meta.url)).toString('ascii',0,5),'%PDF-');
  assert.equal(readFileSync(new URL('../public'+edition.cover,import.meta.url)).readUInt16BE(0),0xffd8);
  const html=ebookPreviewHtml(book,lang);
  for(const text of ['lang="'+lang+'"',edition.subtitle,edition.url,edition.cover]) assert.ok(html.includes(text));
  assert.ok(!html.includes('Histórias de fé'));
 });
}
