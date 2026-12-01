import UnitEconomics from './unit-economics';
import OfficeViews from './office-views';
import {notFound} from 'next/navigation';
import {session} from '@/lib/demo-auth';
import {overview,states} from '@/lib/demo-office';
import {makitoDemoEnabled} from '@/lib/makito-demo';
import './office.css';
export const dynamic='force-dynamic';
export const metadata={title:'Area ordini · RAIA',robots:{index:false,follow:false}};
const money=c=>(c/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const date=t=>new Date(t*1000).toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'});
export default async function Office({searchParams}){
 if(!makitoDemoEnabled())notFound();
 const user=await session();
 if(!user)return <main className="office-shell office-entry"><aside><small>RAIA / UFFICIO</small><h1>Area<br/><em>ordini.</em></h1><p>Gestione del catalogo demo</p></aside><form action="/pannello/api" method="post"><h2>Accedi al pannello</h2><input hidden name="action" value="login" readOnly/><label>Nome utente<input name="user" autoComplete="username" required/></label><label>Password<input name="password" type="password" autoComplete="current-password" required/></label>{(await searchParams)?.errore&&<p role="alert">Controlla nome utente e password.</p>}<button>Accedi →</button></form></main>;
 const orders=await overview();
 const stats=(await searchParams)?.vista==='statistiche';
 const groups=states.map(status=>({status,rows:orders.filter(o=>o.status===status)}));
 const active=orders.filter(o=>o.status!=='Annullato');
 const net=o=>o.net??Math.round(o.gross/1.22);
 const work=o=>o.lines.reduce((total,line)=>total+(line.printCost??0)*line.quantity,0);
 const sum=fn=>active.reduce((s,o)=>s+fn(o),0);
 const products=new Map();
 for(const order of active)for(const line of order.lines){
   const label=[line.type,line.name].filter(Boolean).join(' ');
   products.set(label,(products.get(label)||0)+line.quantity);
 }
 const ranking=[...products].sort((a,b)=>b[1]-a[1]).slice(0,5);
 return <OfficeViews initialStats={stats} user={user} statistics={<><section className="ops-stats">{[['Totale simulato',sum(o=>o.gross)],['Imponibile',sum(net)],['IVA',sum(o=>o.gross-net(o))],['Merce Makito',sum(o=>o.cost)],['Margine prima delle spese',sum(o=>net(o)-o.cost)],['Costo lavorazione registrato',sum(work)],['Margine dopo la stampa',sum(o=>net(o)-o.cost-work(o))],['Incasso effettivo',0]].map(([label,value])=><article key={label}><small>{label}</small><strong>{money(value)}</strong></article>)}</section>
 <p>Importi calcolati su {active.length} ordini di prova attivi. Annullati: {orders.length-active.length}.</p>
 {active.length>0&&<UnitEconomics orders={active}/>}<section className="ops-analysis"><div><h2>Prodotti per quantità</h2>{!ranking.length&&<p>Nessun articolo ordinato.</p>}{ranking.map(([label,n])=><div className="ops-bar" key={label}><span>{label}</span><b>{n} pz</b><meter min={0} max={ranking[0][1]} value={n}/></div>)}</div><div><h2>Ordini per stato</h2>{groups.map(g=><div className="ops-bar" key={g.status}><span>{g.status}</span><b>{g.rows.length}</b><meter min={0} max={orders.length||1} value={g.rows.length}/></div>)}</div></section></>}>
<nav className="ops-counts" aria-label="Vai allo stato">{groups.map((g,i)=><a key={g.status} href={'#stato-'+i}><strong>{g.rows.length}</strong>{g.status}</a>)}</nav>{groups.map((g,i)=><section className="ops-lane" id={'stato-'+i} key={g.status}><header><h2>{g.status}</h2><span>{g.rows.length}</span></header>{g.rows.length?g.rows.map(o=><details className="office-order" key={o.code}><summary><strong>{o.customer.name}</strong><span>{date(o.date)}</span><b>{o.status}</b><strong>{money(o.gross)}</strong></summary><p>{o.code} · {o.customer.email}</p>{o.customer.shipping&&<address><strong>Spedire a {o.customer.name}</strong><br/>{o.customer.shipping.street}<br/>{o.customer.shipping.postcode} {o.customer.shipping.city} · {o.customer.shipping.country}</address>}
 {o.lines.map((l,i)=><p key={i}>{l.quantity} × {l.type} {l.name} · {l.finish} {l.design&&<a href={'/pannello/api?code='+o.code+'&line='+i}>Scheda grafica</a>} {l.hasLogo&&<a href={'/pannello/api?asset=logo&code='+o.code+'&line='+i}>Scarica logo</a>}</p>)}
 <UnitEconomics orders={[o]}/><dl>{[['Imponibile',net(o)],['IVA',o.gross-net(o)],['Totale IVA inclusa',o.gross],['Costo Makito',o.cost],['Margine prima delle spese',net(o)-o.cost],['Costo lavorazione registrato',work(o)],['Margine dopo la stampa',net(o)-o.cost-work(o)],['Incasso effettivo',0]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{money(v)}</dd></div>)}</dl>
 <form method="post" action="/pannello/api"><input hidden name="code" value={o.code} readOnly/><label>Stato ordine<select name="status" defaultValue={o.status}>{states.map(s=><option key={s}>{s}</option>)}</select></label><button name="action" value="status">Salva stato</button></form><details className="office-delete"><summary>Elimina ordine</summary><p>Eliminare definitivamente questo ordine e la grafica associata? Anche il codice di tracking verrà disattivato.</p><form method="post" action="/pannello/api"><input type="hidden" name="code" value={o.code}/><input type="hidden" name="confirm" value="yes"/><button name="action" value="delete">Conferma eliminazione</button></form></details></details>):<p>Nessun ordine in questo stato.</p>}</section>)}</OfficeViews>;
}
