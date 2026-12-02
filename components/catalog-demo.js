'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {shippingFields} from '@/lib/order-shipping';
import OrderLookup from './order-lookup';
import starter from '@/lib/catalog-start.json';
const firstPhotos=new Map(starter.items.map(p=>[String(p.id),p.image]));
import {ArrowLeft, ChevronDown, ShoppingBag, X} from 'lucide-react';

const euros = cents => (cents/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const prints=[{name:'Articolo neutro',fee:0},{name:'Solo scritta',fee:100},{name:'Solo logo',fee:200},{name:'Scritta e logo',fee:250}];
const fonts=['Arial','Verdana','Georgia','Tahoma','Trebuchet MS','Times New Roman','Courier New','Impact','Palatino Linotype','Segoe UI'];
const initial={text:{x:50,y:55,size:7,angle:0,font:'Arial',bold:false,italic:false},logo:{x:50,y:40,size:24,angle:0}};

function unit(tiers,qty,print=0,fees){
  const net=tiers?.findLast(t=>t.min<=qty)?.cents;
  return net == null ? null : net+(fees?.[print]??prints[print].fee);
}
function from(product) {
  return product.floor!=null ? 'Da '+euros(product.floor)+' / pz + IVA' : 'Prezzo su richiesta';
}
export default function CatalogDemo({initialItems}){
  const [query,search]=useState(''), [group,filter]=useState(''), [page,paginate]=useState(1);
  const [index,show]=useState(null), [error,fail]=useState(''), [retry,refresh]=useState(0);
  const [selected,select]=useState(null), [variant,choose]=useState(''), [qty,quantity]=useState(1);
  const [editing,setEditing]=useState(false),[layer,setLayer]=useState('text'),[design,setDesign]=useState(initial);
  const tracker=useRef(null),proof=useRef(null),drag=useRef(null),categories=useRef(null);
  function alter(key,values){setDesign(d=>({...d,[key]:{...d[key],...values}}));}
  function artworkProps(key){
    const d=design[key];
    return {className:'proof-layer',tabIndex:0,role:'button','aria-label':key==='text'?'Posizione scritta':'Posizione logo',
      style:{left:d.x+'%',top:d.y+'%',transform:'translate(-50%,-50%) rotate('+d.angle+'deg)',
        ...(key==='logo'?{width:d.size+'%'}:{fontFamily:d.font,fontWeight:d.bold?700:400,fontStyle:d.italic?'italic':'normal',fontSize:d.size+'cqw'})},
      onPointerDown:e=>{setLayer(key);e.currentTarget.setPointerCapture(e.pointerId);drag.current={key,x:e.clientX,y:e.clientY,start:d};},
      onPointerMove:e=>{const a=drag.current;if(a?.key!==key)return;const rect=proof.current.getBoundingClientRect();
        alter(key,{x:Math.min(100,Math.max(0,a.start.x+(e.clientX-a.x)*100/rect.width)),y:Math.min(100,Math.max(0,a.start.y+(e.clientY-a.y)*100/rect.height))});},
      onLostPointerCapture:()=>{drag.current=null;},onKeyDown:e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta){e.preventDefault();alter(key,{x:Math.max(0,Math.min(100,d.x+delta[0])),y:Math.max(0,Math.min(100,d.y+delta[1]))});}}
    };
  }
  const [caption,setCaption]=useState(''), [logo,setLogo]=useState(null);
  const [mode,setMode]=useState(1);
  const print=editing ? mode : 0;
  const textEnabled=editing && mode!==2;
  const logoEnabled=editing && mode!==1;
  const incomplete=(textEnabled && !caption.trim()) || (logoEnabled && !logo);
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
    fail('');
    fetch('/api/catalogo?index=1',{signal:controller.signal}).then(async res=>{
      if(!res.ok)throw Error();
      const {rows,groups}=await res.json();
      const items=rows.map(([id,ref,name,type,group,image,floor])=>({id,ref,name,type,category:groups[group],image:firstPhotos.get(String(id)) || image,floor,
        search:[name,type,ref,id,groups[group]].join(' ').toLocaleLowerCase('it')}));
      if(!controller.signal.aborted)show({groups,items});
    }).catch(()=>{if(!controller.signal.aborted)fail('Catalogo temporaneamente indisponibile.');})
      ;
    return ()=>controller.abort();
  },[retry]);
  const hits=useMemo(()=>{
    const term=query.trim().toLocaleLowerCase('it');
    return (index?.items || initialItems).filter(p=>(!group||p.category===group)&&p.search.includes(term))||[];
  },[index,group,query,initialItems]);
  const data={items:hits.slice((page-1)*12,page*12),total:hits.length,pages:Math.ceil(hits.length/12),categories:index?.groups};
  const details=useRef(new Map()),active=useRef(0);
  async function open(p){
    const sequence=++active.current;
    const cached=details.current.get(p?.id);
    const summary=p;
    p=cached || (p?{...p,variants:[]}:null);
    setMode(1);setCaption('');setLogo(null);setLayer('text');setDesign(initial);setEditing(false);select(p);choose(p?.variants[0]?.code || '');quantity(1);notify('');confirm('');
    dialog.current.showModal();
    if(!summary || cached)return;
    notify('Caricamento varianti…');
    try{
      const res=await fetch('/api/catalogo?id='+encodeURIComponent(summary.id));
      if(!res.ok)throw Error();
      const item=await res.json();
      if(details.current.size>=30)details.current.delete(details.current.keys().next().value);
      details.current.set(summary.id,item);
      if(sequence===active.current && dialog.current.open){select(item);choose(item.variants[0]?.code||'');notify('');}
    }catch{if(sequence===active.current)notify('Varianti indisponibili. Chiudi e riprova.');}
  }
  function add(){
    const v=selected.variants.find(item=>item.code===variant);
    if(incomplete)return;
    const artwork=print ? {caption:textEnabled?caption.trim():'',logo:logoEnabled?logo:null,design} : {caption:'',logo:null};
    const old=cart.find(row=>row.variant===variant && row.print===print && (!print || row.design===design) &&
      row.caption===artwork.caption && row.logo?.url===artwork.logo?.url);
    if(!v || !Number.isInteger(qty) || qty<1 || (old?.quantity || 0)+qty>99999) {
      notify('Verifica la quantità richiesta.');return;
    }
    reference.current='';
    update(old?cart.map(row=>row===old?{...row,quantity:row.quantity+qty}:row):
      [...cart,{id:crypto.randomUUID(),...artwork,variant,print,quantity:qty,name:selected.name,label:v.label,tiers:v.tiers,fees:selected.fees}]);
    select(null);notify('');
  }
  const [guest,setGuest]=useState({name:'',email:'',shipping:{street:'',postcode:'',city:'',country:'Italia'}});
  async function submit(event){
    event.preventDefault();
    send(true);notify('');
    reference.current ||= 'RAIA-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
    try {
      const items=[];
      for(const row of cart){
        let logoData=null;
        if(row.logo){
          const blob=await (await fetch(row.logo.url)).blob();
          logoData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
        }
        items.push({expected:unit(row.tiers,row.quantity,row.print,row.fees),variant:row.variant,quantity:row.quantity,print:row.print,caption:row.caption||'',design:row.design,logoData});
      }
      const payload=JSON.stringify({reference:reference.current,customer:guest,items});
      if(new Blob([payload]).size>4000000)throw Error('Riduci il peso complessivo dei loghi prima di inviare.');
      const res=await fetch('/api/catalogo/ordine',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
      const result=await res.json();
      if(!res.ok) throw Error(result.error);
      confirm({reference:result.reference,rows:cart});update([]);reference.current='';
    } catch(e){notify((e.message || 'Conferma non disponibile')+' · '+reference.current);}
    finally {send(false);}
  }
  const image=selected?.variants.find(v=>v.code===variant)?.image || selected?.image;
  const price = unit(selected?.variants.find(v=>v.code===variant)?.tiers,qty,print,selected?.fees);
  const known = cart.every(r=>unit(r.tiers,r.quantity,r.print,r.fees)!=null);
  const subtotal = cart.reduce((sum,r)=>sum+(unit(r.tiers,r.quantity,r.print,r.fees)||0)*r.quantity,0);
  return <section className="catalog-demo shell">
    <div className="catalog-demo__ribbon"><span><i/> Ambiente di test Makito</span><span>Prezzi IVA esclusa · Ordini di test</span></div>
    <header className="catalog-demo__opening"><div><span className="catalog-demo__eyebrow">CATALOGO AZIENDALE</span><div className="page-opening catalog-title"><h1>Il tuo brand,<br/><em>ogni giorno.</em></h1></div></div>
      <button className="service-action floating-cart" onClick={()=>open(null)}><ShoppingBag size={17}/> Carrello · {count}</button><OrderLookup ref={tracker}/></header>
    
    <div className="catalog-demo__tools"><label className="catalog-demo__search"><input aria-label="Cerca nel catalogo" type="search" placeholder="Cerca prodotto o codice" value={query} onChange={e=>{search(e.target.value);paginate(1);}}/></label>
      <details className="category-picker" ref={categories} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;}} onKeyDown={e=>{if(e.key==='Escape'){categories.current.open=false;categories.current.querySelector('summary').focus();}}}><summary>{group||'Tutte le categorie'} <ChevronDown size={16} aria-hidden="true"/></summary><div>{['',...(data?.categories||[])].map(c=><button key={c} aria-pressed={group===c} onClick={()=>{filter(c);paginate(1);categories.current.open=false;categories.current.querySelector('summary').focus();}}>{c||'Tutte le categorie'}</button>)}</div></details></div>
    <p role="status">{error || data.total+' prodotti'}</p>
    {error && <button onClick={()=>refresh(retry+1)}>Riprova</button>}
    {<><div className="catalog-demo__grid">{data?.items.map(p=><article key={p.id} className="catalog-demo__card">
      <button className="makito-photo" aria-label={'Apri '+p.name} onClick={()=>open(p)}>{p.image && <img loading="lazy" decoding="async" src={p.image} alt={p.type+' '+p.name}/>}</button>
      <div className="catalog-demo__card-body"><span>{p.category} · {p.ref}</span><h2>{p.name}</h2><p>{p.type}</p><strong className="makito-price">{index?from(p):"Prezzo in aggiornamento"}</strong><button className="service-action" onClick={()=>open(p)}>Scegli variante</button></div>
    </article>)}</div>{data?.total===0?<p>Prova un altro nome o codice prodotto.</p>:<nav className="makito-pages" aria-label="Pagine del catalogo"><button disabled={page<=1} onClick={()=>paginate(page-1)}>Precedente</button><span>{page} / {data?.pages}</span><button disabled={page>=data?.pages} onClick={()=>paginate(page+1)}>Successiva</button></nav>}</>}
    <dialog ref={dialog} className={selected?"catalog-dialog product-dialog":"catalog-dialog"} aria-labelledby="product-heading" onCancel={e=>{if(sending)e.preventDefault();}}>
      <button className="catalog-dialog__close" aria-label="Chiudi" disabled={sending} onClick={()=>dialog.current.close()}><X/></button>
      {selected?<><header className="product-head">
        {editing?<button className="product-back" onClick={()=>{setEditing(false);notify('');}}><ArrowLeft size={15}/> Torna indietro</button>:<small>{selected.type} · {selected.ref}</small>}
        <h2 id="product-heading">{editing?'Personalizza '+selected.name:selected.name}</h2>
      </header><div className="product-layout"><figure className="product-proof" ref={proof}>
        {image && <img className="product-shot" src={image} alt={selected.name}/>}
        {editing && <>{logoEnabled && logo && <span {...artworkProps('logo')}><img draggable="false" src={logo.url} alt="Il tuo logo"/></span>}{textEnabled && caption.trim() && <span {...artworkProps('text')}>{caption}</span>}</>}
        {editing && <figcaption>Anteprima indicativa</figcaption>}
      </figure><div className="product-fields">
      {!editing?<><label>Variante<select value={variant} onChange={e=>choose(e.target.value)}>{selected.variants.map(v=><option key={v.code} value={v.code}>{v.label} · {v.ref}</option>)}</select></label>
      <label>Quantità<input type="number" min="1" max="99999" value={qty} onChange={e=>quantity(e.target.value===''?'':Number(e.target.value))}/></label></>:
      <><div className="layer-switch print-modes" role="group" aria-label="Tipo di personalizzazione">{['Scritta','Logo','Scritta + logo'].map((title,i)=><button key={title} aria-pressed={mode===i+1} onClick={()=>{setMode(i+1);setLayer(i===1?'logo':'text');notify('');}}>{title}<small>+{euros(selected.fees?.[i+1]??prints[i+1].fee)}</small></button>)}</div>
      {mode===3 && <div className="layer-switch edit-layer" role="group" aria-label="Elemento da modificare">{[['text','Scritta'],['logo','Logo']].map(([key,title])=><button key={key} aria-pressed={layer===key} onClick={()=>setLayer(key)}>Modifica {title.toLowerCase()}</button>)}</div>}
      {layer==='text'?<><label>Scritta<input value={caption} maxLength={32} placeholder="Il tuo testo" onChange={e=>setCaption(e.target.value)}/></label>
      <div className="type-tools"><select aria-label="Carattere" value={design.text.font} onChange={e=>alter('text',{font:e.target.value})}>{fonts.map(f=><option key={f}>{f}</option>)}</select>{[['bold','Grassetto','B'],['italic','Corsivo','I']].map(([key,label,icon])=><button key={key} aria-label={label} aria-pressed={design.text[key]} onClick={()=>alter('text',{[key]:!design.text[key]})}>{icon}</button>)}</div></>:
      <><label>Logo · PNG, JPG o WebP<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{upload(e.target.files[0]);e.target.value='';}}/></label>{logo && <button className="product-back" onClick={()=>setLogo(null)}>Rimuovi logo</button>}</>}
      <div className="scale-tools"><label>Dimensione<input type="range" min={layer==='text'?2:5} max={layer==='text'?18:80} value={design[layer].size} onChange={e=>alter(layer,{size:Number(e.target.value)})}/></label>
      <label>Rotazione · {design[layer].angle}°<input type="range" min="-180" max="180" value={design[layer].angle} onChange={e=>alter(layer,{angle:Number(e.target.value)})}/></label></div>
      <small>{prints[print].name} · +{euros(selected.fees?.[print]??prints[print].fee)} / pz</small></>}
      <strong className="product-total">{price!=null ? euros(price)+" / pz · "+euros(price*qty)+" totali" : "Prezzo su richiesta"} <small>+ IVA</small></strong>
      <div className="makito-actions"><button className="service-action" disabled={!variant || !Number.isInteger(qty) || qty<1 || qty>99999 || incomplete} onClick={add}>Aggiungi al carrello</button>
      {!editing && <button className="service-action" disabled={!variant || !Number.isInteger(qty) || qty<1 || qty>99999} onClick={()=>setEditing(true)}>Personalizza</button>}</div>
      </div></div></>:
      receipt?<><h2 id="product-heading">Ordine di test confermato.</h2><p>Conserva questo codice per la sezione «Trova il tuo ordine» <strong>{receipt.reference}</strong></p><button className="service-action" onClick={()=>{dialog.current.close();tracker.current.openOrder(receipt.reference);}}>Segui questo ordine</button>{receipt.rows.map(r=><p key={r.id}>{r.quantity} × {r.label} · {prints[r.print].name}</p>)}</>:
      <><h2 id="product-heading">Il tuo carrello.</h2>{!cart.length?<p>Il carrello è vuoto.</p>:<><div className="catalog-demo__rows">{cart.map(row=><div key={row.id}><div><strong>{row.name}</strong><small>{row.label} · {prints[row.print].name}{row.caption && " · "+row.caption}{row.logo && " · "+row.logo.name}</small></div><span>{row.quantity} pz<br/>{unit(row.tiers,row.quantity,row.print,row.fees)!=null ? euros(unit(row.tiers,row.quantity,row.print,row.fees)*row.quantity) : "Su richiesta"}</span><button className="catalog-demo__remove" disabled={sending} onClick={()=>{update(cart.filter(r=>r!==row));reference.current='';}}>Rimuovi</button></div>)}</div>
      <div className="checkout-taxes"><span>{count} pezzi · Imponibile <b>{known?euros(subtotal):"Da confermare"}</b></span><span>IVA 22% <b>{known?euros(Math.round(subtotal*.22)):"—"}</b></span><strong>Totale IVA inclusa <b>{known?euros(subtotal+Math.round(subtotal*.22)):"—"}</b></strong></div><form onSubmit={submit}><h3>Ordina come ospite</h3><label>Nome o azienda<input required maxLength={100} autoComplete="name" value={guest.name} onChange={e=>setGuest({...guest,name:e.target.value})}/></label><label>Email di contatto<input required type="email" autoComplete="email" maxLength={254} value={guest.email} onChange={e=>setGuest({...guest,email:e.target.value})}/></label><fieldset className="checkout-shipping"><legend>Indirizzo di spedizione</legend>{shippingFields.map(f=><label key={f.key}>{f.label}<input required autoComplete={"shipping "+f.autocomplete} maxLength={f.max} value={guest.shipping[f.key]} pattern={f.key==="postcode" && /^(italia|italy|it)$/i.test(guest.shipping.country.trim())?"[0-9]{5}":undefined} onChange={e=>setGuest({...guest,shipping:{...guest.shipping,[f.key]:e.target.value}})}/></label>)}</fieldset><div className="makito-custom"><strong>Pagamento</strong><small>Ambiente di prova · nessun addebito</small></div><button type="submit" className="service-action" disabled={sending || !known}>{sending?'Invio in corso…':'Conferma ordine di test'}</button></form></>}</>}
      <p role="status">{message}</p>
    </dialog>
  </section>;
}