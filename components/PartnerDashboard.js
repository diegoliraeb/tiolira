'use client';
import SubscriberPurchaseBadge from './SubscriberPurchaseBadge';
import {homologationCopy,isHomologation} from '../lib/homologation.mjs';
import {subscriberPurchaseCopy} from '../lib/subscriber-purchase.mjs';
import {subscriberCopy,isSubscriptionProduct} from '../lib/subscriber-access.mjs';
import MakerSubscription from './MakerSubscription';
import LicenseAnnouncement,{LicenseAnnouncementNotice} from './LicenseAnnouncement';
import PartnerLibrary from './PartnerLibrary';
import {clubInterfaceCopy} from '../lib/club-interface-copy.mjs';
import {commercialScopeCopy,makerCopy} from '../lib/maker-license.mjs';
import NatalPromotion from './NatalPromotion';
import {natalActive} from '../lib/natal-promotion.mjs';
import FreeArtworkRibbon from './FreeArtworkRibbon';
import PrintProfiles from './PrintProfiles';
import PrintEstimate from './PrintEstimate';
import ArtworkCalculator from './ArtworkCalculator';
import {calculatorCopy} from '../lib/artwork-calculator-copy.mjs';
import FamilyPromotion from './FamilyPromotion';
import {FAMILY_COLLECTION_ID} from '../lib/family-discount.mjs';
import {trackActivity} from '../lib/track-activity';
import PartnerFeedback from './PartnerFeedback';
import PartnerPrintRewards from './PartnerPrintRewards';
import {feedbackCopy,feedbackLink} from '../lib/feedback-copy.mjs';
import {courtesyCopy} from '../lib/courtesy-copy.mjs';
import '../app/collection-access.css';
import {shopText} from '../lib/shop-fr.mjs';
import {useEffect,useRef,useState} from 'react';
import PartnerProfile from './PartnerProfile';
import PartnerInstagramPromotion from './PartnerInstagramPromotion';
import {formatMoney,internationalBuyer} from '../lib/international-pricing.mjs';
import PartnerShop from './PartnerShop';
import usePartnerCart from './usePartnerCart';
import {cartSelection,collectionOffers,addCartOffer} from '../lib/cart-lines.mjs';
import {localized as localize} from '../lib/i18n';
import {partnerCopy} from '../lib/partner-copy.mjs';
import {partnerRoute} from '../lib/partner-navigation.mjs';

