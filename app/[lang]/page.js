import {notFound} from 'next/navigation';
import Studio from '../../components/Studio';
import StructuredData from '../../components/StructuredData';
import HomePromotionBanner from '../../components/HomePromotionBanner';
import {readPublicCatalog} from '../../lib/catalog';
import {instagramPromotion} from '../../server/instagram-promotion-runtime.mjs';
import {seoCopy,homeMetadata,homeSchema} from '../../lib/seo.mjs';
import {homeCatalog} from '../../lib/home-catalog.mjs';
export const dynamic='force-dynamic';
export async function generateMetadata({params}){const {lang}=await params;if(!seoCopy[lang])notFound();return homeMetadata(lang);}
export default async function Page({params}){
  const {lang}=await params;
  if(!seoCopy[lang])notFound();
  const [catalog,campaign]=await Promise.all([
    readPublicCatalog(),
    instagramPromotion.publicCampaign().catch(()=>null),
  ]);
  return <><StructuredData data={homeSchema(lang)}/><Studio lang={lang} catalog={homeCatalog(catalog)}/>{campaign?.open&&<HomePromotionBanner lang={lang} endsAt={campaign.endsAt}/>}</>;
}
