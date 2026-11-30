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
 const orders=await overview(),net=o=>o.net??Math.round(o.gross/1.22);
 const sum=fn=>orders.reduce((s,o)=>s+fn(o),0);
 return <main className="office-shell"><header><div><small>RAIA / UFFICIO DEMO</small><h1>Gli <em>ordini.</em></h1></div><form method="post" action="/pannello/api">{user} <button name="action" value="logout">Esci</button></form></header>
 <section className="office-metrics">{[['Ordini',orders.length],['Imponibile',money(sum(net))],['IVA',money(sum(o=>o.gross-net(o)))],['Totale simulato',money(sum(o=>o.gross))],['Costo merce Makito',money(sum(o=>o.cost))],['Margine prima delle spese',money(sum(o=>net(o)-o.cost))]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</section>
 <h2>Registro ordini</h2>{!orders.length&&<p>Gli ordini di prova compariranno qui.</p>}{orders.map(o=><details className="office-order" key={o.code}><summary><strong>{o.customer.name}</strong><span>{date(o.date)}</span><b>{o.status}</b><strong>{money(o.gross)}</strong></summary><p>{o.code} · {o.customer.email}</p>
 {o.lines.map((l,i)=><p key={i}>{l.quantity} × {l.type} {l.name} · {l.finish} {l.design&&<a href={'/pannello/api?code='+o.code+'&line='+i}>Scheda grafica</a>} {l.hasLogo&&<a href={'/pannello/api?asset=logo&code='+o.code+'&line='+i}>Scarica logo</a>}</p>)}
 <dl>{[['Imponibile',net(o)],['IVA',o.gross-net(o)],['Totale IVA inclusa',o.gross],['Costo Makito',o.cost],['Margine prima delle spese',net(o)-o.cost],['Incasso effettivo',0]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{money(v)}</dd></div>)}</dl>
 <form method="post" action="/pannello/api"><input hidden name="code" value={o.code} readOnly/><label>Stato ordine<select name="status" defaultValue={o.status}>{states.map(s=><option key={s}>{s}</option>)}</select></label><button name="action" value="status">Salva stato</button></form></details>)}</main>;
}
