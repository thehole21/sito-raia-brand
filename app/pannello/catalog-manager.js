'use client';
import FinishEditor from './finish-editor';
import {finishesFor} from '@/lib/print-rates';
import {useEffect,useMemo,useRef,useState} from 'react';
const currency=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:4});
const euro=c=>currency.format(c/100);
export default function CatalogManager(){
 const [items,setItems]=useState([]),[policy,setPolicy]=useState(null),[group,setGroup]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(0);
 const [section,setSection]=useState('items');
 const counts=useMemo(()=>items.reduce((map,p)=>map.set(p.category,(map.get(p.category)||0)+1),new Map()),[items]);
 const [finish,setFinish]=useState(0);
 const [selected,select]=useState(null),[variants,setVariants]=useState([]),[variant,setVariant]=useState(0),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[message,notify]=useState('');
 const detailCache=useRef(new Map());
 const [reload,refresh]=useState(0);
 useEffect(()=>{const ctrl=new AbortController();fetch('/pannello/listino',{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();setItems(d.items.map(p=>({...p,search:[p.name,p.type,p.ref,p.id].join(' ').toLowerCase()})));setPolicy(d.policy);}).catch(()=>{if(!ctrl.signal.aborted)notify('Listino indisponibile. Riprova.');});return ()=>ctrl.abort();},[reload]);
 useEffect(()=>{if(!selected)return;const ctrl=new AbortController();setVariants([]);setVariant(0);
 const cached=detailCache.current.get(selected.id);
 if(cached && cached.until>Date.now()){setVariants(cached.rows);return;}
 fetch('/pannello/listino?id='+encodeURIComponent(selected.id),{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();const rows=(await r.json()).variants;if(ctrl.signal.aborted)return;const cache=detailCache.current;if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(selected.id,{rows,until:Date.now()+60000});setVariants(rows);}).catch(()=>{if(!ctrl.signal.aborted)notify('Costo Makito indisponibile.');});return ()=>ctrl.abort();},[selected,reload]);
 const groups=useMemo(()=>[...new Set(items.map(p=>p.category))].sort((a,b)=>a.localeCompare(b,'it')),[items]);
 const term=query.trim().toLowerCase();
 const hits=useMemo(()=>items.filter(p=>(!group||p.category===group)&&p.search.includes(term)),[items,group,term]);
 async function save(kind,id,value){
 setBusy(true);notify('');try{const r=await fetch('/pannello/listino',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id,value,version:policy.version})});const d=await r.json();if(!r.ok)throw Error(d.error||'Salvataggio non completato');setPolicy(d);notify('Salvato nel catalogo demo.');}catch(e){notify(e.message);}finally{setBusy(false);}
 }
 function edit(p){requestAnimationFrame(()=>document.querySelector(".mgr-editor")?.scrollIntoView({block:"start"}));setFinish(0);select(p);setDraft(policy.fixed[p.id]==null?'':String(policy.fixed[p.id]/100));notify('');}
 const cents=draft.trim()===''?null:Math.round(Number(draft.replace(',','.'))*100);
 const valid=cents===null||Number.isSafeInteger(cents)&&cents>0&&cents<=10000000;
 return <section className="manager"><header className="catalog-toolbar"><button onClick={()=>{detailCache.current.clear();select(null);notify('');refresh(reload+1);}}>Ricarica</button>
 <nav className="manager-tabs" aria-label="Gestione catalogo">{[['items','Articoli'],['groups','Categorie'],['print','Personalizzazioni']].map(([key,title])=><button key={key} aria-pressed={section===key} onClick={()=>setSection(key)}>{title}</button>)}</nav></header><p role="status">{message}</p>
 {!policy?<p>Caricamento assortimento…</p>:section==='groups'?<div className="category-grid">{groups.map(g=>{const shown=!policy.hiddenGroups.includes(g);return <label className="category-card" key={g}><span><b>{g}</b><small>{counts.get(g)} articoli · {shown?'Visibile':'Nascosta'}</small></span><input type="checkbox" role="switch" aria-label={'Mostra categoria '+g} checked={shown} disabled={busy} onChange={e=>save('group',g,e.target.checked)}/></label>;})}</div>:section==='print'?<FinishEditor key={policy.version} policy={policy} id="*" busy={busy} save={save}/>:<><div className="manager-filter"><label>Categoria<select value={group} onChange={e=>{setGroup(e.target.value);setPage(0);select(null);}}><option value="">Tutte le categorie</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Cerca articolo<input value={query} placeholder="Nome o codice" onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label></div>

 {selected&&<article className="mgr-editor"><header><h3>{selected.type} {selected.name}</h3><button onClick={()=>select(null)}>Chiudi</button></header>
 <label>Colorazione per il confronto costi<select value={variant} onChange={e=>setVariant(Number(e.target.value))}>{variants.map((v,i)=><option key={i} value={i}>{v.label}</option>)}</select></label>
 <label>Prezzo unitario personalizzato, IVA esclusa (€)<input inputMode="decimal" value={draft} placeholder="Automatico" onChange={e=>setDraft(e.target.value)}/></label>
 <p>Un prezzo manuale vale per tutte le varianti e quantità di questo articolo. Lascia vuoto per ripristinare il listino automatico.</p>
 <label>Simula personalizzazione<select value={finish} onChange={e=>setFinish(Number(e.target.value))}>{['Neutro','Scritta','Logo','Scritta + logo'].map((l,i)=><option key={l} value={i}>{l}</option>)}</select></label>
 <div className="unit-scroll"><table><thead><tr>{['Da pezzi','Costo Makito','Oggetto netto','Stampa netta','Costo stampa','Cliente netto','Margine RAIA / pezzo'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{variants[variant]?.tiers.map(t=><tr key={t.min}><td>{t.min}</td><td>{euro(t.cost)}</td><td>{valid?euro(cents??t.cents):'—'}</td><td>{euro(finishesFor(policy,selected.id)[finish-1]?.fee||0)}</td><td>{euro(finishesFor(policy,selected.id)[finish-1]?.cost||0)}</td><td>{valid?euro((cents??t.cents)+(finishesFor(policy,selected.id)[finish-1]?.fee||0)):'—'}</td><td>{valid?euro((cents??t.cents)-t.cost+(finishesFor(policy,selected.id)[finish-1]?.fee||0)-(finishesFor(policy,selected.id)[finish-1]?.cost||0)):'—'}</td></tr>)}</tbody></table></div>
 <small>Margine al netto del costo stampa inserito, prima di spedizione e commissioni.</small> <button disabled={busy||!valid||!variants.some(v=>v.tiers.length)} onClick={()=>save('price',selected.id,cents)}>Applica a tutte le colorazioni</button><FinishEditor key={selected.id+policy.version} policy={policy} id={selected.id} busy={busy} save={save}/></article>}
 <p>{hits.length} articoli</p><div className="mgr-items">{hits.slice(page*18,page*18+18).map(p=><article key={p.id}><label className="mgr-check"><input type="checkbox" aria-label={'Mostra '+p.name} checked={!policy.hiddenIds.includes(p.id)} disabled={busy} onChange={e=>save('item',p.id,e.target.checked)}/><span><b>{p.name}</b> · {p.type}<small>{p.ref} · {p.category}{policy.hiddenGroups.includes(p.category)?' · Categoria nascosta':''}</small></span></label>
 <button onClick={()=>edit(p)}>{policy.fixed[p.id]==null?'Gestisci prezzo':euro(policy.fixed[p.id])+' · Modifica'}</button></article>)}</div>
 <footer><button disabled={page===0} onClick={()=>setPage(page-1)}>Precedente</button> {page+1} / {Math.max(1,Math.ceil(hits.length/18))} <button disabled={(page+1)*18>=hits.length} onClick={()=>setPage(page+1)}>Successiva</button></footer></>}</section>;
}