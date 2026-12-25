import {isViaSacra} from '../lib/via-sacra-release.mjs';
import SubscriberPurchaseBadge from './SubscriberPurchaseBadge';
import {homologationCopy,isHomologation} from '../lib/homologation.mjs';
import FreeArtworkRibbon from './FreeArtworkRibbon';
import CopyrightSeal from './CopyrightSeal';
import {freeArtworkLabel} from '../lib/free-artwork.mjs';
import Link from 'next/link';
import {localized,dictionaries} from '../lib/i18n';
import {productPath,seoCopy} from '../lib/seo.mjs';
import {isAvailable} from '../lib/product-order.mjs';
import CatalogImage from './CatalogImage';
import ViaSacraPrices from './ViaSacraPrices';
export default function CatalogProductGrid({products,lang}){const t=dictionaries[lang],copy=seoCopy[lang];return <div className="seo-product-grid">{products.map(raw=>{const p=localized(raw,lang);return <article className="product-card" key={p.id}><Link className="product-image" data-collection={p.collection} data-access={p.access} href={productPath(lang,p)} aria-label={p.name}><CatalogImage src={p.image} alt={p.name} width={640} height={640} sizes="(max-width: 700px) 45vw, 25vw" loading="lazy"/>{freeArtworkLabel(p,lang)?<FreeArtworkRibbon product={p} lang={lang}/>:isViaSacra(p)&&p.access==='paid'?<ViaSacraPrices lang={lang} compact/>:<span className={`badge ${!isAvailable(p)?'coming':''}`}>{!isAvailable(p)?t.soon:p.access==='paid'&&p.collection==='nfl-santas'&&lang==='en'?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(p.priceUsdCents/100):p.access==='paid'?new Intl.NumberFormat(lang==='pt'?'pt-BR':lang,{style:'currency',currency:'BRL'}).format(p.priceCents/100):t[p.access==='site'?'free':p.access]}</span>}{isHomologation(p)&&<span className="homologation-ribbon">{(homologationCopy[lang]||homologationCopy.pt).ribbon}</span>}</Link><div className="product-info"><h2><Link href={productPath(lang,p)}>{p.name}</Link></h2><SubscriberPurchaseBadge product={p} lang={lang}/><CopyrightSeal product={p} lang={lang}/>{p.size&&<p>{p.size}</p>}<Link className="text-link" href={productPath(lang,p)}>{copy.productDetails} →</Link></div></article>})}</div>}
