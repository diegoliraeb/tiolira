import {keychainCourtesyUntil} from './keychain-grants.mjs';
import {TRIAL_SAINT} from '../lib/keychain-layout.mjs';
import {readRecord} from './store.mjs';
import {subscriptionDashboard} from './maker-subscriptions.mjs';
import {moduleTerm,createModuleOrder,refreshModuleOrder,MODULE_PRICE} from './keychain-payments.mjs';

export const KEYCHAIN_ACCESS='keychains/pilot.json';
export const KEYCHAIN_IMAGE='keychains/click-sanctis-v1.json';

const deny=()=>{throw Object.assign(Error('Acesso ao módulo indisponível.'),{status:403});};

export async function keychainAccess(member){
 const config=(await readRecord(KEYCHAIN_ACCESS))?.data;
 if(config?.enabled===true&&member?.id&&member.id===config.memberId&&member.email&&
  member.email.trim().toLowerCase()===config.email)
  return {enabled:true,pilot:true,full:true,priceCents:MODULE_PRICE};
 // The existing pilot flag never opens either the trial or checkout to partners.
 if(!member?.id||config?.partnersEnabled!==true)return {enabled:false};
 const [commercial,term,courtesyUntil]=await Promise.all([
  subscriptionDashboard(member),moduleTerm(member),keychainCourtesyUntil(member.id)
 ]);
 return {enabled:true,pilot:false,commercial:!!commercial.active,full:!!courtesyUntil||(!!commercial.active&&term.active),courtesyUntil,
  priceCents:MODULE_PRICE,term};
}

export async function requireKeychain(member,saint){
 const access=await keychainAccess(member);
 if(!access.enabled||(!access.full&&saint!==TRIAL_SAINT))deny();
 return access;
}

export async function keychainBilling(member,input,refresh){
 const access=await keychainAccess(member);
 if(!access.enabled||access.pilot)deny();
 if(refresh)await refreshModuleOrder(member);
 else{
  if(!access.commercial||access.courtesyUntil)deny();
  await createModuleOrder(member,input);
 }
 return keychainAccess(member);
}

export async function keychainImage(member){
 await requireKeychain(member);
 const image=(await readRecord(KEYCHAIN_IMAGE))?.data?.webp;
 if(!image)throw Object.assign(Error('Prévia indisponível.'),{status:503});
 return Buffer.from(image,'base64');
}
