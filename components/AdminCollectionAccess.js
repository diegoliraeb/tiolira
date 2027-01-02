'use client';
import AdminMemberEmail from './AdminMemberEmail';
import {useEffect,useState} from 'react';
import '../app/collection-access.css';

const grantDate=value=>new Date(value).toLocaleString('pt-BR',{timeZone:'America/Maceio',dateStyle:'short',timeStyle:'short'});
function KeychainCourtesy({data,busy,onSave}){
 const grants=data.keychainGrants||[];
 const active=grants.find(g=>g.active);
 return <section className="admin-keychain-courtesy" aria-label="Gerador de chaveiros">
  <h3>Gerador de chaveiros</h3>
  <p>Libere todos os chaveiros Click Sanctis por 12 meses, incluindo os lançamentos. A cortesia vale só para o gerador e dispensa a assinatura comercial.</p>
  {data.keychainPaidUntil&&<small>Este parceiro já tem uma anuidade paga até {grantDate(data.keychainPaidUntil)}. A cortesia começa hoje e não prorroga a anuidade.</small>}
  {data.keychainPending&&<small>Há uma cobrança pendente para o gerador. A cortesia mantém essa cobrança em aberto.</small>}
  {active?<div className="admin-access-grant"><div>
   <span className="active">Cortesia ativa até {grantDate(active.validUntil)}</span>
   <small>Liberada em {grantDate(active.grantedAt)} por {active.grantedBy}</small>
  </div><button type="button" className="button outline" disabled={busy} onClick={()=>onSave(false)}>Revogar cortesia</button></div>:
   <button type="button" className="button primary" disabled={busy} onClick={()=>onSave(true)}>Liberar gerador por 12 meses</button>}
  {grants.some(g=>!g.active)&&<details><summary>Histórico de cortesias do gerador</summary>
   {grants.filter(g=>!g.active).map(g=><div className="admin-access-grant" key={g.id}><div>
    <small>Liberada em {grantDate(g.grantedAt)} por {g.grantedBy}</small>
    <span className="revoked">{g.revokedAt?'Revogada em '+grantDate(g.revokedAt)+' por '+g.revokedBy:'Vencida em '+grantDate(g.validUntil)}</span>
   </div></div>)}
  </details>}
 </section>;
}

