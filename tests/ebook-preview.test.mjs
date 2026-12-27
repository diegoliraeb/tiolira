import test from 'node:test';
import assert from 'node:assert/strict';
import {ebookPreviewHtml,isEbookPreviewBot} from '../server/ebook-preview.mjs';

test('social preview is limited to sharing crawlers',()=>{
 assert.equal(isEbookPreviewBot('WhatsApp/2.26'),true);
 assert.equal(isEbookPreviewBot('facebookexternalhit/1.1'),true);
 assert.equal(isEbookPreviewBot('Mozilla/5.0 Safari/605.1.15'),false);
});

test('ebook preview uses its own title, description and cover',()=>{
 const html=ebookPreviewHtml({title:'Ebook Click Sanctis',subtitle:'Histórias de fé',cover:'/assets/ebook-click-sanctis.jpg'});
 assert.match(html,/<meta property="og:title" content="Ebook Click Sanctis — Histórias de fé">/);
 assert.match(html,/<meta property="og:description" content="Ebook Click Sanctis: Histórias de fé. Conheça as histórias por trás dos santos da coleção Tio Lira.">/);
 assert.match(html,/<meta property="og:image" content="https:\/\/www\.tiolira\.com\.br\/assets\/ebook-click-sanctis\.jpg">/);
 assert.match(html,/<meta name="twitter:card" content="summary_large_image">/);
});

test('editable metadata is escaped before appearing in HTML',()=>{
 const html=ebookPreviewHtml({title:'Fé & <História>',subtitle:'"Obras"',cover:'/api/media?path=images%2Fcover.jpg'});
 assert.match(html,/Fé &amp; &lt;História&gt;/);
 assert.match(html,/&quot;Obras&quot;/);
 assert.match(html,/images%2Fcover\.jpg/);
 assert.doesNotMatch(html,/<História>/);
});
