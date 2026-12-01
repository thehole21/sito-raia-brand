'use client';
import {useState} from 'react';
import {finishesFor} from '@/lib/print-rates';
export default function FinishEditor({policy,id,busy,save}){
 const [rows,setRows]=useState(()=>finishesFor(policy,id).map(r=>({fee:String(r.fee/100),cost:String(r.cost/100)})));
 const cents=s=>s.trim()===''?NaN:Math.round(Number(s.replace(',','.'))*100);
 const payload=rows.map(r=>({fee:cents(r.fee),cost:cents(r.cost)}));
 const valid=payload.every(r=>Object.values(r).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000));
 function update(i,k,v){setRows(rows.map((r,j)=>i===j?{...r,[k]:v}:r));}
 return <details className="mgr-finish"><summary>{id==='*'?'Tariffe generali di personalizzazione':'Tariffe di stampa per questo articolo'}</summary>
 <p>Importi per pezzo, IVA esclusa. Le tariffe specifiche dell’articolo hanno precedenza su quelle generali.</p>
 {['Scritta','Logo','Scritta + logo'].map((name,i)=><div key={name}><b>{name}</b>{[['fee','Prezzo cliente €'],['cost','Costo interno RAIA €']].map(([key,title])=><label key={key}>{title}<input inputMode="decimal" aria-label={name+' '+title} value={rows[i][key]} onChange={e=>update(i,key,e.target.value)}/></label>)}<small>Margine stampa {valid?((payload[i].fee-payload[i].cost)/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'}):'—'}</small></div>)}
 <button disabled={busy||!valid} onClick={()=>save('finish',id,payload)}>Salva tariffe</button> {policy.printing?.[id]&&<button disabled={busy} onClick={()=>save('finish',id,null)}>Ripristina tariffe {id==='*'?'iniziali':'generali'}</button>}</details>;
}