function MenuIcon({kind}){
 const paths={calculator:'M5 2h14v20H5z M8 5h8v4H8z M8 13h1 M15 13h1 M8 17h1 M15 17h1',home:'M3 10l9-7 9 7v11H3z M9 21v-8h6v8',cart:'M3 3h2l3 12h11l3-9H6 M9 20h.01 M18 20h.01',orders:'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',files:'M3 7h7l2 2h9v12H3z M12 11v7 M9 15l3 3 3-3',profile:'M20 21v-2a7 7 0 0 0-14 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',collections:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',coupons:'M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M15 7v12',licenses:'M6 3h9l4 4v14H6z M14 3v5h5 M9 14l2 2 4-4'};
 return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>;
}
export default function PartnerDashboard({lang,t,member,subscription,collections,applyDashboard,downloads,coupons,licenses,collectionLicenses,setLicenses,logout,busy}){
 const mc=makerCopy[lang]||makerCopy.pt,ui=clubInterfaceCopy(lang);
 const costCopy=calculatorCopy(lang);
 const [mobileMenuOpen,setMobileMenuOpen]=useState(false);
 const mobileMenuButton=useRef(null);
 const menuCopy=({pt:{open:'Abrir menu',close:'Fechar menu',label:'Menu',closeLabel:'Fechar'},en:{open:'Open menu',close:'Close menu',label:'Menu',closeLabel:'Close'},es:{open:'Abrir menú',close:'Cerrar menú',label:'Menú',closeLabel:'Cerrar'},fr:{open:'Ouvrir le menu',close:'Fermer le menu',label:'Menu',closeLabel:'Fermer'}})[lang]||{open:'Abrir menu',close:'Fechar menu',label:'Menu',closeLabel:'Fechar'};
 const [costProduct,setCostProduct]=useState(null);
 const [feedbackUnread,setFeedbackUnread]=useState(0);
 useEffect(()=>{fetch('/api/club/feedback').then(r=>r.ok?r.json():null).then(d=>d&&setFeedbackUnread(d.threads.filter(t=>t.unread).length)).catch(()=>{});},[]);
 const copy=partnerCopy(lang),money=(cents,currency=internationalBuyer(member)?'USD':'BRL')=>formatMoney(cents,currency,lang);
 const [motion,setMotion]=useState(false);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setMotion(!media.matches);change();media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
 const cartState=usePartnerCart(member.id,lang);
 const cartSummary=cartSelection(cartState.data,cartState.cart);
 const cartCount=cartSummary.lines.reduce((n,item)=>n+(item.quantity||1),0);
 const currentPurchase=cartState.data?.orders.find(o=>o.id===cartState.activeOrderId);
 const showingPurchase=!cartCount&&currentPurchase;
 const shortcutTotal=showingPurchase?currentPurchase.totalCents:cartState.couponQuote?.totalCents??cartSummary.total;
 const [selected,setSelected]=useState(null),[issuing,setIssuing]=useState(false),[message,setMessage]=useState(''),[copyMessage,setCopyMessage]=useState('');
 const [requestedProductId,setRequestedProductId]=useState(null),[returnToCart,setReturnToCart]=useState(false);
 const [section,setSection]=useState('inicio'),[collection,setCollection]=useState('all');
 const dialog=useRef(null),content=useRef(null),locale={pt:'pt-BR',en:'en-US',es:'es-ES',fr:'fr-FR'}[lang];
 const localized=item=>localize(item,lang);
 const items=downloads.map(localized),groups=collections.map(localized),eligible=items.filter(item=>item.canLicense&&!collectionLicenses.some(l=>l.collectionId===item.collection&&l.productIds?.includes(item.id))&&!licenses.some(l=>l.productId===item.id&&l.status!=='suspended')),license=collectionLicenses.find(l=>l.collectionId===selected?.collection&&l.productIds?.includes(selected?.id))||licenses.find(l=>l.productId===selected?.id&&l.status!=='suspended');
 const detailSummary=selected?(selected.summary?.trim()||selected.description?.split(/\n\s*\n/)[0]||'').replace(/\s+/g,' ').trim():'';
 const shortSummary=detailSummary.length>240?detailSummary.slice(0,237).replace(/\s+\S*$/,'')+'…':detailSummary;
 const bundle=collectionOffers(cartState.data).find(c=>c.id===collection&&!c.owned);
 const currentCollectionLicense=collectionLicenses.find(l=>l.collectionId===collection);
 const currentCollection=groups.find(c=>c.id===collection);
 useEffect(()=>{if(selected)trackActivity({type:'product',productId:selected.id,lang});},[selected?.id,lang]);
 useEffect(()=>{if(selected){setMessage('');setCopyMessage('');dialog.current.showModal();}},[selected]);
 useEffect(()=>{
  const read=()=>{
   setMobileMenuOpen(false);
   const detail=/^#obra=([a-z0-9][a-z0-9-]{0,99})$/.exec(window.location.hash);
   if(detail){const item=items.find(p=>p.id===detail[1]);if(item){setSelected(item);setCollection(item.collection);setSection('colecoes');return;}}
   const purchase=/^#comprar=(gameday-santa-[a-z0-9-]+)$/.exec(window.location.hash);
   if(purchase){
    setRequestedProductId(purchase[1]);cartState.setActiveOrderId(null);cartState.setShopView('cart');setSection('compras');
    window.history.replaceState(null,'','#compras');return;
   }
   const route=partnerRoute(window.location.hash,window.location.search);setSection(route.section);setCollection(route.collection);};
  read();window.addEventListener('hashchange',read);window.addEventListener('popstate',read);return()=>{window.removeEventListener('hashchange',read);window.removeEventListener('popstate',read)};
 },[]);
 function navigate(next,id='all'){
  if(mobileMenuOpen&&window.innerWidth<=600)mobileMenuButton.current?.focus({preventScroll:true});
  setMobileMenuOpen(false);
  setSection(next);setCollection(id);setCopyMessage('');setMessage('');
  const hash=next==='colecoes'&&id!=='all'?`colecao=${encodeURIComponent(id)}`:next;
  window.history.pushState(null,'',`#${hash}`);
  requestAnimationFrame(()=>{const top=content.current?.getBoundingClientRect().top;if(top<0||innerWidth<=600)content.current?.scrollIntoView({block:'start',behavior:'smooth'});});
 }
 function openShop(view){cartState.setShopView(view);navigate('compras');}
 function openCart(){if(cartCount)cartState.setActiveOrderId(null);cartState.setShopView('cart');navigate('compras');requestAnimationFrame(()=>document.getElementById('partner-cart')?.scrollIntoView({block:'start',behavior:'smooth'}));}
 function editBilling(){setReturnToCart(true);navigate('cadastro');requestAnimationFrame(()=>document.getElementById('partner-billing-document')?.focus());}
 function saveProfile(data){applyDashboard(data);if(returnToCart){setReturnToCart(false);openCart();}}
 function buy(item){cartState.setActiveOrderId(null);cartState.setShopView('cart');setRequestedProductId(item.id);if(dialog.current?.open)dialog.current.close();navigate('compras');}
 function buyCollection(item){cartState.setCart(addCartOffer(cartState.cart,item));cartState.setRequestId(crypto.randomUUID());cartState.setActiveOrderId(null);setRequestedProductId(null);cartState.setShopView('cart');navigate('compras');}
 async function copyCode(code){try{await navigator.clipboard.writeText(code);setCopyMessage(t.clubCopied)}catch{setCopyMessage(t.clubCopyError)}}
 async function generate(){if(selected.licenseSource==='annual'){dialog.current?.close();navigate('assinatura');return;}setIssuing(true);setMessage('');try{const r=await fetch('/api/club/licenses',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:selected.id})}),result=await r.json();if(!r.ok)throw Error(result.error||t.clubError);setLicenses(current=>[...current.filter(l=>l.productId!==result.license.productId),result.license]);}catch(e){setMessage(e.message)}finally{setIssuing(false)}}
 const date=value=>new Date(value).toLocaleDateString(locale,{timeZone:'America/Maceio'});
 function receipt(item){return <div className="partner-license-receipt"><p className="eyebrow">{item.kind==='collection'?t.partnerCollectionLicense:t.clubLicenseCode}</p>{item.collectionName&&<h3>{localize({id:item.collectionId,name:item.collectionName},lang).name}</h3>}<code>{item.code}</code><p>{t.clubLicensePartner}: <strong>{item.partnerName}</strong></p><p>{t.clubLicenseIssued} {date(item.issuedAt)}</p>{item.source==='purchase'&&<p className="notice">{item.status==='active'?shopText(lang,"Licença de venda ativa · emitida automaticamente após a compra"):shopText(lang,"Licença suspensa · compra estornada ou cancelada")}</p>}<p>{['courtesy','print-reward'].includes(item.source)?item.terms:item.source==='purchase'?shopText(lang,item.terms):item.kind==='collection'?item.terms:t.clubLicenseTerms}</p>{item.productTerms&&<p>{item.productTerms}</p>}{item.source==='courtesy'&&<p className="notice">{courtesyCopy(lang).license}</p>}{item.source==='print-reward'&&<p className="notice">Modelo recebido na promoção Imprima, fotografe e ganhe.</p>}{['purchase','courtesy','print-reward'].includes(item.source)&&item.status==='active'&&<a className="button primary" href={`/api/club/licenses/download?code=${encodeURIComponent(item.code)}`}>{shopText(lang,"Baixar licença de venda (PDF)")}</a>}<button className="button outline" onClick={()=>copyCode(item.code)}>{t.clubCopy}</button><LicenseAnnouncement license={item} lang={lang}/></div>}

 const blackFridayCampaigns=(cartState.data?.natalCampaign?.campaigns||[cartState.data?.natalCampaign]).filter(c=>c&&c.active!==false&&!c.used&&natalActive(Date.now(),c.collectionId||'natal-brasileiro'));
 return <section className="partner-workspace partner-movement" data-section={section} data-motion={motion?'on':'off'}>
 <aside className="partner-sidebar" data-menu-open={mobileMenuOpen} onKeyDown={e=>{if(e.key==='Escape'&&mobileMenuOpen){setMobileMenuOpen(false);mobileMenuButton.current?.focus({preventScroll:true});}}}>
  <div className="partner-wordmark"><span>{copy.space}</span><h2>{shopText(lang,"Clube")}<br/>Tio <em>Lira.</em></h2></div>
  <div className="partner-sidebar-header"><div className="partner-identity"><span className="partner-avatar" aria-hidden="true">{member.name?.charAt(0).toUpperCase()}</span><div><strong>{member.name}</strong><small>{t.clubArea}</small></div></div><button ref={mobileMenuButton} type="button" className="partner-mobile-menu-toggle" aria-label={mobileMenuOpen?menuCopy.close:menuCopy.open} aria-expanded={mobileMenuOpen} aria-controls="partner-menu-navigation" onClick={()=>setMobileMenuOpen(open=>!open)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={mobileMenuOpen?'M6 6l12 12M6 18L18 6':'M4 6h16M4 12h16M4 18h16'}/></svg><span>{mobileMenuOpen?menuCopy.closeLabel:menuCopy.label}</span></button><button type="button" className="partner-mobile-cart" onClick={openCart} aria-label={shopText(lang,"Abrir carrinho: {0} {1}, {2}",cartCount,cartCount===1?copy.item:copy.items,money(shortcutTotal,showingPurchase?(currentPurchase.currency||'BRL'):(cartState.data?.currency||'BRL')))}><MenuIcon kind="cart"/><span aria-hidden="true">{cartCount}</span></button></div>
  <nav id="partner-menu-navigation" aria-label={t.clubArea} className="partner-side-nav"><button aria-current={section==='assinatura'?'page':undefined} onClick={()=>navigate('assinatura')}><MenuIcon kind="licenses"/><span>{ui.manage}</span></button>
   <button aria-current={section==='inicio'?'page':undefined} onClick={()=>navigate('inicio')}><MenuIcon kind="home"/><span>{copy.home}</span></button>
   <button aria-current={section==='colecoes'?'page':undefined} onClick={()=>navigate('colecoes')}><MenuIcon kind="collections"/><span>{t.collections}</span></button>
   <button aria-current={section==='compras'&&['catalog','cart'].includes(cartState.shopView)?'page':undefined} onClick={()=>openShop('catalog')}><MenuIcon kind="cart"/><span>{copy.shop}</span>{cartCount>0&&<small className="partner-nav-count">{cartCount}</small>}</button>
   <button aria-current={section==='compras'&&cartState.shopView==='orders'?'page':undefined} onClick={()=>openShop('orders')}><MenuIcon kind="orders"/><span>{copy.orders}</span></button>
   <button aria-current={section==='compras'&&cartState.shopView==='files'?'page':undefined} onClick={()=>openShop('files')}><MenuIcon kind="files"/><span>{copy.files}</span></button>
   <button aria-current={section==='licencas'?'page':undefined} onClick={()=>navigate('licencas')}><MenuIcon kind="licenses"/><span>{t.partnerMyLicenses}</span><small>{licenses.length+collectionLicenses.length}</small></button>
   <button aria-current={section==='calculadora'?'page':undefined} onClick={()=>navigate('calculadora')}><MenuIcon kind="calculator"/><span>{costCopy.nav}</span></button>
   <button aria-current={section==='fichas'?'page':undefined} onClick={()=>navigate('fichas')}><MenuIcon kind="files"/><span>{costCopy.sheets}</span></button>
   {groups.some(c=>c.printRewardEligible)&&<button aria-current={section==='fotos'?'page':undefined} onClick={()=>navigate('fotos')}><MenuIcon kind="files"/><span>Imprima e ganhe</span></button>}
   <button aria-current={section==='promocao'?'page':undefined} onClick={()=>navigate('promocao')}><MenuIcon kind="coupons"/><span>Promoção de Natal</span></button>
   <button aria-current={section==='cupons'?'page':undefined} onClick={()=>navigate('cupons')}><MenuIcon kind="coupons"/><span>{t.clubCoupons}</span></button>
   <button aria-current={section==='contato'?'page':undefined} onClick={()=>navigate('contato')}><MenuIcon kind="orders"/><span>{feedbackCopy(lang).area}</span>{feedbackUnread>0&&<small>{feedbackUnread}</small>}</button>
   <button aria-current={section==='cadastro'?'page':undefined} onClick={()=>navigate('cadastro')}><MenuIcon kind="profile"/><span>{t.partnerProfile}</span></button>
  </nav>
  <div className="partner-sidebar-note"><span aria-hidden="true">✳</span><p>{copy.note}</p><a href={`/${lang}#lojas`}>{copy.network} ↗</a></div>
  <button className="partner-signout" onClick={logout} disabled={busy}>{t.clubLogout} <span aria-hidden="true">↗</span></button>
 </aside>
 <div className="partner-content" ref={content}>
 <div className="partner-breadcrumb"><span>{shopText(lang,"CLUBE TIO LIRA")} <b>/</b> {({assinatura:mc.title,fotos:'Imprima, fotografe e ganhe',promocao:'Promoção de Natal',calculadora:costCopy.nav,fichas:costCopy.sheets,contato:feedbackCopy(lang).area,inicio:copy.home,colecoes:t.collections,compras:cartState.shopView==='orders'?copy.orders:cartState.shopView==='files'?copy.files:copy.shop,cadastro:t.partnerProfile,cupons:t.clubCoupons,licencas:t.partnerMyLicenses})[section]}</span><button className="partner-motion-toggle" aria-pressed={!motion} onClick={()=>setMotion(!motion)}>{motion?'Ⅱ':'▷'} {motion?copy.pause:copy.play}</button></div>
 {section==='inicio'&&blackFridayCampaigns.length>0&&<details className="club-black-friday"><summary><strong>BLACK FRIDAY</strong><span>{({pt:'Ver ofertas',en:'View offers',es:'Ver ofertas',fr:'Voir les offres'})[lang]||'Ver ofertas'} <span aria-hidden="true">＋</span></span></summary><div className="club-black-friday-offers">{blackFridayCampaigns.map(campaign=><NatalPromotion compact key={campaign.id} lang={lang} state={campaign} collectionId={campaign.collectionId||'natal-brasileiro'} allOwned={!cartState.data.products.some(p=>p.collection===(campaign.collectionId||'natal-brasileiro')&&!p.owned)} onChoose={()=>navigate('colecoes',campaign.collectionId||'natal-brasileiro')} onResume={()=>{cartState.setActiveOrderId(campaign.pendingOrderId);openShop('cart');}}/>)}</div></details>}

 {section==='inicio'&&<details className="club-promotion-hub" aria-labelledby="club-promotions-title"><summary id="club-promotions-title">Promoções do Clube</summary><div className="club-promotion-grid">{groups.some(c=>c.printRewardEligible)&&<article className="print-reward-home"><p className="eyebrow">SUAS IMPRESSÕES VALEM NOVAS IDEIAS</p><h3>Imprima, fotografe<br/>e ganhe outra peça.</h3><p>Cinco fotos da peça montada sobre a impressora. Após a aprovação do Tio Lira, a próxima escolha é por nossa conta.</p><button className="button primary" onClick={()=>navigate('fotos')}>Ver coleções e enviar minhas fotos →</button></article>}<article className="club-promo-gift"><div className="club-promo-gift-heading"><div><p className="eyebrow">PRESENTE DE NATAL</p><h3>Ganhe um Noel<br/>do seu time.</h3></div><img src="/assets/promotions/noeis-quatro-times-v2.webp" alt="Noéis de Flamengo, São Paulo, Barcelona e Arsenal" width="1254" height="1254"/></div><p>Um modelo digital do Brasileirão ou da Champions. Confira as etapas para participar.</p><button className="button" onClick={()=>navigate('promocao')}>Ver promoção e meu progresso →</button><small>Até 30/11 · Um modelo por participante</small></article>
 </div></details>}

 <div className="partner-cart-topbar"><button type="button" className="partner-cart-shortcut" onClick={openCart} aria-label={showingPurchase?shopText(lang,"Acompanhar compra: {0}",money(shortcutTotal,showingPurchase?(currentPurchase.currency||'BRL'):(cartState.data?.currency||'BRL'))):shopText(lang,"Abrir carrinho: {0} {1}, {2}",cartCount,cartCount===1?copy.item:copy.items,money(shortcutTotal,showingPurchase?(currentPurchase.currency||'BRL'):(cartState.data?.currency||'BRL')))}><span className="partner-cart-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3h2l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg><span className="partner-cart-count">{cartCount}</span></span><span className="partner-cart-copy"><strong>{showingPurchase?copy.purchase:copy.cart}</strong><small>{showingPurchase?copy.orders:cartCount?`${cartCount} ${cartCount===1?copy.item:copy.items}`:copy.emptyCart}</small></span><span className="partner-cart-summary" role="status" aria-live="polite" aria-atomic="true"><span className="sr-only">{cartCount} {cartCount===1?copy.item:copy.items}: </span><strong>{cartState.data?money(shortcutTotal,showingPurchase?(currentPurchase.currency||'BRL'):(cartState.data?.currency||'BRL')):'—'}</strong></span><span className="partner-cart-arrow" aria-hidden="true">↗</span></button></div>
 {cartState.recoveryMessage&&<p className="notice" role="status">{cartState.recoveryMessage}</p>}
 {section==='assinatura'&&<MakerSubscription lang={lang} onRefresh={async()=>{const r=await fetch('/api/club/me');if(r.ok)applyDashboard(await r.json());}}/>}

 {section==='promocao'&&<PartnerInstagramPromotion member={member} lang={lang} onRedeem={async()=>{const r=await fetch('/api/club/me');if(r.ok)applyDashboard(await r.json());await cartState.load();}}/>}
 {section==='inicio'&&<PartnerLibrary mode="home" lang={lang} items={items} groups={groups} licenses={licenses} orders={cartState.data?.orders||[]} onCollection={id=>navigate('colecoes',id)} onSelect={setSelected} onOrders={()=>openShop('orders')} onCalculate={id=>{setCostProduct(id);navigate('calculadora')}}/>}
 {section==='compras'&&cartState.shopView==='files'&&<PartnerLibrary mode="files" lang={lang} items={items} groups={groups} licenses={licenses} orders={cartState.data?.orders||[]} onCollection={id=>navigate('colecoes',id)} onSelect={setSelected} onOrders={()=>openShop('orders')} onCalculate={id=>{setCostProduct(id);navigate('calculadora')}}/>}
 {section==='compras'&&cartState.shopView!=='files'&&<PartnerShop lang={lang} cartState={cartState} member={member} collectionGroups={groups} onEditProfile={editBilling} requestedProductId={requestedProductId} onProductConsumed={()=>setRequestedProductId(null)} onRefresh={async()=>{const r=await fetch('/api/club/me');if(r.ok)applyDashboard(await r.json());}}/>}
 {['calculadora','fichas'].includes(section)&&<ArtworkCalculator lang={lang} products={items} collections={groups} view={section} onNavigate={navigate} requestedProductId={costProduct} onProductConsumed={()=>setCostProduct(null)}/>}
 {section==='fotos'&&<PartnerPrintRewards onRefresh={async()=>{const r=await fetch('/api/club/me');if(r.ok)applyDashboard(await r.json());await cartState.load();}}/>}
 {section==='contato'&&<PartnerFeedback lang={lang} onUnread={setFeedbackUnread}/>}
 {section==='cadastro'&&<PartnerProfile lang={lang} t={t} member={member} onSave={saveProfile}/>}
 {section==='colecoes'&&<><PartnerLibrary key={collection} mode="collections" collection={collection} lang={lang} items={items} groups={groups} licenses={licenses} orders={cartState.data?.orders||[]} onCollection={id=>navigate('colecoes',id)} onSelect={setSelected} onOrders={()=>openShop('orders')} onCalculate={id=>{setCostProduct(id);navigate('calculadora')}}/>{bundle&&<div className="partner-compact-bundle"><div><strong>{currentCollection?.name}</strong><p>{bundle.productIds.length} {t.works.toLowerCase()} · {money(bundle.priceCents)}</p></div><button className="button primary" onClick={()=>buyCollection(bundle)}>{shopText(lang,"Levar coleção completa")}</button></div>}</>}
 {section==='cupons'&&<section className="club-library" aria-labelledby="partner-coupons-title"><header className="partner-panel-heading"><p className="eyebrow">{t.clubArea}</p><h2 id="partner-coupons-title">{t.clubCoupons}</h2><p>{t.clubCouponsIntro}</p></header>{coupons.length?<div className="partner-coupon-grid">{coupons.map(c=><article className="partner-coupon" key={c.id}><p className="eyebrow">{c.supplier}</p><h3>{c.description}</h3><code>{c.code}</code>{c.expiresAt&&<p>{t.clubCouponExpires} {date(c.expiresAt)}</p>}<div className="partner-actions"><button className="button outline" onClick={()=>copyCode(c.code)}>{t.clubCopy}</button><a className="button primary" href={c.url} target="_blank" rel="noreferrer">{t.clubCouponStore} ↗</a></div></article>)}</div>:<div className="partner-empty"><MenuIcon kind="coupons"/><h3>{t.partnerCouponsSoon}</h3><p>{t.clubNoCoupons}</p></div>}</section>}
 {section==='licencas'&&<section className="club-library" aria-labelledby="partner-licenses-title"><header className="partner-panel-heading"><p className="eyebrow">{t.clubArea}</p><h2 id="partner-licenses-title">{t.partnerMyLicenses}</h2><p>{t.partnerLicensesIntro}</p></header><LicenseAnnouncementNotice lang={lang}/>{subscription?.active&&<div className="partner-license-receipt"><p><strong>{mc.title}</strong></p><LicenseAnnouncement annual lang={lang}/><a className="text-link" href="/api/club/maker-subscription/license">{mc.pdf}</a></div>}{collectionLicenses.length>0&&<><p className="notice">{t.partnerAutomaticLicenses}</p>{collectionLicenses.map(item=><details className="partner-saved-license" key={item.code}><summary>{localize({id:item.collectionId,name:item.collectionName},lang).name} <span className="partner-license-tag">{t.partnerCollectionLicense}</span></summary>{receipt(item)}</details>)}</>}{licenses.length?licenses.map(item=><details className="partner-saved-license" key={item.code}><summary>{localize({id:item.productId,name:item.productName},lang).name}</summary>{receipt(item)}</details>):!collectionLicenses.length?<div className="partner-empty"><MenuIcon kind="licenses"/><h3>{t.partnerNoIssuedLicenses}</h3><p>{t.clubLicensesIntro}</p></div>:null}{eligible.length>0&&<><h3>{t.clubLicenses}</h3><div className="partner-license-list">{eligible.map(item=><button className="partner-license-choice" key={item.id} onClick={()=>setSelected(item)}><img src={item.image} alt=""/><span><strong>{item.name}</strong><small>{t.clubLicenseView} →</small></span></button>)}</div></>}</section>}
 {copyMessage&&!selected&&<p role="status" className="status-message">{copyMessage}</p>}
 </div>
 <dialog ref={dialog} className="admin-editor partner-piece-dialog" aria-labelledby="partner-piece-title" onClose={()=>setSelected(null)}><button className="close-dialog" aria-label={t.close} onClick={()=>dialog.current.close()}>×</button>{selected&&<><div className="partner-piece-summary"><img className="partner-dialog-image" src={selected.image} alt=""/><div className="partner-piece-copy"><h2 id="partner-piece-title">{selected.name}</h2>{shortSummary&&<p className="partner-piece-description">{shortSummary}</p>}{isHomologation(selected)&&<div className="notice" role="note"><strong>{(homologationCopy[lang]||homologationCopy.pt).badge}</strong><p>{(homologationCopy[lang]||homologationCopy.pt).warning}</p></div>}<SubscriberPurchaseBadge product={selected} lang={lang} owned={Boolean(selected.downloadUrl)}/>{selected.subscriberPurchaseOnly&&<p className="notice">{subscriberPurchaseCopy[lang].description}</p>}{isSubscriptionProduct(selected)&&selected.commercialPolicy!=='noncommercial'&&<p className="notice">{selected.downloadUrl?subscriberCopy[lang].description:subscriberCopy[lang].locked}</p>}{selected.commercialPolicy==='annual'&&<div className="notice"><p>{mc.title} · {mc.price}</p><button className="button outline" onClick={()=>{dialog.current.close();navigate('assinatura')}}>{mc.manage}</button></div>}{selected.commercialPolicy==='noncommercial'&&<div className="notice"><p>{mc.personal}</p>{isSubscriptionProduct(selected)&&!selected.downloadUrl&&<button className="button outline" onClick={()=>{dialog.current.close();navigate('assinatura')}}>{mc.manage}</button>}</div>}<PrintEstimate estimate={selected.printEstimate} lang={lang}/>{selected.complimentary&&<p className="partner-courtesy-tag">{courtesyCopy(lang).badge}</p>}{selected.access==='paid'&&!selected.downloadUrl&&<><p className="shop-price">{money(selected.priceCents)}</p>{selected.canPurchase?<button className="button primary" onClick={()=>buy(selected)}>{shopText(lang,"Adicionar ao carrinho")}</button>:<p className="notice">{selected.subscriberPurchaseOnly?subscriberPurchaseCopy[lang].locked:shopText(lang,"Esta peça ainda não está disponível para compra.")}{selected.subscriberPurchaseOnly&&<button className="button outline" onClick={()=>{dialog.current.close();navigate('assinatura')}}>{subscriberPurchaseCopy[lang].action}</button>}</p>}</>}{selected.downloadUrl&&!selected.printProfiles?.length&&<a className="button primary" href={selected.downloadUrl} target={selected.downloadUrl.startsWith('https:')?'_blank':undefined} rel="noreferrer">{selected.access==='maker'?t.makerDownload:selected.access==='paid'?shopText(lang,"Baixar arquivo"):t.download} ↓</a>}</div></div><PrintProfiles profiles={selected.printProfiles} lang={lang} paid={selected.access==='paid'&&!selected.complimentary} makerUrl={selected.access==='maker'&&selected.printProfiles?.length?selected.url:''} productId={selected.id}/>{selected.access==='paid'&&selected.canPurchase&&<p className="partner-piece-included">{shopText(lang,"Arquivo digital + licença para vender a peça impressa.")}</p>}<div className="feedback-actions">{selected.access==='paid'&&selected.downloadUrl&&licenses.some(l=>l.productId===selected.id&&l.source==='purchase'&&l.status==='active')&&<a className="button outline" href={feedbackLink(lang,selected.id,'review')} onClick={()=>dialog.current.close()}>{feedbackCopy(lang).review} ★</a>}<a className="button outline" href={feedbackLink(lang,selected.id)} onClick={()=>dialog.current.close()}>{feedbackCopy(lang).contact}</a></div><button className="button outline" onClick={()=>{setCostProduct(selected.id);dialog.current.close();navigate('calculadora');}}>{costCopy.nav} ↗</button>{selected.canLicense&&<div className="club-library"><h3>{license?t.partnerMyLicenses:t.clubLicenses}</h3>{license?receipt(license):<><p>{selected.licenseSource==='annual'?commercialScopeCopy[lang]:t.clubLicenseTerms}</p><button className="button outline" disabled={issuing} onClick={generate}>{issuing?t.clubWait:t.clubLicenseGenerate}</button></>}</div>}{message&&<p role="alert" className="status-message">{message}</p>}{copyMessage&&<p role="status">{copyMessage}</p>}</>}</dialog></section>;
}
