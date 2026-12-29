import {localizedEbook} from '../lib/localized-ebook.mjs';
const ORIGIN='https://www.tiolira.com.br';

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({
 '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

export function isEbookPreviewBot(userAgent){
 return /facebookexternalhit|facebot|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|skypeuripreview|mastodon|applebot/i.test(String(userAgent||''));
}

export function ebookPreviewHtml(book,lang){
 const ebook=localizedEbook(book,lang);
 const title=ebook.subtitle?`${ebook.title} — ${ebook.subtitle}`:ebook.title;
 const description=ebook.title+(ebook.subtitle?': '+ebook.subtitle:'')+'. '+ebook.description;
 const url=ORIGIN+ebook.url;
 const cover=new URL(ebook.cover,ORIGIN).href;
 const tags={title,description,url,cover};
 const encoded=Object.fromEntries(Object.entries(tags).map(([key,value])=>[key,escapeHtml(value)]));
 return `<!doctype html>
<html lang="${ebook.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${encoded.title} | Tio Lira</title><meta name="description" content="${encoded.description}"><link rel="canonical" href="${encoded.url}">
<meta property="og:type" content="website"><meta property="og:locale" content="${ebook.locale}"><meta property="og:site_name" content="Tio Lira">
<meta property="og:url" content="${encoded.url}"><meta property="og:title" content="${encoded.title}"><meta property="og:description" content="${encoded.description}">
<meta property="og:image" content="${encoded.cover}"><meta property="og:image:alt" content="${escapeHtml(ebook.alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${encoded.title}"><meta name="twitter:description" content="${encoded.description}"><meta name="twitter:image" content="${encoded.cover}">
</head><body><main><img src="${encoded.cover}" alt="${escapeHtml(ebook.alt)}"><h1>${escapeHtml(ebook.title)}</h1><p>${escapeHtml(ebook.subtitle)}</p><a href="${encoded.url}">${ebook.open}</a></main></body></html>`;
}