export default function AdminCollectionAccess({preview}){
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[memberId,setMemberId]=useState(''),[collectionId,setCollectionId]=useState(''),[productId,setProductId]=useState('');
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  if(preview){setLoading(false);return;}
  const controller=new AbortController();setLoading(true);setError('');
  fetch('/api/admin/collection-access?'+new URLSearchParams({q:query,memberId}),{signal:controller.signal,cache:'no-store'}).then(async r=>{const result=await r.json();if(!r.ok)throw Error(result.error||'Não foi possível carregar os acessos.');return result;}).then(result=>{setData(result);setLoading(false);}).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setLoading(false);}});
  return()=>controller.abort();
 },[preview,query,memberId,refresh]);
 function select(id){setMemberId(id);setCollectionId('');setProductId('');setMessage('');setError('');}
 async function save(id,active){
  if(!data?.member||loading||saving)return;
  setSaving(true);setMessage('');setError('');
  try{
   const r=await fetch('/api/admin/collection-access',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({memberId:data.member.id,collectionId:id,active,revision:data.revision})}),result=await r.json();
   if(!r.ok)throw Error(result.error||'Não foi possível salvar.');
   setCollectionId('');setMessage(active?'Coleção liberada sem custo para este parceiro.':'Liberação revogada. Compras já pagas continuam válidas.');setRefresh(n=>n+1);
  }catch(e){setError(e.message);}finally{setSaving(false);}
 }
 async function saveKeychain(active){
  if(!data?.member||memberId!==data.member.id||loading||saving)return;
  const partner=data.member.name+' ('+data.member.email+')';
  if(!window.confirm(active?'Liberar o gerador de chaveiros sem custo por 12 meses para '+partner+'?':'Revogar a cortesia de chaveiros de '+partner+'? Os pagamentos e as outras liberações serão preservados.'))return;
  setSaving(true);setMessage('');setError('');
  try{
   const r=await fetch('/api/admin/keychain-access',{method:'PUT',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({memberId,active,revision:data.keychainRevision})});
   if(!r.ok)throw Error((await r.json()).error||'Não foi possível alterar a cortesia.');
   setMessage(active?'Gerador de chaveiros liberado por 12 meses.':'Cortesia do gerador de chaveiros revogada.');
   setRefresh(n=>n+1);
  }catch(e){setError(e.message);}finally{setSaving(false);}
 }
 async function saveProduct(id,active){
  if(!data?.member||loading||saving)return;
  setSaving(true);setMessage('');setError('');
  try{
   const r=await fetch('/api/admin/product-access',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({memberId:data.member.id,productId:id,active,revision:data.productRevision})}),result=await r.json();
   if(!r.ok)throw Error(result.error||'Não foi possível salvar a obra.');
   setProductId('');setMessage(active?'Obra liberada sem custo para este parceiro. O arquivo e a licença estão disponíveis na área dele.':'Liberação da obra revogada. Compras já pagas continuam válidas.');setRefresh(n=>n+1);
  }catch(e){setError(e.message);}finally{setSaving(false);}
 }
 if(preview)return <p className="notice">Entre na administração conectada ao site para gerenciar os acessos gratuitos dos parceiros.</p>;
 const activeIds=new Set(data?.grants.filter(g=>g.active).map(g=>g.collectionId));
 const choices=data?.collections.filter(c=>!c.free&&!activeIds.has(c.id))||[];
 const activeProductIds=new Set(data?.productGrants?.filter(g=>g.active).map(g=>g.productId));
 const productChoices=data?.products?.filter(p=>!activeProductIds.has(p.id))||[];
 const busy=loading||saving;
 return <div className="admin-access">
  <p className="notice">Escolha um parceiro cadastrado no Clube e libere o gerador de chaveiros, uma obra paga ou uma coleção inteira sem custo. A liberação de uma coleção inclui as obras futuras.</p>
  <form className="admin-access-search" onSubmit={e=>{e.preventDefault();setQuery(search.trim());select('');setRefresh(n=>n+1);}}><label>Buscar parceiro por nome ou e-mail<input type="search" value={search} maxLength={200} onChange={e=>setSearch(e.target.value)} placeholder="Nome ou e-mail do parceiro" disabled={saving}/></label><button className="button outline" disabled={busy}>Buscar</button></form>
  {error&&<p role="alert" className="error-text">{error} <button className="text-link" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Recarregar</button></p>}
  {message&&<p role="status" className="notice">{message}</p>}
  {loading&&<p role="status">Carregando acessos…</p>}
  <div className="admin-access-layout"><section className="admin-access-members" aria-label="Parceiros cadastrados"><h2>Parceiros</h2>{data&&<p>{data.total} encontrado{data.total!==1?'s':''}{data.total>50?' · exibindo os primeiros 50; refine a busca':''}</p>}{data?.members.map(m=><button key={m.id} className={memberId===m.id?'selected':''} aria-pressed={memberId===m.id} disabled={busy} onClick={()=>select(m.id)}><strong>{m.name}</strong><small>{m.email}</small></button>)}{data&&!data.members.length&&<p>Nenhum parceiro encontrado. Ele precisa ter cadastro no Clube.</p>}</section>
  <section className="admin-access-detail" aria-label="Liberações do parceiro">{data?.member&&data.member.id===memberId?<><p className="eyebrow">PARCEIRO SELECIONADO</p><h2>{data.member.name}</h2><p>{data.member.email}</p><AdminMemberEmail key={data.member.id} member={data.member} onSaved={email=>{setSearch(email);setQuery(email);setRefresh(n=>n+1)}}/>
   <KeychainCourtesy data={data} busy={busy} onSave={saveKeychain}/>
   <form onSubmit={e=>{e.preventDefault();if(collectionId)save(collectionId,true);}}><label>Coleção para liberar<select required value={collectionId} disabled={busy} onChange={e=>setCollectionId(e.target.value)}><option value="">Escolha uma coleção</option>{choices.map(c=><option key={c.id} value={c.id}>{c.name} · {c.productCount} {c.productCount===1?'peça':'peças'}</option>)}</select></label><small>As coleções gratuitas para todos já estão disponíveis e não precisam de liberação.</small><button className="button primary" disabled={busy||!collectionId}>{saving?'Salvando…':'Liberar coleção sem custo'}</button></form>
   <form onSubmit={e=>{e.preventDefault();if(productId)saveProduct(productId,true);}}><label>Obra para liberar sem custo<select required value={productId} disabled={busy} onChange={e=>setProductId(e.target.value)}><option value="">Escolha uma obra paga</option>{productChoices.map(p=><option key={p.id} value={p.id}>{p.name} · {p.collectionName}</option>)}</select></label><small>Esta opção libera apenas a obra selecionada, sem registrar uma venda paga nem liberar as demais peças da coleção.</small><button className="button primary" disabled={busy||!productId}>{saving?'Salvando…':'Liberar obra sem custo'}</button></form>
   <h3>Obras liberadas</h3>{!data.productGrants?.length&&<p>Nenhuma obra liberada individualmente para este parceiro.</p>}{data.productGrants?.map(g=><article className="admin-access-grant" key={g.id}><div><strong>{g.productName}</strong><span className={g.active?'active':'revoked'}>{g.active?'Sem custo · ativa':'Revogada'}</span><small>Liberada em {new Date(g.grantedAt).toLocaleString('pt-BR')} por {g.grantedBy}</small>{g.revokedAt&&<small>Revogada em {new Date(g.revokedAt).toLocaleString('pt-BR')} por {g.revokedBy}</small>}</div>{g.active&&<button className="button outline" disabled={busy} onClick={()=>{if(window.confirm('Revogar o acesso gratuito a '+g.productName+' para '+data.member.name+'? Compras pagas não serão alteradas.'))saveProduct(g.productId,false);}}>Revogar acesso</button>}</article>)}
   <h3>Histórico de liberações</h3>{!data.grants.length&&<p>Nenhuma coleção liberada individualmente para este parceiro.</p>}{data.grants.map(g=><article className="admin-access-grant" key={g.id}><div><strong>{g.collectionName}</strong><span className={g.active?'active':'revoked'}>{g.active?'Sem custo · ativa':'Revogada'}</span><small>Liberada em {new Date(g.grantedAt).toLocaleString('pt-BR')} por {g.grantedBy}</small>{g.revokedAt&&<small>Revogada em {new Date(g.revokedAt).toLocaleString('pt-BR')} por {g.revokedBy}</small>}</div>{g.active&&<button className="button outline" disabled={busy} onClick={()=>{if(window.confirm('Revogar o acesso gratuito a '+g.collectionName+' para '+data.member.name+'? Compras pagas não serão alteradas.'))save(g.collectionId,false);}}>Revogar acesso</button>}</article>)}
  </>:<p>Selecione um parceiro para conferir e alterar suas liberações.</p>}</section></div>
 </div>;
}
