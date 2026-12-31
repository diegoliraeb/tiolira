import {miniCopy,isMiniJesus} from '../lib/mini-jesus.mjs';
import {subscriberPurchaseCopy} from '../lib/subscriber-purchase.mjs';
export default function SubscriberPurchaseBadge({product,lang='pt',owned=false}){
 if(!product?.subscriberPurchaseOnly)return null;
 if(isMiniJesus(product)){
  const mini=miniCopy[lang]||miniCopy.pt;
  return <div className="subscriber-purchase-notice"><span className="subscriber-purchase-badge">{product.viaSacraGift?mini.gift:mini.badge}</span>{!owned&&<p className="subscriber-purchase-requirement">{mini.note}</p>}</div>;
 }
 const copy=subscriberPurchaseCopy[lang]||subscriberPurchaseCopy.pt;
 return <div className="subscriber-purchase-notice"><span className="subscriber-purchase-badge">{copy.badge}</span>{!owned&&<p className="subscriber-purchase-requirement">{copy.requirement}</p>}</div>;
}
