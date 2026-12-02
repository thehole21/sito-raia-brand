'use client';
import {forwardRef,useImperativeHandle,useRef,useState} from 'react';
import {Package,Search,X,Check} from 'lucide-react';

const phases=['Ricevuto','In lavorazione','Pronto','Spedito'];
const currency=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'});
const money=cents=>currency.format(cents/100);
const date=new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'Europe/Rome'});

export default forwardRef(function OrderLookup(_,ref){
 const dialog=useRef(null), request=useRef(null);
 const [code,setCode]=useState(''),[result,setResult]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function lookup(value){
   const normalized=value.trim().toUpperCase();
   request.current?.abort();
   setCode(normalized);setResult(null);setBusy(false);
   if(!/^(?:R-[0-9A-F]{12}|RAIA-[0-9A-F]{32})$/.test(normalized)){
     setMessage('Inserisci il codice completo ricevuto alla conferma dell’ordine.');return;
   }
   const controller=new AbortController();request.current=controller;
   setBusy(true);setMessage('');
   try{
     const response=await fetch('/api/catalogo/traccia',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({code:normalized})});
     if(!response.ok)throw Error(response.status===404?'Ordine non trovato. Controlla il codice e riprova.':'Servizio temporaneamente indisponibile. Riprova tra poco.');
     setResult(await response.json());
   }catch(error){if(!controller.signal.aborted)setMessage(error instanceof TypeError?'Connessione assente o interrotta. Riprova.':error.message);}
   finally{if(!controller.signal.aborted)setBusy(false);}
 }
 useImperativeHandle(ref,()=>({openOrder(value){dialog.current.showModal();lookup(value);}}));
 const phase=result?phases.indexOf(result.status):-1;
 return <><button type="button" className="track-trigger" onClick={()=>dialog.current.showModal()}><Package size={17}/>Trova il tuo ordine</button>
 <dialog ref={dialog} className="track-dialog" aria-labelledby="track-heading" onClose={()=>{request.current?.abort();setBusy(false);}}><div className="track-head"><h2 id="track-heading">Trova il tuo ordine</h2><button aria-label="Chiudi" onClick={()=>dialog.current.close()}><X size={20}/></button></div>
 <form onSubmit={e=>{e.preventDefault();lookup(code);}}><label htmlFor="track-code">Codice ricevuto alla conferma</label><div><input id="track-code" autoFocus autoComplete="off" spellCheck={false} required maxLength={40} placeholder="R-…" value={code} disabled={busy} onChange={e=>{setCode(e.target.value);setResult(null);setMessage('');}}/><button disabled={busy}><Search size={16}/>{busy?'Ricerca…':'Cerca'}</button></div></form>
 <div role="status">{message|| (result?'Stato ordine: '+result.status:'')}</div>
 {result&&<section aria-label="Dettagli ordine"><div className="track-meta"><strong>{result.code}</strong><time>{date.format(result.date*1000)}</time></div>
 {phase>=0&&<ol className="track-steps">{phases.map((label,i)=><li key={label} data-reached={i<=phase} aria-current={i===phase?'step':undefined}><i>{i<phase&&<Check size={12}/>}</i>{label}</li>)}</ol>}
 <ul className="track-lines">{result.items.map((row,i)=><li key={i}><span><b>{row.type} {row.name}</b><small>{row.quantity} pz · {row.finish}</small></span><strong>{money(row.amount)}</strong></li>)}</ul>
 <div className="track-total"><span>Totale IVA inclusa</span><strong>{money(result.total)}</strong></div></section>}</dialog></>;
});