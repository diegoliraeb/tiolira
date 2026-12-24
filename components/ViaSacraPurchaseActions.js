import Link from 'next/link';
import {viaSacraCopy} from '../lib/via-sacra-release.mjs';

export default function ViaSacraPurchaseActions({lang,productId,preview=false}){
 const copy=viaSacraCopy[lang]||viaSacraCopy.pt;
 const href=`/${lang}/clube#obra=${encodeURIComponent(productId)}`;
 return <div className="via-sacra-purchase-actions">
  {preview?<>
   <span className="button primary" role="button" aria-disabled="true">{copy.publicPurchase}</span>
   <span className="button outline" role="button" aria-disabled="true">{copy.subscriberPurchase}</span>
  </>:<>
   <Link className="button primary" href={href}>{copy.publicPurchase}</Link>
   <Link className="button outline" href={href}>{copy.subscriberPurchase}</Link>
  </>}
  <p className="field-help">{copy.purchaseAccount}</p>
 </div>;
}
