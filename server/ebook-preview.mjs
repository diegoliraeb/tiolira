const ORIGIN='https://www.tiolira.com.br';

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({
 '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

export function isEbookPreviewBot(userAgent){
 return /facebookexternalhit|facebot|whatsapp|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|skypeuripreview|mastodon|applebot/i.test(String(userAgent||''));
}

export function ebookPreviewHtml(ebook){
 const title=ebook.subtitle?`${ebook.title} — ${ebook.subtitle}`:ebook.title;
 const description=ebook.subtitle
  ?`${ebook.title}: ${ebook.subtitle}. Conheça as histórias por trás dos santos da coleção Tio Lira.`
  :`${ebook.title}. Conheça as histórias por trás dos santos da coleção Tio Lira.`;
 const url=`${ORIGIN}/api/ebook`;
 const cover=new URL(ebook.cover,ORIGIN).href;
 const tags={title,description,url,cover};
 const encoded=Object.fromEntries(Object.entries(tags).map(([key,value])=>[key,escapeHtml(value)]));
 return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${encoded.title} | Tio Lira</title><meta name="description" content="${encoded.description}"><link rel="canonical" href="${encoded.url}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Tio Lira">
<meta property="og:url" content="${encoded.url}"><meta property="og:title" content="${encoded.title}"><meta property="og:description" content="${encoded.description}">
<meta property="og:image" content="${encoded.cover}"><meta property="og:image:alt" content="Capa do ebook ${escapeHtml(ebook.title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${encoded.title}"><meta name="twitter:description" content="${encoded.description}"><meta name="twitter:image" content="${encoded.cover}">
</head><body><main><img src="${encoded.cover}" alt="Capa do ebook ${escapeHtml(ebook.title)}"><h1>${escapeHtml(ebook.title)}</h1><p>${escapeHtml(ebook.subtitle)}</p><a href="${encoded.url}">Abrir ebook em PDF</a></main></body></html>`;
}
