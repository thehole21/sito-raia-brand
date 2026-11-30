'use client';
import {useState} from 'react';
export default function OrderLookup(){
 const [code,setCode]=useState(''),[result,setResult]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function search(event){
  event.preventDefault();setBusy(true);setResult(null);setMessage('');
  try{
   const response=await fetch('/api/catalogo/traccia',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code.trim().toUpperCase()})});
   if(!response.ok)throw Error(response.status===404?'Ordine non trovato. Controlla il codice.':'Ricerca temporaneamente indisponibile.');
   setResult(await response.json());
  }catch(e){setMessage(e.message);}finally{setBusy(false);}
 }
 const money=c=>(c/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
 return <details className="order-lookup"><summary>Trova il tuo ordine <span aria-hidden="true">↗</span></summary><div className="tracking-sheet"><form onSubmit={search}><label>Codice ordine<input required maxLength={37} placeholder="R-…" value={code} onChange={e=>setCode(e.target.value)}/></label><button className="service-action" disabled={busy}>{busy?'Ricerca…':'Cerca ordine'}</button></form><p role="status">{message}</p>{result&&<section><h3>{result.status}</h3><p>{new Date(result.date*1000).toLocaleString('it-IT',{timeZone:'Europe/Rome'})}</p><ul>{result.items.map((r,i)=><li key={i}>{r.quantity} × {r.type} {r.name} · {r.finish} · {money(r.amount)}</li>)}</ul><strong>Totale IVA inclusa {money(result.total)}</strong></section>}</div></details>;
}
