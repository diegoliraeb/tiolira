'use client';
import {useState} from 'react';

const statusLabels={creating:'Em criação',pending:'Pendente',overdue:'Em atraso',review:'Conferir cobrança',revoked:'Revogada',cancelled:'Cancelada',failed:'Falhou',expired:'Vencida'};
const date=value=>new Date(value).toLocaleDateString('pt-BR',{timeZone:'America/Maceio'});
export default function AdminKeychainTerms({subscriptions,preview}){
 const [orders,setOrders]=useState(null);
 const [busy,setBusy]=useState(false);
 const [query,setQuery]=useState('');
 const [error,setError]=useState(false);
 const active=new Set(subscriptions.filter(r=>r.active).map(r=>r.memberId));
 async function load(){
  if(preview||busy)return;
  setBusy(true);setError(false);
  try{
   const res=await fetch('/api/admin/chaveiros',{cache:'no-store'});
   if(!res.ok)throw Error();
   setOrders((await res.json()).orders);
  }catch{setError(true);}
  finally{setBusy(false);}
 }
 const rows=orders?.filter(r=>(r.name+' '+r.email).toLowerCase().includes(query.trim().toLowerCase()));
 return <details className="maker-admin-help" onToggle={e=>{if(e.currentTarget.open&&!orders)load()}}>
  <summary>Chaveiros · Anuidades do módulo</summary>
  <p>R$ 12,90 por 12 meses. A renovação é separada da licença comercial. A suspensão do acesso não altera o vencimento do módulo.</p>
  <div className="maker-admin-toolbar">
   <label>Buscar parceiro<input type="search" placeholder="Nome ou e-mail" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <button type="button" className="button outline" disabled={busy||preview} onClick={load}>{busy?'Consultando…':'Atualizar anuidades'}</button>
  </div>
  {error&&<p role="alert">Não foi possível consultar as anuidades.</p>}
  {!error&&rows?.length===0&&<p>Nenhuma cobrança encontrada.</p>}
  {rows?.map(row=><p key={row.id}>
   <strong>{row.name} · {row.email}</strong><br/>
   {row.status==='paid'?(active.has(row.memberId)?'Ativa':'Suspensa por falta de licença comercial'):statusLabels[row.status]}
   {' · '}{row.endsAt?date(row.startsAt)+' até '+date(row.endsAt):'Pedido de '+date(row.createdAt)}
   {' · '}{(row.totalCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
  </p>)}
 </details>;
}
