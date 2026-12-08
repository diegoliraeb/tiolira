'use client';
import {useEffect,useMemo,useState} from 'react';
import AdminManualAnnual from './AdminManualAnnual';
import AdminCommercialRights from './AdminCommercialRights';
import AdminAnnualSupport from './AdminAnnualSupport';
import {matchesAdminStore} from '../lib/geography.mjs';

const email=value=>String(value||'').trim().toLowerCase();
const date=value=>value?new Date(value).toLocaleDateString('pt-BR',{timeZone:'America/Maceio'}):'—';
const money=value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:value.currency||'BRL'}).format((value.totalCents||0)/100);

export default function AdminPartners({stores,preview,onEdit,onCreate,onExport}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[subscription,setSubscription]=useState('all'),[selectedId,setSelectedId]=useState(null),[tab,setTab]=useState('cadastro');
 const [report,setReport]=useState(null),[member,setMember]=useState(null),[loading,setLoading]=useState(false),[message,setMessage]=useState('');
 async function load(){if(preview)return;setLoading(true);try{const r=await fetch('/api/admin/maker-subscriptions',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível carregar as assinaturas.');setReport(d)}catch(e){setMessage(e.message)}finally{setLoading(false)}}
 useEffect(()=>{load()},[preview]);
 const selected=stores.find(s=>s.id===selectedId)||null;
 const subscriptions=report?.subscriptions||[];
 const subscriptionsById=new Map(subscriptions.map(s=>[s.memberId,s]));
 // IDs are the stable link. E-mail is a fallback only for older store records.
 const licenseFor=store=>subscriptionsById.get(store.id)||subscriptions.find(s=>email(s.email)===email(store.email))||null;
 const rows=useMemo(()=>stores.filter(s=>{const base=matchesAdminStore(s,{query,status,region:'',state:'',city:''});const digits=query.replace(/\D/g,'');return base||digits.length>=3&&String(s.whatsapp||'').replace(/\D/g,'').includes(digits)&&(!status||s.status===status)}).filter(s=>{const license=licenseFor(s);return subscription==='all'||subscription==='active'&&license?.active||subscription==='expired'&&license&&!license.active||subscription==='none'&&!license}),[stores,query,status,subscription,report]);
 const license=selected?licenseFor(selected):null;
 const emailConflict=!!(selected&&license&&email(selected.email)!==email(license.email));
 useEffect(()=>{setMember(null);if(!selected||preview||emailConflict)return;let cancelled=false;fetch('/api/admin/maker-subscriptions/member-search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:selected.email})}).then(r=>r.json()).then(d=>{if(cancelled)return;const exact=d.members?.find(m=>email(m.email)===email(selected.email));setMember(exact||null)}).catch(()=>{});return()=>{cancelled=true}},[selectedId,selected?.email,preview,emailConflict]);
 function select(store){setSelectedId(store.id);setTab('cadastro');setMessage('')}
 return <section className="admin-partners">
  <div className="admin-actions"><button className="button primary" onClick={onCreate}>+ Adicionar participante</button><button className="button outline" onClick={onExport}>Exportar parcerias CSV</button><button className="button outline" onClick={load} disabled={loading||preview}>{loading?'Atualizando…':'Atualizar assinaturas'}</button></div>
  <p className="notice">Cadastros, assinaturas e pagamentos em um só lugar. Uma compra avulsa mantém a própria licença, mesmo sem assinatura ativa.</p>
  <div className="maker-admin-toolbar"><label className="maker-search">Buscar parceiro<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome, e-mail, cidade ou telefone"/></label><label>Situação<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todas</option><option value="approved">Aprovadas</option><option value="pending">Pendentes</option><option value="paused">Pausadas</option><option value="rejected">Não aprovadas</option></select></label><label>Assinatura<select value={subscription} onChange={e=>setSubscription(e.target.value)}><option value="all">Todas</option><option value="active">Ativas</option><option value="expired">Sem vigência</option><option value="none">Sem assinatura</option></select></label></div>
  <p role="status">{rows.length} de {stores.length} parceiros{loading?' · atualizando assinaturas…':''}</p>{message&&<p className="notice" role="alert">{message}</p>}
  <div className="admin-partners-layout"><div className="admin-list" key={`${query}:${status}:${subscription}:${report?.subscriptions?.length||0}`}>{rows.map(s=>{const l=licenseFor(s);return <button type="button" key={s.id} className={`admin-partner-row ${selectedId===s.id?'active':''}`} onClick={()=>select(s)} aria-pressed={selectedId===s.id}><strong>{s.name}</strong><span>{s.email} · {s.city||'Cidade não informada'}</span><small>{l?.active?`Assinatura ativa até ${date(l.validUntil)}`:l?'Assinatura sem vigência':'Sem assinatura registrada'}</small></button>})}{!rows.length&&<p className="admin-empty">Nenhum parceiro corresponde à busca.</p>}</div>
   {selected?<section className="admin-partner-detail" aria-label={`Ficha de ${selected.name}`}><h2>{selected.name}</h2><p>{selected.email} · {selected.whatsapp||'WhatsApp não informado'}</p>{emailConflict&&<p className="notice" role="alert">O e-mail da loja difere do cadastro que possui a assinatura ({license.email}). Confira os dois cadastros antes de alterar o acesso ou a assinatura.</p>}
    <div className="admin-actions" role="tablist" aria-label="Dados do parceiro">{[['cadastro','Cadastro'],['assinatura','Assinatura'],['historico','Histórico']].map(([key,label])=><button type="button" role="tab" aria-selected={tab===key} className={`button ${tab===key?'primary':'outline'}`} key={key} onClick={()=>setTab(key)}>{label}</button>)}</div>
    {tab==='cadastro'&&<div><p><strong>Loja:</strong> {selected.status==='approved'?'Aprovada':selected.status==='pending'?'Pendente':selected.status==='paused'?'Pausada':'Não aprovada'}</p><p><strong>Local:</strong> {[selected.city,selected.state,selected.country].filter(Boolean).join(', ')}</p><p><strong>Publicação:</strong> {selected.consent?'Autorizada':'Não autorizada'}</p><button className="button outline" onClick={()=>onEdit(selected)}>Editar cadastro</button></div>}
    {tab==='assinatura'&&<div><p><strong>Situação:</strong> {license?.active?'Ativa':license?'Sem vigência':'Sem assinatura registrada'}</p><p><strong>Validade:</strong> {date(license?.validUntil)}</p><p><strong>Origem:</strong> {license?.provider||'—'}</p>{license?.memberId&&<AdminCommercialRights memberId={license.memberId} disabled={preview}/>}{license?.provider==='asaas'&&license.recurring&&<AdminAnnualSupport row={license} onRefresh={load} disabled={preview}/>}{member&&!license?.active&&!emailConflict&&<AdminManualAnnual key={member.id} preview={preview} onRefresh={load} initialMember={member}/>}{!member&&!license&&<p>Para ativar manualmente, o parceiro precisa ter uma conta no Clube vinculada a este cadastro.</p>}</div>}
    {tab==='historico'&&<div>{license?.history?.length?license.history.map(p=><div className="maker-history-line" key={p.id}><strong>{p.status} · {money(p)}</strong><p>{date(p.createdAt)} · {p.billingType||p.provider}</p>{p.endsAt&&<small>Validade: {date(p.startsAt)} a {date(p.endsAt)}</small>}{p.manualActivation&&<p>Ativado por {p.manualActivation.actor} · {p.manualActivation.reason}</p>}</div>):<p>Nenhum pagamento ou tentativa de assinatura registrado.</p>}</div>}
   </section>:<section className="admin-partner-detail"><h2>Selecione um parceiro</h2><p>Veja cadastro, validade, pagamentos e ações em uma ficha.</p></section>}
  </div>
 </section>;
}
