'use client';
import {validBillingDocument,BILLING_DOCUMENT_ERROR} from '../lib/billing-document.mjs';
import {shopText} from '../lib/shop-fr.mjs';
import {useState} from 'react';
import LocationFields from './LocationFields';
import DeliveryFields from './DeliveryFields';
import LogoUpload from './LogoUpload';
import {countryName} from '../lib/geography.mjs';

export default function PartnerProfile({lang,t,member,onSave}){
 const [profile,setProfile]=useState({...member,countryCode:member.countryCode||'BR',stateId:member.stateId||'',cityId:member.cityId||''});
 const [channels,setChannels]=useState({instagram:[member.salesChannels?.instagram?.[0]||'',member.salesChannels?.instagram?.[1]||''],shopee:member.salesChannels?.shopee||'',mercadoLivre:member.salesChannels?.mercadoLivre||'',other:[member.salesChannels?.other?.[0]||'',member.salesChannels?.other?.[1]||'',member.salesChannels?.other?.[2]||'']});
 const [channelBusy,setChannelBusy]=useState(false),[channelMessage,setChannelMessage]=useState('');
 const channelCopy=({pt:{title:'Canais de divulgação e venda',help:'Cadastre até dois perfis do Instagram e os links das lojas onde anuncia suas peças. Esses dados ficam no seu cadastro e ajudam o Tio Lira a conferir a licença comercial. O cadastro do link não confirma a titularidade do canal.',instagram:'Instagram',other:'Outro canal',save:'Salvar canais',saved:'Canais salvos.'},en:{title:'Sales and social channels',help:'Add up to two Instagram profiles and links to your stores. These details are kept in your account to help verify your commercial license. Adding a link does not verify ownership.',instagram:'Instagram',other:'Other channel',save:'Save channels',saved:'Channels saved.'},es:{title:'Canales de venta y difusión',help:'Añade hasta dos perfiles de Instagram y los enlaces de tus tiendas. Los datos quedan en tu cuenta para ayudar a comprobar tu licencia comercial. Añadir un enlace no verifica la titularidad.',instagram:'Instagram',other:'Otro canal',save:'Guardar canales',saved:'Canales guardados.'},fr:{title:'Canaux de vente et de diffusion',help:'Ajoutez jusqu’à deux profils Instagram et les liens de vos boutiques. Ces données restent dans votre compte pour vérifier la licence commerciale. Ajouter un lien ne prouve pas la propriété du compte.',instagram:'Instagram',other:'Autre canal',save:'Enregistrer les canaux',saved:'Canaux enregistrés.'}})[lang]||{title:'Canais de divulgação e venda',help:'Cadastre seus canais de venda.',instagram:'Instagram',other:'Outro canal',save:'Salvar canais',saved:'Canais salvos.'};
 const [logo,setLogo]=useState(null),[logoBusy,setLogoBusy]=useState(false),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const change=(key,value)=>setProfile(p=>({...p,[key]:value}));
 const changeChannel=(key,index,value)=>setChannels(current=>({...current,[key]:current[key].map((entry,i)=>i===index?value:entry)}));
 async function saveChannels(event){
  event.preventDefault();setChannelBusy(true);setChannelMessage('');
  try{const response=await fetch('/api/club/sales-channels',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(channels)}),data=await response.json();if(!response.ok)throw Error(data.error||t.clubError);setChannels({instagram:[data.salesChannels.instagram[0]||'',data.salesChannels.instagram[1]||''],shopee:data.salesChannels.shopee,mercadoLivre:data.salesChannels.mercadoLivre,other:[data.salesChannels.other[0]||'',data.salesChannels.other[1]||'',data.salesChannels.other[2]||'']});const refreshed=await fetch('/api/club/me',{cache:'no-store'});if(refreshed.ok)onSave(await refreshed.json());setChannelMessage(channelCopy.saved);}catch(error){setChannelMessage(error.message)}finally{setChannelBusy(false)}
 }
 async function save(event){
  event.preventDefault();if(profile.cpfCnpj&&!validBillingDocument(profile.cpfCnpj)){setMessage(shopText(lang,BILLING_DOCUMENT_ERROR));document.getElementById('partner-billing-document')?.focus();return;}setSaving(true);setMessage('');
  try{
   const response=await fetch('/api/club/profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...profile,country:countryName(profile.countryCode),...(logo===null?{}:logo?{logoData:logo}:{removeLogo:true})})});
   const data=await response.json();if(!response.ok)throw Error(data.error||t.clubError);
   setProfile(data.member);setLogo(null);onSave(data);setMessage(t.partnerProfileSaved);
  }catch(error){setMessage(error.message)}finally{setSaving(false)}
 }
 return <section className="partner-panel" aria-labelledby="profile-title"><header className="partner-panel-heading"><p className="eyebrow">{t.clubArea}</p><h2 id="profile-title">{t.partnerProfile}</h2><p>{t.partnerProfileIntro}</p></header>
 <form className="form-grid partner-profile-form" onSubmit={save} aria-busy={saving}>
 <label>{t.name}<input required maxLength={200} value={profile.name||''} onChange={e=>change('name',e.target.value)}/></label>
 <label>{t.email}<input type="email" value={profile.email} readOnly/><small>{t.partnerEmailHelp}</small></label>
 <label className="full partner-billing-field">{shopText(lang,"CPF ou CNPJ para compras")}<input id="partner-billing-document" name="cpfCnpj" inputMode="numeric" autoComplete="off" maxLength={18} pattern="[0-9]{11}|[0-9]{14}" placeholder={shopText(lang,"CPF ou CNPJ do comprador")} value={profile.cpfCnpj||''} onChange={e=>change('cpfCnpj',e.target.value.replace(/\D/g,''))}/><small>{shopText(lang,"Dado privado, usado para processar seus pagamentos. Não aparece na rede de lojas. Necessário apenas para comprar.")}</small></label>
 <LogoUpload lang={lang} value={logo??profile.logo??''} onChange={setLogo} onBusyChange={setLogoBusy} disabled={saving}/>
 <LocationFields lang={lang} value={profile} required onChange={value=>setProfile(p=>({...p,...value,...(value.countryCode!==p.countryCode&&p.serviceArea?{serviceArea:{scope:'country',countryCode:value.countryCode,stateId:'',cities:[]}}:{})}))}/>
 <label>{t.whatsapp}<input required inputMode="tel" maxLength={15} pattern="[0-9]{7,15}" value={profile.whatsapp||''} onChange={e=>change('whatsapp',e.target.value.replace(/\D/g,''))}/></label>
 <label className="full">{t.partnerInstagram}<input name="instagram" autoCapitalize="none" spellCheck={false} maxLength={1800} placeholder={shopText(lang,"@seuusuario")} value={profile.instagram||''} onChange={e=>change('instagram',e.target.value)}/><small>{t.partnerInstagramHelp}</small></label>
 <label className="full">{t.website}<input type="url" maxLength={1800} value={profile.website||''} onChange={e=>change('website',e.target.value)}/></label>
 {profile.serviceArea?<DeliveryFields key={profile.countryCode} lang={lang} value={profile.serviceArea} onChange={value=>change('serviceArea',value)}/>:<label className="full">{t.delivery}<input maxLength={16000} value={profile.delivery||''} onChange={e=>change('delivery',e.target.value)}/></label>}
 <label className="full">{t.description}<textarea maxLength={2000} value={profile.description||''} onChange={e=>change('description',e.target.value)}/></label>
 <label className="check full"><input type="checkbox" checked={profile.partnershipConsent||false} onChange={e=>change('partnershipConsent',e.target.checked)}/><span>{t.partnership}</span></label>
 {message&&<p className="status-message full" role="status">{message}</p>}
 <div className="full"><button className="button primary" disabled={saving||logoBusy}>{saving?t.clubWait:t.partnerSaveProfile}</button></div>
 </form><section className="partner-sales-channels"><h3>{channelCopy.title}</h3><p>{channelCopy.help}</p><form className="form-grid" onSubmit={saveChannels} aria-busy={channelBusy}>{channels.instagram.map((value,index)=><label key={`instagram-${index}`}>{channelCopy.instagram} {index+1}<input value={value} maxLength={500} autoCapitalize="none" spellCheck={false} placeholder="@usuario ou https://www.instagram.com/usuario/" onChange={event=>changeChannel('instagram',index,event.target.value)}/></label>)}<label>Shopee<input type="url" value={channels.shopee} maxLength={500} placeholder="https://shopee.com.br/..." onChange={event=>setChannels(current=>({...current,shopee:event.target.value}))}/></label><label>Mercado Livre<input type="url" value={channels.mercadoLivre} maxLength={500} placeholder="https://www.mercadolivre.com.br/..." onChange={event=>setChannels(current=>({...current,mercadoLivre:event.target.value}))}/></label>{channels.other.map((value,index)=><label key={`other-${index}`}>{channelCopy.other} {index+1}<input type="url" value={value} maxLength={500} placeholder="https://..." onChange={event=>changeChannel('other',index,event.target.value)}/></label>)}{channelMessage&&<p className="status-message full" role="status">{channelMessage}</p>}<div className="full"><button className="button primary" disabled={channelBusy}>{channelBusy?t.clubWait:channelCopy.save}</button></div></form></section></section>;
}
