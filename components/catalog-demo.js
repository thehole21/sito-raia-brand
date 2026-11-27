'use client';
import {useEffect,useRef,useState} from 'react';
import {ShoppingBag, X} from 'lucide-react';

const euros = cents => (cents/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
function unit(tiers,qty) {return tiers?.findLast(t=>t.min<=qty)?.cents;}
function from(product) {
  const prices=product.variants.flatMap(v=>v.tiers.map(t=>t.cents));
  return prices.length ? 'Da '+euros(Math.min(...prices))+' / pz' : 'Prezzo su richiesta';
}
export default function CatalogDemo(){
  const [query,search]=useState(''), [group,filter]=useState(''), [page,paginate]=useState(1);
  const [data,show]=useState(null), [loading,busy]=useState(true), [error,fail]=useState(''), [retry,refresh]=useState(0);
  const [selected,select]=useState(null), [variant,choose]=useState(''), [qty,quantity]=useState(1);
  const [cart,update]=useState([]), [sending,send]=useState(false), [message,notify]=useState('');
  const [receipt,confirm]=useState(''), dialog=useRef(null), reference=useRef('');
  const count=cart.reduce((sum,row)=>sum+row.quantity,0);
  useEffect(()=>{
    const controller=new AbortController();
    busy(true);fail('');
    const timer=setTimeout(async()=>{
      try {
        const params=new URLSearchParams({q:query,category:group,page:String(page)});
        const res=await fetch('/api/catalogo?'+params,{signal:controller.signal});
        if(!res.ok) throw Error();
        const result=await res.json();
        if(!controller.signal.aborted) show(result);
      } catch {if(!controller.signal.aborted) fail('Al momento il catalogo Makito è indisponibile.');}
      finally {if(!controller.signal.aborted) busy(false);}
    },250);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[query,group,page,retry]);
  function open(p){
    select(p);choose(p?.variants[0]?.code || '');quantity(1);notify('');confirm('');
    dialog.current.showModal();
  }
  function add(){
    const v=selected.variants.find(item=>item.code===variant);
    const old=cart.find(row=>row.variant===variant);
    if(!v || !Number.isInteger(qty) || qty<1 || (old?.quantity || 0)+qty>99999) {
      notify('Verifica la quantità richiesta.');return;
    }
    reference.current='';
    update(old?cart.map(row=>row===old?{...row,quantity:row.quantity+qty}:row):
      [...cart,{variant,quantity:qty,name:selected.name,label:v.label,tiers:v.tiers}]);
    select(null);notify('');
  }
  async function submit(){
    send(true);notify('');
    reference.current ||= 'RAIA-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
    try {
      const res=await fetch('/api/catalogo/ordine',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({reference:reference.current,items:cart.map(({variant,quantity})=>({variant,quantity}))})});
      const result=await res.json();
      if(!res.ok) throw Error(result.error);
      confirm(result.reference);update([]);reference.current='';
    } catch(e){notify((e.message || 'Conferma non disponibile')+' · '+reference.current);}
    finally {send(false);}
  }
  const image=selected?.variants.find(v=>v.code===variant)?.image || selected?.image;
  const price = unit(selected?.variants.find(v=>v.code===variant)?.tiers,qty);
  const known = cart.every(r=>unit(r.tiers,r.quantity)!=null);
  const subtotal = cart.reduce((sum,r)=>sum+(unit(r.tiers,r.quantity)||0)*r.quantity,0);
  function quote(){
    const details = cart.map(r=>r.quantity+' × '+r.label+' · codice '+r.variant).join('\n')+'\n\nPersonalizzazione RAIA (logo, testo o grafica): ';
    sessionStorage.setItem('raia-catalog-brief',details);
    location.assign('/preventivo?servizio=gadget&catalogo=1');
  }
  return <section className="catalog-demo shell">
    <div className="catalog-demo__ribbon"><span><i/> Ambiente di test Makito</span><span>Ordini senza addebito</span></div>
    <header className="catalog-demo__opening"><div><span className="catalog-demo__eyebrow">CATALOGO AZIENDALE</span><h1>Il tuo brand.<br/><em>Ogni giorno.</em></h1></div>
      <button className="service-action" onClick={()=>open(null)}><ShoppingBag size={17}/> Carrello · {count}</button></header>
    <div className="catalog-demo__tools"><label className="catalog-demo__search"><input aria-label="Cerca nel catalogo" type="search" placeholder="Cerca prodotto o codice" value={query} onChange={e=>{search(e.target.value);paginate(1);}}/></label>
      <select aria-label="Categoria" value={group} onChange={e=>{filter(e.target.value);paginate(1);}}><option value="">Tutte le categorie</option>{data?.categories.map(c=><option key={c}>{c}</option>)}</select></div>
    <p role="status">{loading?'Caricamento catalogo…':error || data?.total+' prodotti'}</p>
    {error && <button onClick={()=>refresh(retry+1)}>Riprova</button>}
    {!loading && !error && <><div className="catalog-demo__grid">{data?.items.map(p=><article key={p.id} className="catalog-demo__card">
      <button className="makito-photo" aria-label={'Apri '+p.name} onClick={()=>open(p)}>{p.image && <img loading="lazy" decoding="async" src={p.image} alt={p.type+' '+p.name}/>}</button>
      <div className="catalog-demo__card-body"><span>{p.category} · {p.ref}</span><h2>{p.name}</h2><p>{p.type}</p><strong className="makito-price">{from(p)}</strong><button className="service-action" onClick={()=>open(p)}>Scegli variante</button></div>
    </article>)}</div>{data?.total===0?<p>Prova un altro nome o codice prodotto.</p>:<nav className="makito-pages" aria-label="Pagine del catalogo"><button disabled={page<=1} onClick={()=>paginate(page-1)}>Precedente</button><span>{page} / {data?.pages}</span><button disabled={page>=data?.pages} onClick={()=>paginate(page+1)}>Successiva</button></nav>}</>}
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="product-heading" onCancel={e=>{if(sending)e.preventDefault();}}>
      <button className="catalog-dialog__close" aria-label="Chiudi" disabled={sending} onClick={()=>dialog.current.close()}><X/></button>
      {selected?<><span className="catalog-demo__eyebrow">{selected.type} · {selected.ref}</span><h2 id="product-heading">{selected.name}</h2>
      {image && <img className="makito-detail" src={image} alt={selected.name}/>}<p>{selected.description}</p>
      <label>Variante<select value={variant} onChange={e=>choose(e.target.value)}>{selected.variants.map(v=><option key={v.code} value={v.code}>{v.label} · {v.ref}</option>)}</select></label>
      <label>Quantità<input type="number" min="1" max="99999" value={qty} onChange={e=>quantity(e.target.value===''?'':Number(e.target.value))}/></label>
      <p className="makito-price">{price!=null ? euros(price)+" / pz · "+euros(price*qty)+" per la quantità scelta" : "Prezzo su richiesta"}</p><small>Articolo neutro · IVA esclusa. Puoi richiedere la personalizzazione RAIA dal carrello.</small><button className="service-action" disabled={!variant || !Number.isInteger(qty) || qty<1 || qty>99999} onClick={add}>Aggiungi al carrello</button></>:
      receipt?<><h2 id="product-heading">Ordine di test confermato.</h2><p>Riferimento cliente Makito <strong>{receipt}</strong></p></>:
      <><h2 id="product-heading">Il tuo carrello.</h2>{!cart.length?<p>Il carrello è vuoto.</p>:<><div className="catalog-demo__rows">{cart.map(row=><div key={row.variant}><div><strong>{row.name}</strong><small>{row.label}</small></div><span>{row.quantity} pz<br/>{unit(row.tiers,row.quantity)!=null ? euros(unit(row.tiers,row.quantity)*row.quantity) : "Su richiesta"}</span><button className="catalog-demo__remove" disabled={sending} onClick={()=>{update(cart.filter(r=>r!==row));reference.current='';}}>Rimuovi</button></div>)}</div>
      <p>{count} pezzi · {known ? "Totale articoli "+euros(subtotal)+" IVA esclusa" : "Totale da confermare"}</p><section className="makito-custom"><h3>Il tuo logo su questi prodotti</h3><p>RAIA prepara una proposta per grafica e stampa in base alla quantità e alla posizione del marchio. Il costo della lavorazione viene quotato separatamente prima dell’ordine.</p><button className="service-action" disabled={sending} onClick={quote}>Richiedi personalizzazione a RAIA</button></section><button className="service-action" disabled={sending} onClick={submit}>{sending?'Invio in corso…':'Ordina articoli neutri · test'}</button></>}</>}
      <p role="status">{message}</p>
    </dialog>
  </section>;
}
