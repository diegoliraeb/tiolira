import {runSubscriberWelcomeEmails,subscriberWelcomeReport} from './subscriber-welcome.mjs';
import {generateTemporaryPassword,consumeTemporaryPassword,replaceTemporaryPassword} from './partner-temporary-password.mjs';
import {clubCampaignReport,prepareClubCampaign,releaseClubCampaign,pauseClubCampaign,runClubCampaign,runClubCampaignQueue,campaignVisit,campaignUnsubscribe} from './club-campaigns.mjs';
import {issueProductCommercialLicense,adminCommercialRights} from './commercial-rights.mjs';
import {subscriberGroup} from './subscriber-group.mjs';
import {readPoll,votePoll} from './click-sanctis-poll.mjs';
import {readPoll3,votePoll3} from './click-sanctis-poll-3.mjs';
import {sponsorshipBoard,proposeSponsorship,adminSponsorships,reviewSponsorshipSuggestion,setSponsorshipStage,startSponsorship,sponsorshipPayment,receiveSponsorshipWebhook} from './sanctis-sponsorship.mjs';
import {pauseMakerworldLinks} from './makerworld-pause.mjs';
import {correctMemberEmail,mergeDuplicateMember,inspectAnnualPayment,recordDirectAnnualPayment,activateManualAnnual,searchAnnualMembers} from './admin-member-support.mjs';
import {submitMakerworldLink,withdrawMakerworldLink,reviewMakerworldLink,makerworldLinksReport} from './makerworld-links.mjs';
import {annualMigrationPreview,migrateAnnual} from './maker-asaas-annual.mjs';
import {sendRenewalNotice} from './maker-renewals.mjs';
import {configureMakerPaypal} from './maker-paypal.mjs';
import {commercialPolicy} from '../lib/maker-license.mjs';
import {subscriptionDashboard,startSubscription,refreshSubscription,cancelSubscription,subscriptionWebhook,annualLicense,subscriptionReport,legacySubscriptionReport,configureSubscriptionWebhook} from './maker-subscriptions.mjs';
import {instagramClub} from './instagram-club-runtime.mjs';
import {printRewardsDashboard,claimPrintReward,uploadPrintRewardPhoto,submitPrintReward,adminPrintRewards,configurePrintRewards,reviewPrintReward,printRewardPhoto} from './print-rewards.mjs';
import {safelyRecordPromotion,trackPromotionAction} from './promotion-analytics.mjs';
import {recordBannerClick,safelyAttributeBanner} from './promotion-banner-analytics.mjs';
import {setCollectionPreparation} from './collection-status.mjs';
import {instagramPromotion, partnerEmailVerification} from './instagram-promotion-runtime.mjs';
import {configureDeliveryTracking,receiveEmailDelivery,deliveryTrackingStatus} from './email-delivery-events.mjs';
import {adminBrasileiraoCourtesy,prepareBrasileiraoCourtesy,releaseBrasileiraoCourtesy,runBrasileiraoCourtesyEmails} from './brasileirao-courtesy.mjs';
import {readJsonBody,requestBodyLimit} from './request-security.mjs';
import {registerCourseInterest,courseInterestReport,updateCourseInterest,runCourseWelcomeEmails} from './course-preinscriptions.mjs';
import {saveKeychainGrant} from './keychain-grants.mjs';
import {adminCollectionAccess,saveCollectionAccess,saveProductAccess} from './collection-access.mjs';
import {runProductUpdateEmails} from './product-update-email.mjs';
import {appendCatalogNotifications,partnerNotifications,markPartnerNotificationsRead} from './partner-notifications.mjs';
import {runPurchaseEmailResends} from './purchase-email-resends.mjs';
import {handleDownloadConsent,keychainAcceptance} from './download-consent.mjs';
import {lookupTrace} from './download-traces.mjs';
import {resolveProductFile} from '../lib/print-profiles.mjs';
import {costSheetReport,costSheetPdf} from './cost-sheet-pdf.mjs';
import {costSheets,saveCostSheet} from './cost-sheets.mjs';
import {assertReminderCron,sendTestCartReminder,runCartReminders,sendCartReminder,recoverCart,unsubscribeCartReminders} from './cart-reminders.mjs';
import {recordActivity,recordCart,analyticsReport} from './analytics.mjs';
import {publicReviews,memberFeedback,submitReview,sendMemberMessage,readThread,adminFeedback,moderateReview,creatorReply,feedbackPhoto} from './feedback.mjs';
import {serveCatalogImage} from './media.mjs';
import {auditProductFile} from './file-audit.mjs';
import {checkPaypalConnection} from './paypal.mjs';
import {receivePaypalWebhook} from './paypal-commerce.mjs';
import {purchaseLicensePdf} from './purchase-license-pdf.mjs';
import {cartCoupons,saveCartCoupon} from './cart-coupons.mjs';
import {shop,checkout,quoteCheckout,refreshOrder,paymentDetails,memberLicenses,downloadablePurchaseLicense,salesReport,productSalesSummary,downloadPartnersReport,assertWebhook,receiveWebhook,memberHasAccess,isPaidProduct} from './commerce.mjs';
import {financialOverview} from './financial-overview.mjs';
import {configurePurchaseEmailWebhook,checkAsaasConnection} from './asaas.mjs';
import {updatePartnerProfile,partnerProfile,updateBillingDocument} from './partner-profile.mjs';
import {updateSalesChannels,adminSalesChannelReport} from './sales-channels.mjs';
import {registerPartner,joinPartnerNetwork} from './partners.mjs';
import {clubDashboard,clubProducts,issueLicense,couponSchema,requestPasswordReset,resetPassword} from './club.mjs';
import {readClickCounts,recordProductClick} from './product-clicks.mjs';
import { randomUUID } from 'node:crypto';
import { put } from '@vercel/blob';
import { configured, getCatalog, readRecord, writeRecord, updateRecord, Conflict } from './store.mjs';
import {loadKeychains,loadKeychainOutlines,serveKeychain} from './keychain-3mf.mjs';
import {moduleReport,moduleWebhook} from './keychain-payments.mjs';
import {keychainAccess,keychainBilling,requireKeychain,keychainImage} from './keychains.mjs';
import {buildPlaquinha3mf} from '../lib/plaquinha-3mf.mjs';
import { assertOrigin, requireAdmin, requireClub, passwordHash, verifyPassword, makeSession, sessionCookie, clubSessionCookie, safeEqual, rateLimit, setupReady, verifySetupToken } from './auth.mjs';
import { productSchema,collectionSchema,planSchema,storeSchema,applicationSchema,clubRegistrationSchema,settingsSchema,publicCatalog } from './schema.mjs';
import {encodeLogo,saveLogo,logoPath} from './store-logo.mjs';
import {geographyOptions,normalizeStoreLocation} from './geography.mjs';
const schemas={products:productSchema,collections:collectionSchema,plans:planSchema,stores:storeSchema};
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
const body=(req,route='')=>readJsonBody(req,requestBodyLimit(route));
function json(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data));}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 try{
  const url=new URL(req.url,'https://'+(req.headers.host||'localhost'));
  const route=String((Array.isArray(req.query?.route)?req.query.route.join('/'):req.query?.route)||url.searchParams.get('route')||url.pathname.replace(/^\/api\/?/,'')).replace(/^\/+|\/+$/g,'');
  const method=req.method;
  if(method==='GET'&&route==='admin/club-campaigns'){await requireAdmin(req);return json(res,200,await clubCampaignReport(url.searchParams.get('id')));}
  if(method==='GET'&&route==='club-campaigns/visit'){await rateLimit(req,'campaign-visit',120,60_000);const location=await campaignVisit(url.searchParams.get('token'),url.searchParams.get('page'));res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Location',location);res.statusCode=302;return res.end();}
  if(['GET','POST'].includes(method)&&route==='club-campaigns/unsubscribe'){await rateLimit(req,'campaign-unsubscribe',60,60_000);const html=await campaignUnsubscribe(url.searchParams.get('token'),method==='POST');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');res.statusCode=200;return res.end(html);}
  if(method==='GET'&&route==='analytics/promotion-banner'){
   const lang=['pt','en','es','fr'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'pt';
   try{if(configured()){
    await rateLimit(req,'promotion-banner',60,60_000);
    const cookie=await recordBannerClick(req);if(cookie)res.setHeader('Set-Cookie',cookie);
   }}catch{console.warn('Promotion banner click unavailable');}
   res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Location',`/${lang}/promocao`);res.statusCode=302;return res.end();
  }
  if(!['media','store-logo','feedback/photo'].includes(route))res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(['POST','PUT','DELETE'].includes(method)&&route.startsWith('admin/')&&!['admin/login','admin/setup','admin/logout'].includes(route))await requireAdmin(req);
  if(method==='POST'&&route==='webhooks/paypal'){let raw=typeof req.body==='string'?req.body:null;if(raw===null&&req.body!==undefined)fail('Webhook exige corpo original.',400);if(raw===null){const chunks=[];let size=0;for await(const part of req){size+=Buffer.byteLength(part);if(size>1_000_000)fail('Evento muito grande.',413);chunks.push(Buffer.from(part));}raw=Buffer.concat(chunks).toString('utf8');}await receivePaypalWebhook(req.headers,raw);return json(res,200,{received:true});}
  if(method==='POST'&&route==='webhooks/email-delivery'){let raw=typeof req.body==='string'?req.body:null;if(raw===null&&req.body!==undefined)fail('Webhook exige corpo original.',400);if(raw===null){const chunks=[];let size=0;for await(const part of req){size+=Buffer.byteLength(part);if(size>1_000_000)fail('Evento muito grande.',413);chunks.push(Buffer.from(part));}raw=Buffer.concat(chunks).toString('utf8');}await receiveEmailDelivery(req.headers,raw);return json(res,200,{received:true});}
  if(method==='POST'&&route==='webhooks/purchase-email'){assertWebhook(req);await receiveWebhook(await body(req,route),{emailRequired:true});return json(res,200,{received:true});}
  if(method==='POST'&&route==='webhooks/asaas'){assertWebhook(req);const event=await body(req,route);if(!await moduleWebhook(event)&&!await receiveSponsorshipWebhook(event))await receiveWebhook(event);return json(res,200,{received:true});}
  if(method==='POST'&&route==='webhooks/maker-subscriptions'){assertWebhook(req);await subscriptionWebhook(await body(req,route));return json(res,200,{received:true});}
  if(method==='GET'&&route==='admin/makerworld-links'){await requireAdmin(req);return json(res,200,await makerworldLinksReport());}
  if(method==='GET'&&route==='club/maker-subscription')return json(res,200,await subscriptionDashboard(await requireClub(req)));
  if(method==='GET'&&route==='club/subscriber-group'){
   const result=await subscriberGroup(await requireClub(req),{join:url.searchParams.get('join')==='1'});
   if(!result.invite)return json(res,200,result);
   res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Location',result.invite);res.statusCode=302;return res.end();
  }
  if(method==='GET'&&route==='admin/subscriber-welcome'){await requireAdmin(req);return json(res,200,await subscriberWelcomeReport());}
  if(method==='GET'&&route==='admin/maker-subscriptions'){await requireAdmin(req);return json(res,200,await subscriptionReport());}
  if(method==='GET'&&route==='admin/sales-channels'){await requireAdmin(req);return json(res,200,await adminSalesChannelReport(await subscriptionReport()));}
  if(method==='GET'&&route==='club/maker-subscription/license'){
   const member=await requireClub(req);await rateLimit(req,'maker-license-pdf',20,60_000,member.id);const license=await annualLicense(member);if(url.searchParams.get('format')==='json'){res.setHeader('Cache-Control','private, no-store');return json(res,200,{license:{code:license.code,status:license.status,validUntil:license.validUntil}});}const pdf=await purchaseLicensePdf(license);res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition','attachment; filename="licenca-anual-makerworld.pdf"');return res.end(Buffer.from(pdf));
  }
  if(method==='GET'&&route==='club/licenses/download'){
   const member=await requireClub(req);await rateLimit(req,'license-pdf',120,600_000,member.id);const license=await downloadablePurchaseLicense(member,url.searchParams.get('code'));
   const pdf=await purchaseLicensePdf(license);
   res.setHeader('Content-Type','application/pdf');
   res.setHeader('Content-Disposition',`attachment; filename="licenca-${license.productId}.pdf"`);
   return res.end(Buffer.from(pdf));
  }
  if(method==='GET'&&route==='cron/gameday-prices'){assertReminderCron(req);const {refreshGamedayPrices}=await import('./gameday-pricing.mjs');return json(res,200,await refreshGamedayPrices());}
  if(method==='GET'&&route==='cron/cart-reminders'){assertReminderCron(req);const subscriberWelcome=await runSubscriberWelcomeEmails();const courseWelcome=await runCourseWelcomeEmails();const clubCampaigns=await runClubCampaignQueue();const resends=await runPurchaseEmailResends();const productUpdates=await runProductUpdateEmails();const brasileiraoUpdate=await runBrasileiraoCourtesyEmails();return json(res,200,{...await runCartReminders(),purchaseResends:resends,productUpdates,brasileiraoUpdate,clubCampaigns,subscriberWelcome,courseWelcome});}
  if(method==='GET'&&route==='reviews')return json(res,200,await publicReviews(url.searchParams.get('productId')));
  if(method==='GET'&&route==='club/feedback')return json(res,200,await memberFeedback(await requireClub(req)));
  if(method==='GET'&&route==='admin/analytics'){await requireAdmin(req);return json(res,200,await analyticsReport(url.searchParams.get('days')||30));}
  if(method==='GET'&&route==='admin/feedback'){await requireAdmin(req);return json(res,200,await adminFeedback());}
  if(method==='GET'&&route==='feedback/photo'){
   let memberId,admin=false;try{memberId=(await requireClub(req)).id;}catch{}try{await requireAdmin(req);admin=true;}catch{}
   const bytes=await feedbackPhoto(url.searchParams.get('id'),{memberId,admin});res.setHeader('Content-Type','image/webp');return res.end(bytes);
  }
  if(method==='GET'&&route==='club/cost-sheets')return json(res,200,await costSheets(await requireClub(req)));
  if(method==='GET'&&route==='club/print-rewards')return json(res,200,await printRewardsDashboard(await requireClub(req)));
  if(method==='GET'&&route==='admin/print-rewards'){await requireAdmin(req);return json(res,200,await adminPrintRewards());}
  if(method==='GET'&&route==='club/print-rewards/photo'){
   let memberId,admin=false;try{memberId=(await requireClub(req)).id;}catch{}try{await requireAdmin(req);admin=true;}catch{}
   const photo=await printRewardPhoto({claimId:url.searchParams.get('claimId'),angle:url.searchParams.get('angle')},{memberId,admin});
   res.setHeader('Content-Type','image/webp');if(url.searchParams.get('download')==='1')res.setHeader('Content-Disposition',`attachment; filename="${photo.filename}"`);return res.end(photo.bytes);
  }
  if(method==='GET'&&route==='club/shop'){return json(res,200,await shop(await requireClub(req)));}
  if(method==='GET'&&route==='admin/downloads'){await requireAdmin(req);return json(res,200,await downloadPartnersReport(url.searchParams.get('productId')));}
  if(method==='GET'&&route==='admin/files/verify'){
   await requireAdmin(req);
   const {data}=await getCatalog(),product=data.products.find(p=>p.id===url.searchParams.get('id')&&p.published);
   if(!product)fail('Arquivo não encontrado.',404);
   const file=resolveProductFile(product,url.searchParams.get('profile'));if(!file)fail('Perfil não encontrado.',404);
   return json(res,200,await auditProductFile({...product,filePath:file.filePath,name:product.name+' · '+file.name,id:product.id+':'+file.id}));
  }
  if(method==='GET'&&route==='admin/product-sales'){await requireAdmin(req);return json(res,200,await productSalesSummary());}
  if(method==='GET'&&route==='admin/financial-overview'){await requireAdmin(req);return json(res,200,await financialOverview({mode:url.searchParams.get('mode')||'day',count:url.searchParams.get('count')??undefined,currency:url.searchParams.get('currency')||'BRL'}));}
  if(method==='GET'&&route==='admin/sales'){await requireAdmin(req);return json(res,200,await salesReport());}
  if(method==='GET'&&route==='admin/paypal-status'){await requireAdmin(req);await rateLimit(req,'paypal-status',6,60_000);return json(res,200,await checkPaypalConnection());}
  if(method==='GET'&&route==='admin/asaas-status'){await requireAdmin(req);await rateLimit(req,'asaas-status',6,60_000);return json(res,200,await checkAsaasConnection(new URL('/api/webhooks/asaas',url.origin).href));}
  if(method==='GET'&&route==='locations'){const options=await geographyOptions(url.searchParams.get('country'),url.searchParams.get('state'));res.setHeader('Cache-Control','public, max-age=86400');return json(res,200,options);}
  if(method==='GET'&&route==='catalog'){const {data}=await getCatalog();res.setHeader('Cache-Control','public, max-age=0, s-maxage=30, stale-while-revalidate=60');return json(res,200,publicCatalog(data,new Date(),await readClickCounts()));}
  if(method==='GET'&&route==='admin/chaveiros'){
   await requireAdmin(req);
   return json(res,200,{orders:await moduleReport()});
  }
  if(method==='GET'&&route==='club/chaveiros'){
   const member=await requireClub(req);
   return json(res,200,await keychainAccess(member));
  }
  if(method==='GET'&&route==='club/chaveiros/moldes'){
   const access=await keychainAccess(await requireClub(req));
   if(!access.enabled)fail('Acesso ao módulo indisponível.',403);
   // All previews are editable. Solids stay server-side behind the per-saint download check.
   return json(res,200,url.searchParams.get('formato')==='contorno'?await loadKeychainOutlines():(await loadKeychains()).preview);
  }
  if(method==='GET'&&route==='club/chaveiros/previa'){
   const image=await keychainImage(await requireClub(req));
   res.setHeader('Content-Type','image/webp');
   res.setHeader('Cross-Origin-Resource-Policy','same-origin');
   return res.end(image);
  }
  if(method==='GET'&&route==='club/me'){const member=await requireClub(req,{allowPasswordChange:true});if(member.temporaryPassword)return json(res,200,{passwordChangeRequired:true});const {data}=await getCatalog();return json(res,200,await clubDashboard(member,data));}
  if(method==='GET'&&route==='club/notifications')return json(res,200,await partnerNotifications(await requireClub(req)));
  if(method==='GET'&&route==='club/instagram-promotion'){const member=await requireClub(req);await safelyAttributeBanner(req,member);return json(res,200,await trackPromotionAction(member,'visit',()=>instagramPromotion.status(member)));}
  if(method==='GET'&&route==='admin/instagram-club'){await requireAdmin(req);return json(res,200,await instagramClub.admin());}
  if(method==='GET'&&route==='admin/instagram-promotion'){await requireAdmin(req);return json(res,200,await instagramPromotion.admin());}
  if(method==='GET'&&route==='admin/brasileirao-update'){await requireAdmin(req);return json(res,200,await adminBrasileiraoCourtesy());}
  if(method==='GET'&&route==='admin/cart-coupons'){await requireAdmin(req);return json(res,200,await cartCoupons());}
  if(method==='GET'&&route==='admin/coupons'){await requireAdmin(req);const record=await readRecord('partner-coupons.json');return json(res,200,{coupons:record?.data?.coupons||[],revision:record?.etag||null});}
  if(method==='GET'&&route==='admin/status'){const auth=await readRecord('admin.json');let loggedIn=false;try{await requireAdmin(req);loggedIn=true;}catch{}return json(res,200,{configured:configured(),initialized:Boolean(auth),loggedIn,setupReady:await setupReady()});}
  if(method==='GET'&&route==='admin/collection-access'){await requireAdmin(req);return json(res,200,await adminCollectionAccess({query:url.searchParams.get('q')||'',memberId:url.searchParams.get('memberId')||''}));}
  if(method==='PUT'&&route==='admin/collection-access'){assertOrigin(req);const admin=await requireAdmin(req);return json(res,200,await saveCollectionAccess(admin,await body(req)));}
  if(method==='PUT'&&route==='admin/keychain-access'){assertOrigin(req);const admin=await requireAdmin(req);return json(res,200,await saveKeychainGrant(admin,await body(req)));}
  if(method==='PUT'&&route==='admin/product-access'){assertOrigin(req);const admin=await requireAdmin(req);return json(res,200,await saveProductAccess(admin,await body(req)));}
  if(method==='GET'&&route==='admin/catalog'){await requireAdmin(req);const {data,etag}=await getCatalog();return json(res,200,{...data,revision:etag});}
  if(method==='GET'&&route==='store-logo'){
   const id=url.searchParams.get('id');if(!/^[a-f0-9-]{36}$/.test(id||''))fail('Logo não encontrada.',404);
   const {data}=await getCatalog();const approved=publicCatalog(data).stores.some(s=>s.logo===logoPath(id));
   if(!approved){try{await requireAdmin(req)}catch{try{const member=await requireClub(req);if(partnerProfile(member,data).logo!==logoPath(id))fail('Logo não encontrada.',404);}catch{fail('Logo não encontrada.',404)}}}
   const record=await readRecord(`logos/${id}.json`);if(!record)fail('Logo não encontrada.',404);
   res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control',approved?'public, max-age=60':'private, no-store');return res.end(Buffer.from(record.data.base64,'base64'));
  }
  if(['GET','HEAD'].includes(method)&&route==='media')return await serveCatalogImage(url.searchParams.get('path'),res,undefined,{head:method==='HEAD',width:url.searchParams.get('w')});
  if(['GET','POST'].includes(method)&&route==='download'){const member=await requireClub(req);await rateLimit(req,'file-download',120,600_000,member.id);await safelyAttributeBanner(req,member);const {data}=await getCatalog();return await handleDownloadConsent({req,res,url,member,data});}
  if(method==='GET'&&route==='polls/click-sanctis')return json(res,200,await readPoll(req,res));
  if(method==='GET'&&route==='polls/click-sanctis-3')return json(res,200,await readPoll3(req,res));
  if(method==='GET'&&route==='sanctis-sponsorship')return json(res,200,await sponsorshipBoard());
  if(method==='GET'&&route==='sanctis-sponsorship/payment'){await rateLimit(req,'sanctis-sponsorship-payment',30,60_000);return json(res,200,await sponsorshipPayment(url.searchParams.get('id')));}
  if(method==='GET'&&route==='admin/sanctis-sponsorship'){await requireAdmin(req);return json(res,200,await adminSponsorships());}
  if(method==='GET'&&route==='admin/course-preinscriptions'){await requireAdmin(req);return json(res,200,await courseInterestReport());}
  if(!['POST','PUT','DELETE'].includes(method))fail('Rota não encontrada.',404);
  assertOrigin(req);
  const input=await body(req,route);
  if(method==='POST'&&route==='club/notifications/read'){const member=await requireClub(req);await rateLimit(req,'partner-notifications-read',30,60_000,member.id);return json(res,200,await markPartnerNotificationsRead(member,input.ids));}
  if(method==='POST'&&route==='course-preinscriptions'){await rateLimit(req,'course-preinscriptions',5,3600_000);return json(res,201,await registerCourseInterest(input));}
  if(method==='PUT'&&route==='admin/course-preinscriptions'){await requireAdmin(req);return json(res,200,await updateCourseInterest(input));}
  if(method==='POST'&&route==='admin/download-traces/inspect'){await requireAdmin(req);await rateLimit(req,'download-trace-inspect',30,60_000);return json(res,200,await lookupTrace(input));}
  if(method==='POST'&&route==='polls/click-sanctis')return json(res,200,await votePoll(req,res,input));
  if(method==='POST'&&route==='polls/click-sanctis-3')return json(res,200,await votePoll3(req,res,input));
  if(method==='POST'&&route==='sanctis-sponsorship/suggest'){await rateLimit(req,'sanctis-sponsorship-suggestion',5,600_000);return json(res,200,await proposeSponsorship(input));}
  if(method==='POST'&&route==='sanctis-sponsorship/create'){await rateLimit(req,'sanctis-sponsorship-create',5,600_000);return json(res,201,await startSponsorship(input));}
  if(method==='POST'&&route==='admin/sanctis-sponsorship/suggestion'){await requireAdmin(req);return json(res,200,await reviewSponsorshipSuggestion(input));}
  if(method==='POST'&&route==='admin/sanctis-sponsorship/stage'){await requireAdmin(req);return json(res,200,await setSponsorshipStage(input));}
  if(method==='POST'&&route==='club/print-rewards/claim'){const member=await requireClub(req);await rateLimit(req,'print-reward-claim',10,60_000,member.id);return json(res,200,await claimPrintReward(member,input));}
  if(method==='POST'&&route==='club/print-rewards/photo'){const member=await requireClub(req);await rateLimit(req,'print-reward-photo',30,600_000,member.id);return json(res,200,await uploadPrintRewardPhoto(member,input));}
  if(method==='POST'&&route==='club/print-rewards/submit'){const member=await requireClub(req);await rateLimit(req,'print-reward-submit',10,60_000,member.id);return json(res,200,await submitPrintReward(member,input));}
  if(method==='PUT'&&route==='admin/print-rewards')return json(res,200,await configurePrintRewards(await requireAdmin(req),input));
  if(method==='POST'&&route==='admin/print-rewards/review')return json(res,200,await reviewPrintReward(await requireAdmin(req),input));

  if(method==='POST'&&['club/verify-email/request','club/verify-email/confirm'].includes(route)){
   const member=await requireClub(req);await rateLimit(req,route,route.endsWith('/request')?5:15,15*60_000,member.id);
   return json(res,200,await trackPromotionAction(member,route.endsWith('/request')?'email_request':'email_confirm',()=>route.endsWith('/request')?partnerEmailVerification.request(member):partnerEmailVerification.confirm(member,input),{onlyExisting:true}));
  }
  if(method==='POST'&&route==='club/instagram-promotion/activity'){
   const member=await requireClub(req);await rateLimit(req,'promotion-activity',40,60_000,member.id);
   if(!['email','instagram','follow','comment','coupon'].includes(input.step))fail('Etapa inválida.');
   await safelyRecordPromotion(member,'step',{step:input.step});return json(res,200,{ok:true});
  }
  if(method==='POST'&&['club/instagram-promotion/link','club/instagram-promotion/direct','club/instagram-promotion/check','club/instagram-promotion/claim','club/instagram-promotion/redeem'].includes(route)){
   const member=await requireClub(req);await rateLimit(req,route,10,10*60_000,member.id);
   await safelyAttributeBanner(req,member);
   const action=route.split('/').at(-1);
   return json(res,200,await trackPromotionAction(member,action,()=>action==='direct'?instagramPromotion.completeDirect(member,input):action==='link'?instagramPromotion.startLink(member,input):action==='check'?instagramPromotion.check(member):action==='claim'?instagramPromotion.claim(member):instagramPromotion.redeem(member,input)));
  }
  if(method==='POST'&&['admin/instagram-promotion/direct/configure','admin/instagram-promotion/direct/test'].includes(route)){await requireAdmin(req);await rateLimit(req,route,5,60_000);return json(res,200,await (route.endsWith('/configure')?instagramPromotion.configureDirectButton():instagramPromotion.testDirectButton()));}
  if(method==='PUT'&&route==='admin/instagram-club'){await requireAdmin(req);await rateLimit(req,'configure-instagram-club',10,60_000);return json(res,200,await instagramClub.configure(input));}
  if(method==='PUT'&&route==='admin/instagram-promotion'){await requireAdmin(req);await rateLimit(req,'configure-instagram-promotion',10,60_000);return json(res,200,await instagramPromotion.configure(input));}
  if(method==='POST'&&route==='analytics/event'){if(!configured())return json(res,200,{ok:true});await rateLimit(req,'site-activity',120,60_000);return json(res,200,await recordActivity(req,input));}
  if(method==='POST'&&route==='admin/cart-reminders/test'){await requireAdmin(req);await rateLimit(req,'test-cart-reminder',5,3600_000);return json(res,200,await sendTestCartReminder(input));}
  if(method==='POST'&&route==='admin/cart-reminders/send'){await requireAdmin(req);await rateLimit(req,'manual-cart-reminder',20,60_000);return json(res,200,await sendCartReminder(input.id));}
  if(method==='POST'&&route==='club/cart-recover'){const member=await requireClub(req);await rateLimit(req,'recover-cart',30,60_000);return json(res,200,await recoverCart(member,input.token));}
  if(method==='POST'&&route==='cart-reminders/unsubscribe'){await rateLimit(req,'unsubscribe-cart',30,60_000);return json(res,200,await unsubscribeCartReminders(input.token));}
  if(method==='POST'&&route==='club/cart-activity'){const member=await requireClub(req);await rateLimit(req,'cart-activity',80,60_000);return json(res,200,await recordCart(member,input));}
  if(method==='POST'&&['club/reviews','club/messages','club/messages/read'].includes(route)){
   const member=await requireClub(req);await rateLimit(req,`feedback:${member.id}`,30,60_000);
   return json(res,200,await ({'club/reviews':submitReview,'club/messages':sendMemberMessage,'club/messages/read':readThread}[route])(member,input));
  }
  if(method==='POST'&&['admin/reviews','admin/messages'].includes(route)){
   await requireAdmin(req);return json(res,200,await (route==='admin/reviews'?moderateReview:creatorReply)(input));
  }
  if(method==='POST'&&route==='admin/purchase-email-webhook'){await requireAdmin(req);await rateLimit(req,'configure-email-webhook',5,60_000);return json(res,200,await configurePurchaseEmailWebhook());}
  if(method==='POST'&&['club/chaveiros/pagar','club/chaveiros/atualizar'].includes(route)){
   const member=await requireClub(req);
   await rateLimit(req,'keychain-payment',10,60_000,member.id);
   return json(res,200,await keychainBilling(member,input,route.endsWith('/atualizar')));
  }
  if(method==='POST'&&route==='club/chaveiros/3mf'){
   const member=await requireClub(req);
   await requireKeychain(member,input.saint);
   const acceptance=keychainAcceptance(input);
   await rateLimit(req,'keychain-3mf',10,60_000,member.id);
   return await serveKeychain(member,input,res,acceptance);
  }
  if(method==='POST'&&route==='club/plaquinha-expositor'){
   const member=await requireClub(req);
   await rateLimit(req,'plaquinha-expositor',8,60_000,member.id);
   if(typeof input.name!=='string'||!input.name.trim()||input.name.length>36||!Array.isArray(input.bitmap)||input.bitmap.length!==52_000||!input.bitmap.every(value=>Number.isInteger(value)&&value>=0&&value<=255))fail('Dados da plaquinha inválidos.');
   const bytes=buildPlaquinha3mf(Uint8Array.from(input.bitmap),520,100,input.name.trim());
   res.setHeader('Content-Type','model/3mf');
   res.setHeader('Content-Disposition','attachment; filename="Click-Sanctis-Plaquinha.3mf"');
   return res.end(Buffer.from(bytes));
  }
  if(method==='POST'&&route==='club/cost-sheet-pdf'){const member=await requireClub(req);await rateLimit(req,'cost-sheet-pdf:'+member.id,20,60_000);const {data}=await getCatalog();const pdf=await costSheetPdf(costSheetReport(input,data),{partnerName:member.name});res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition','attachment; filename="ficha-tio-lira.pdf"');return res.end(Buffer.from(pdf));}
  if(method==='POST'&&route==='club/cost-sheets'){const member=await requireClub(req);await rateLimit(req,'cost-sheets:'+member.id,40,60_000);return json(res,200,await saveCostSheet(member,input));}
  if(method==='POST'&&route==='club/cart-quote'){const member=await requireClub(req);await rateLimit(req,'cart-quote',40,60_000);return json(res,200,await quoteCheckout(member,input));}
  if(method==='POST'&&route==='club/checkout'){const member=await requireClub(req);await rateLimit(req,'checkout',10,60_000);return json(res,201,{order:await checkout(member,input)});}
  if(method==='POST'&&route==='club/orders/payment'){const member=await requireClub(req);await rateLimit(req,'payment-details',20,60_000);return json(res,200,await paymentDetails(member,input.id));}
  if(method==='POST'&&route==='club/orders/refresh'){const member=await requireClub(req);await rateLimit(req,'payment-refresh',20,60_000);return json(res,200,{order:await refreshOrder(member,input.id)});}
  if(method==='POST'&&route==='products/click'){
   if(!configured())return json(res,200,{ok:true});
   await rateLimit(req,'product-click',120,60_000);
   if(typeof input.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,99}$/.test(input.id))fail('Obra inválida.');
   const {data}=await getCatalog();if(!publicCatalog(data).products.some(p=>p.id===input.id))fail('Obra não encontrada.',404);
   await recordProductClick(req,input.id);return json(res,200,{ok:true});
  }
  if(method==='POST'&&route==='club/forgot-password'){
   if(!configured())fail('O Clube ainda não está conectado ao armazenamento seguro.',503);
   await rateLimit(req,'club-forgot-password',5,15*60_000);
   await requestPasswordReset(input);return json(res,200,{ok:true});
  }
  if(method==='POST'&&route==='admin/partners/temporary-password'){const admin=await requireAdmin(req);await rateLimit(req,'partner-temporary-password',10,60_000);return json(res,200,await generateTemporaryPassword(admin,input));}
  if(method==='POST'&&route==='club/change-temporary-password'){const member=await requireClub(req,{allowPasswordChange:true});await rateLimit(req,'change-temporary-password',10,15*60_000,member.id);const updated=await replaceTemporaryPassword(member,input);res.setHeader('Set-Cookie',clubSessionCookie(await makeSession(updated.version,{memberId:updated.id})));return json(res,200,{ok:true});}
  if(method==='POST'&&route==='club/reset-password'){
   await rateLimit(req,'club-reset-password',10,15*60_000);
   await resetPassword(input);res.setHeader('Set-Cookie',clubSessionCookie('',true));return json(res,200,{ok:true});
  }
  if(method==='POST'&&route==='club/makerworld-link'){const member=await requireClub(req);await rateLimit(req,'makerworld-link',6,60_000,member.id);return json(res,200,input.action==='withdraw'?await withdrawMakerworldLink(member,input):await submitMakerworldLink(member,input));}
  if(method==='POST'&&route==='admin/makerworld-links/pause'){const admin=await requireAdmin(req);await rateLimit(req,'makerworld-pause',10,60_000);return json(res,200,await pauseMakerworldLinks(admin));}
  if(method==='POST'&&route==='admin/makerworld-links/review'){const admin=await requireAdmin(req);await rateLimit(req,'makerworld-review',30,60_000);return json(res,200,await reviewMakerworldLink(admin,input));}
  if(method==='POST'&&['club/maker-subscription/start','club/maker-subscription/refresh','club/maker-subscription/cancel'].includes(route)){
   const member=await requireClub(req);await rateLimit(req,'maker-subscription',10,60_000,member.id);return json(res,200,route.endsWith('/start')?await startSubscription(member,input):route.endsWith('/cancel')?await cancelSubscription(member):await refreshSubscription(member));
  }
  if(method==='POST'&&route==='admin/maker-subscriptions/rights'){await requireAdmin(req);await rateLimit(req,'annual-rights',30,60_000);return json(res,200,await adminCommercialRights(input.memberId));}
  if(method==='POST'&&route==='admin/maker-subscriptions/member-search'){await requireAdmin(req);await rateLimit(req,'annual-member-search',60,60_000);return json(res,200,await searchAnnualMembers(input));}
  if(method==='POST'&&route==='admin/maker-subscriptions/manual-activation'){const admin=await requireAdmin(req);await rateLimit(req,'annual-manual-activation',10,60_000);return json(res,200,await activateManualAnnual(admin,input));}
  if(method==='POST'&&route==='admin/member-email'){const admin=await requireAdmin(req);await rateLimit(req,'member-email-support',10,60_000);return json(res,200,await correctMemberEmail(admin,input));}
  if(method==='POST'&&route==='admin/member-merge'){const admin=await requireAdmin(req);await rateLimit(req,'member-merge',5,60_000);return json(res,200,await mergeDuplicateMember(admin,input));}
  if(method==='POST'&&route==='admin/maker-subscriptions/inspect'){await requireAdmin(req);await rateLimit(req,'annual-inspect',10,60_000);return json(res,200,await inspectAnnualPayment(input.memberId));}
  if(method==='POST'&&route==='admin/maker-subscriptions/direct-receipt'){const admin=await requireAdmin(req);await rateLimit(req,'annual-direct-receipt',10,60_000);return json(res,200,await recordDirectAnnualPayment(admin,input));}
  if(method==='POST'&&route==='admin/maker-subscriptions/annual'){await requireAdmin(req);await rateLimit(req,'maker-annual-migration',30,60_000);return json(res,200,input.preview===true?await annualMigrationPreview():await migrateAnnual(String(input.memberId||'')));}
  if(method==='POST'&&route==='admin/maker-subscriptions/notice'){await requireAdmin(req);await rateLimit(req,'maker-renewal-notice',20,60_000);return json(res,200,await sendRenewalNotice(input.memberId,input.channel,await legacySubscriptionReport()));}
  if(method==='POST'&&route==='admin/maker-subscriptions/configure-paypal'){await requireAdmin(req);return json(res,200,await configureMakerPaypal());}
  if(method==='POST'&&route==='admin/maker-subscriptions/configure'){await requireAdmin(req);return json(res,200,await configureSubscriptionWebhook());}
  if(method==='POST'&&route==='club/licenses'){
   const member=await requireClub(req);
   await rateLimit(req,'license-issue',120,600_000,member.id);
   return json(res,200,{license:await issueProductCommercialLicense(member,input.productId)});
  }
  if(method==='PUT'&&route==='club/billing-document'){const member=await requireClub(req);await rateLimit(req,'billing-document',20,600_000,member.id);return json(res,200,await updateBillingDocument(member,input));}
  if(method==='PUT'&&route==='club/sales-channels'){const member=await requireClub(req);await rateLimit(req,'sales-channels',15,600_000,member.id);return json(res,200,{salesChannels:await updateSalesChannels(member,input)});}
  if(method==='PUT'&&route==='club/profile'){
   const member=await requireClub(req);
   await rateLimit(req,'profile-save',20,600_000,member.id);
   const updated=await updatePartnerProfile(member,input);
   return json(res,200,await clubDashboard(updated,(await getCatalog()).data));
  }
  if(method==='POST'&&route==='club/network'){
   const member=await requireClub(req);
   if(input.consent!==true)fail('Autorize a publicação dos seus dados comerciais.');
   return json(res,200,{network:await joinPartnerNetwork(member)});
  }
  if(method==='POST'&&route==='club/register'){
   if(!configured())fail('O Clube ainda não está conectado ao armazenamento seguro.',503);
   await rateLimit(req,'club-register',5,15*60_000);
   const parsed=await normalizeStoreLocation(clubRegistrationSchema.parse(input));
   const member=await registerPartner(parsed,{password:parsed.password,directoryConsent:parsed.directoryConsent});
   res.setHeader('Set-Cookie',clubSessionCookie(await makeSession(member.version,{memberId:member.id})));return json(res,201,{ok:true,...await clubDashboard(member,(await getCatalog()).data)});
  }
  if(method==='POST'&&route==='club/login'){
   if(!configured())fail('O Clube ainda não está conectado ao armazenamento seguro.',503);
   await rateLimit(req,'club-login',8,15*60_000);
   if(typeof input.email==='string')await rateLimit(req,'club-login-account',40,15*60_000,input.email.trim().toLowerCase().slice(0,254));
   const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';const record=await readRecord('club-members.json');const member=record?.data?.members?.find(item=>safeEqual(item.email,email));
   if(!member||typeof input.password!=='string'||input.password.length>200||!await verifyPassword(input.password,member.hash))fail('E-mail ou senha incorretos.',401);
   if(member.temporaryPassword){const updated=await consumeTemporaryPassword(member);res.setHeader('Set-Cookie',clubSessionCookie(await makeSession(updated.version,{memberId:updated.id,passwordChangeOnly:true})));return json(res,200,{passwordChangeRequired:true});}
   res.setHeader('Set-Cookie',clubSessionCookie(await makeSession(member.version,{memberId:member.id})));return json(res,200,{ok:true,...await clubDashboard(member,(await getCatalog()).data)});
  }
  if(method==='POST'&&route==='club/logout'){res.setHeader('Set-Cookie',clubSessionCookie('',true));return json(res,200,{ok:true});}
  if(method==='POST'&&route==='admin/setup'){
   if(!configured()||!await setupReady())fail('A administração ainda não foi configurada.',503);
   await rateLimit(req,'setup',5,15*60_000);
   if(await readRecord('admin.json'))fail('A administração já foi configurada.',409);
   if(!await verifySetupToken(input.token))fail('Código de configuração inválido.',403);
   if(typeof input.password!=='string'||input.password.length<12||input.password.length>200)fail('Use uma senha de 12 a 200 caracteres.');
   if(typeof input.email!=='string'||!/^\S+@\S+\.\S+$/.test(input.email))fail('Informe seu e-mail.');
   const admin={email:input.email.trim().toLowerCase(),hash:await passwordHash(input.password),version:randomUUID(),createdAt:new Date().toISOString()};await writeRecord('admin.json',admin,null);res.setHeader('Set-Cookie',sessionCookie(await makeSession(admin.version)));return json(res,201,{ok:true});
  }
  if(method==='POST'&&route==='admin/login'){await rateLimit(req,'login',8,15*60_000);if(typeof input.email==='string')await rateLimit(req,'admin-login-account',40,15*60_000,input.email.trim().toLowerCase().slice(0,254));const auth=await readRecord('admin.json');if(typeof input.email!=='string'||typeof input.password!=='string'||input.password.length>200||!auth||!safeEqual(input.email?.trim().toLowerCase(),auth.data.email)||!await verifyPassword(input.password,auth.data.hash))fail('E-mail ou senha incorretos.',401);res.setHeader('Set-Cookie',sessionCookie(await makeSession(auth.data.version)));return json(res,200,{ok:true});}
  if(method==='POST'&&route==='admin/logout'){res.setHeader('Set-Cookie',sessionCookie('',true));return json(res,200,{ok:true});}
  if(method==='POST'&&route==='stores/apply'){
   if(input.honeypot)return json(res,201,{ok:true});await rateLimit(req,'store-application',3,3600_000);
   const parsed=await normalizeStoreLocation(applicationSchema.parse(input));const {data}=await getCatalog();if(!data.settings.storesOpen)fail('Os cadastros estão temporariamente fechados.',409);
   if(parsed.productIds.some(id=>!data.products.some(p=>p.id===id&&p.published)))fail('Selecione obras válidas.');
   const {logoData,password,...details}=parsed;const logo=logoData?await encodeLogo(logoData):null;
   const directoryProfile={logo:logo?await saveLogo(randomUUID(),logo):'',productIds:details.productIds};
   const member=await registerPartner(details,{password,directoryConsent:details.directoryConsent,directoryProfile});
   if(password)res.setHeader('Set-Cookie',clubSessionCookie(await makeSession(member.version,{memberId:member.id})));
   return json(res,201,{ok:true});
  }
  await requireAdmin(req);
  if(method==='POST'&&route==='admin/club-campaigns/prepare')return json(res,200,await prepareClubCampaign(await requireAdmin(req),input));
  if(method==='POST'&&route==='admin/club-campaigns/release')return json(res,200,await releaseClubCampaign(input.id));
  if(method==='POST'&&route==='admin/club-campaigns/pause')return json(res,200,await pauseClubCampaign(input.id));
  if(method==='POST'&&route==='admin/club-campaigns/process')return json(res,200,await runClubCampaign(input.id));
  if(method==='POST'&&route==='admin/club-campaigns/tracking'){await configureDeliveryTracking();return json(res,200,await deliveryTrackingStatus());}
  if(method==='POST'&&route==='admin/brasileirao-update/tracking'){await rateLimit(req,'configure-delivery-tracking',3,60_000);await configureDeliveryTracking();return json(res,200,await adminBrasileiraoCourtesy());}
  if(method==='POST'&&route==='admin/brasileirao-update/prepare')return json(res,200,await prepareBrasileiraoCourtesy());
  if(method==='POST'&&route==='admin/brasileirao-update/release')return json(res,200,await releaseBrasileiraoCourtesy(input));
  if(method==='PUT'&&route==='admin/cart-coupons')return json(res,200,await saveCartCoupon(input));
  if(route==='admin/coupons'&&['PUT','DELETE'].includes(method)){
   const current=await readRecord('partner-coupons.json');if((current?.etag||null)!==input.revision)throw new Conflict();
   let coupons=current?.data?.coupons||[];
   if(method==='DELETE')coupons=coupons.filter(c=>c.id!==input.id);
   else{const coupon=couponSchema.parse(input.item);coupons=[...coupons.filter(c=>c.id!==coupon.id),coupon];}
   const revision=await writeRecord('partner-coupons.json',{coupons},current?.etag);return json(res,200,{coupons,revision});
  }
  if(method==='POST'&&route==='admin/upload'){
   if(!process.env.BLOB_READ_WRITE_TOKEN)fail('Uploads exigem o armazenamento Vercel Blob conectado.',503);
   const kind=input.kind;const extension=String(input.name||'').split('.').pop().toLowerCase();const allowed=kind==='image'?['jpg','jpeg','png','webp']:['stl','3mf','zip','pdf'];if(!allowed.includes(extension))fail('Formato não permitido.');
   if(typeof input.base64!=='string'||input.base64.length>35_000_000)fail('Envie arquivos de até 25 MB.',413);
   const bytes=Buffer.from(input.base64,'base64');if(!bytes.length||bytes.length>25_000_000)fail('Arquivo vazio ou maior que 25 MB.',413);
   const path=`${kind==='image'?'images':'models'}/${randomUUID()}.${extension}`;
   const mime={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf'}[extension]||'application/octet-stream';
   await put(path,bytes,{access:'private',addRandomSuffix:false,contentType:mime});return json(res,201,{path,url:kind==='image'?`/api/media?path=${encodeURIComponent(path)}`:null});
  }
  if(route==='admin/collection-preparation'&&method==='PUT')return json(res,200,await setCollectionPreparation(input));
  if(route==='admin/settings'&&method==='PUT'){const parsed=settingsSchema.parse(input.settings);const current=await getCatalog();if(current.etag!==input.revision)throw new Conflict();current.data.settings=parsed;current.data.updatedAt=new Date().toISOString();const revision=await writeRecord('catalog.json',current.data,current.etag);return json(res,200,{ok:true,revision});}
  const kind=route.replace('admin/','');if(!schemas[kind]||!['PUT','DELETE'].includes(method))fail('Rota não encontrada.',404);
  const current=await getCatalog();if(current.etag!==input.revision)throw new Conflict();
  const previousCatalog=kind==='products'||kind==='collections'?{products:current.data.products.slice(),collections:current.data.collections.slice()}:null;
  if(method==='DELETE'){
   if(kind==='collections'&&current.data.products.some(p=>p.collection===input.id))fail('Mova as obras antes de excluir esta coleção.');
   current.data[kind]=current.data[kind].filter(item=>item.id!==input.id);
  }else{let parsed=schemas[kind].parse(input.item);if(kind==='stores'){parsed=await normalizeStoreLocation(parsed);if(input.logoData)parsed.logo=await saveLogo(randomUUID(),await encodeLogo(input.logoData));}if(kind==='stores'&&parsed.status==='approved'){const paid=parsed.productIds.some(id=>!current.data.products.some(p=>p.id===id&&(p.collection==='presepio'||(p.allowPhysicalSales===true||current.data.collections.some(c=>c.id===p.collection&&c.published&&c.free))&&['site','maker'].includes(p.access))));if(paid&&(!parsed.licenseProof||!parsed.licenseUntil))fail('Para obras fora do presépio, registre a autorização e sua validade.');}if(kind==='products'){
   if(!current.data.collections.some(c=>c.id===parsed.collection))fail('Coleção não encontrada.');
   if(parsed.collection==='presepio'&&parsed.access==='members')fail('O presépio é gratuito e não pode exigir assinatura.');
   if(current.data.products.some(p=>p.id!==parsed.id&&p.slug===parsed.slug))fail('Já existe uma obra com este endereço.');
  }const index=current.data[kind].findIndex(item=>item.id===parsed.id);if(index<0)current.data[kind].push(parsed);else current.data[kind][index]=parsed;}
  current.data.updatedAt=new Date().toISOString();if(previousCatalog)appendCatalogNotifications(previousCatalog,current.data,current.data.updatedAt);const revision=await writeRecord('catalog.json',current.data,current.etag);return json(res,200,{ok:true,revision});
 }catch(error){const status=error.status|| (error.name==='ZodError'||error instanceof SyntaxError?400:500);if(error.retryAfter)res.setHeader('Retry-After',String(error.retryAfter));if(status===500)console.error('API failure',error.name,error.code||'internal');return json(res,status,{...(typeof error.uncertain==='boolean'?{uncertain:error.uncertain}:{}),...(['INVALID_LOGO','PARTNER_EXISTS','BILLING_DOCUMENT_INVALID'].includes(error.code)?{code:error.code}:{}),error:status===500?'Não foi possível concluir. Tente novamente.':error.issues?.map(i=>i.message).join(' ')||error.message});}
}
