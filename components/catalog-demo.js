'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft, ShoppingBag, X} from 'lucide-react';

const euros = cents => (cents/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const prints = [
  {name:'Articolo neutro', percent:0},
  {name:'Stampa standard', percent:10},
  {name:'Stampa premium', percent:15},
  {name:'Stampa gold', percent:20}
];
function gross(net,print=0){
  return Math.round(net*(100+prints[print].percent)*122/10000);
}
function unit(tiers,qty,print=0){
  const net=tiers?.findLast(t=>t.min<=qty)?.cents;
  return net == null ? null : gross(net,print);
}
function from(product) {
  const prices=product.variants.flatMap(v=>v.tiers.map(t=>t.cents));
  return prices.length ? 'Da '+euros(gross(Math.min(...prices)))+' / pz' : 'Prezzo su richiesta';
}
export default function CatalogDemo(){
  const [query,search]=useState(''), [group,filter]=useState(''), [page,paginate]=useState(1);
  const [data,show]=useState(null), [loading,busy]=useState(true), [error,fail]=useState(''), [retry,refresh]=useState(0);
  const [selected,select]=useState(null), [variant,choose]=useState(''), [qty,quantity]=useState(1);
  const [print,setPrint]=useState(0);
  const [caption,setCaption]=useState(''), [logo,setLogo]=useState(null);
  const objectUrls=useRef(new Set());
  useEffect(()=>{
    const urls=objectUrls.current;
    return ()=>{for(const url of urls)URL.revokeObjectURL(url);};
  },[]);
  function upload(file){
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>5*1024*1024){
      notify('Scegli un PNG, JPG o WebP fino a 5 MB.');return;
    }
    const url=URL.createObjectURL(file);
    objectUrls.current.add(url);
    setLogo({url,name:file.name});notify('');
  }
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
    setCaption('');setLogo(null);setPrint(0);select(p);choose(p?.variants[0]?.code || '');quantity(1);notify('');confirm('');
    dialog.current.showModal();
  }
  function add(){
    const v=selected.variants.find(item=>item.code===variant);
    const artwork=print ? {caption:caption.trim(),logo} : {caption:'',logo:null};
    const old=cart.find(row=>row.variant===variant && row.print===print &&
      row.caption===artwork.caption && row.logo?.url===artwork.logo?.url);
    if(!v || !Number.isInteger(qty) || qty<1 || (old?.quantity || 0)+qty>99999) {
      notify('Verifica la quantità richiesta.');return;
    }
    reference.current='';
    update(old?cart.map(row=>row===old?{...row,quantity:row.quantity+qty}:row):
      [...cart,{id:crypto.randomUUID(),...artwork,variant,print,quantity:qty,name:selected.name,label:v.label,tiers:v.tiers}]);
    select(null);notify('');
  }
  async function submit(){
    send(true);notify('');
    reference.current ||= 'RAIA-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
    try {
      const quantities=new Map();
      for(const row of cart) quantities.set(row.variant,(quantities.get(row.variant)||0)+row.quantity);
      if([...quantities.values()].some(n=>n>99999))throw Error('Quantità massima per variante: 99.999 pezzi.');
      const res=await fetch('/api/catalogo/ordine',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({reference:reference.current,items:Array.from(quantities,([variant,quantity])=>({variant,quantity}))})});
      const result=await res.json();
      if(!res.ok) throw Error(result.error);
      confirm({reference:result.reference,rows:cart});update([]);reference.current='';
    } catch(e){notify((e.message || 'Conferma non disponibile')+' · '+reference.current);}
    finally {send(false);}
  }
  const image=selected?.variants.find(v=>v.code===variant)?.image || selected?.image;
  const price = unit(selected?.variants.find(v=>v.code===variant)?.tiers,qty,print);
  const known = cart.every(r=>unit(r.tiers,r.quantity,r.print)!=null);
  const subtotal = cart.reduce((sum,r)=>sum+(unit(r.tiers,r.quantity,r.print)||0)*r.quantity,0);
  return <section className="catalog-demo shell">
    <div className="catalog-demo__ribbon"><span><i/> Ambiente di test Makito</span><span>Prezzi IVA inclusa · Ordini di test</span></div>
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
    <dialog ref={dialog} className={selected?"catalog-dialog product-dialog":"catalog-dialog"} aria-labelledby="product-heading" onCancel={e=>{if(sending)e.preventDefault();}}>
      <button className="catalog-dialog__close" aria-label="Chiudi" disabled={sending} onClick={()=>dialog.current.close()}><X/></button>
      {selected?<><header className="product-head">
        {print>0?<button className="product-back" onClick={()=>{setPrint(0);notify('');}}><ArrowLeft size={15}/> Torna indietro</button>:<small>{selected.type} · {selected.ref}</small>}
        <h2 id="product-heading">{print?'Personalizza '+selected.name:selected.name}</h2>
      </header><div className="product-layout"><figure className="product-proof">
        {image && <img className="product-shot" src={image} alt={selected.name}/>}
        {print>0 && <div className="product-mark">{logo && <img src={logo.url} alt="Il tuo logo"/>}{caption && <strong>{caption}</strong>}</div>}
        {print>0 && <figcaption>Anteprima indicativa</figcaption>}
      </figure><div className="product-fields">
      {print===0?<><label>Variante<select value={variant} onChange={e=>choose(e.target.value)}>{selected.variants.map(v=><option key={v.code} value={v.code}>{v.label} · {v.ref}</option>)}</select></label>
      <label>Quantità<input type="number" min="1" max="99999" value={qty} onChange={e=>quantity(e.target.value===''?'':Number(e.target.value))}/></label></>:
      <><label>Tipo di stampa<select value={print} onChange={e=>setPrint(Number(e.target.value))}>{prints.slice(1).map((option,i)=><option key={option.name} value={i+1}>{option.name} (+{option.percent}%)</option>)}</select></label>
      <label>Scritta<input value={caption} maxLength={32} placeholder="Il tuo testo" onChange={e=>setCaption(e.target.value)}/></label>
      <label>Logo · PNG, JPG o WebP<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{upload(e.target.files[0]);e.target.value='';}}/></label>
      {logo && <button className="product-back" onClick={()=>setLogo(null)}>Rimuovi logo</button>}</>}
      <strong className="product-total">{price!=null ? euros(price)+" / pz · "+euros(price*qty)+" totali" : "Prezzo su richiesta"} <small>IVA inclusa</small></strong>
      <div className="makito-actions"><button className="service-action" disabled={!variant || !Number.isInteger(qty) || qty<1 || qty>99999 || (print>0 && !logo && !caption.trim())} onClick={add}>Aggiungi al carrello</button>
      {!print && <button className="service-action" disabled={!variant || !Number.isInteger(qty) || qty<1 || qty>99999} onClick={()=>setPrint(1)}>Personalizza</button>}</div>
      </div></div></>:
      receipt?<><h2 id="product-heading">Ordine di test confermato.</h2><p>Riferimento cliente Makito <strong>{receipt.reference}</strong></p>{receipt.rows.map(r=><p key={r.id}>{r.quantity} × {r.label} · {prints[r.print].name}</p>)}</>:
      <><h2 id="product-heading">Il tuo carrello.</h2>{!cart.length?<p>Il carrello è vuoto.</p>:<><div className="catalog-demo__rows">{cart.map(row=><div key={row.id}><div><strong>{row.name}</strong><small>{row.label} · {prints[row.print].name}{row.caption && " · "+row.caption}{row.logo && " · "+row.logo.name}</small></div><span>{row.quantity} pz<br/>{unit(row.tiers,row.quantity,row.print)!=null ? euros(unit(row.tiers,row.quantity,row.print)*row.quantity) : "Su richiesta"}</span><button className="catalog-demo__remove" disabled={sending} onClick={()=>{update(cart.filter(r=>r!==row));reference.current='';}}>Rimuovi</button></div>)}</div>
      <p>{count} pezzi · {known ? "Totale articoli "+euros(subtotal)+" IVA inclusa" : "Totale da confermare"}</p><button className="service-action" disabled={sending} onClick={submit}>{sending?'Invio in corso…':'Conferma ordine di test'}</button></>}</>}
      <p role="status">{message}</p>
    </dialog>
  </section>;
}
