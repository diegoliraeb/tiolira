import {channelEntries,memberSalesChannels,normalizeSalesChannels,salesChannelRows} from '../lib/sales-channels.mjs';
import {readRecord,updateRecord} from './store.mjs';

export async function updateSalesChannels(member,input){
 const salesChannels=normalizeSalesChannels(input);
 const own=channelEntries(salesChannels).map(channel=>channel.key);
 await updateRecord('club-members.json',old=>{
  const current=old?.members?.find(row=>row.id===member.id&&row.version===member.version);
  if(!current)throw Object.assign(new Error('Entre novamente na sua conta.'),{status:401});
  const used=new Set(old.members.filter(row=>row.id!==member.id).flatMap(row=>channelEntries(memberSalesChannels(row)).map(channel=>channel.key)));
  if(own.some(key=>used.has(key)))throw Object.assign(new Error('Um destes canais já está associado a outro cadastro. Fale com o Tio Lira para conferir.'),{status:409});
  current.salesChannels=salesChannels;
  return old;
 });
 return salesChannels;
}

export async function adminSalesChannelReport(report){
 const record=await readRecord('club-members.json');
 return {channels:salesChannelRows(record?.data?.members||[],report.subscriptions)};
}
