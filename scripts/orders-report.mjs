import pg from 'pg';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const db=new pg.Client({connectionString:process.env.RAIA_REPORT_DATABASE_URL});
if(!process.env.RAIA_REPORT_DATABASE_URL) throw Error('Configura RAIA_REPORT_DATABASE_URL con accesso privato in sola lettura.');
await db.connect();
let orders;
try {
  ({rows:orders}=await db.query('SELECT reference, created_at, customer, supplier_status, email_status, gross_cents, cost_cents, (SELECT jsonb_agg(x - \'logoData\') FROM jsonb_array_elements(lines) x) AS lines FROM raia_demo_orders ORDER BY created_at DESC'));
} finally {await db.end();}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=c=>(c/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const rows=orders.map(o=>`<tr><td>${esc(o.reference)}<br>${esc(o.created_at.toLocaleString('it-IT',{timeZone:'Europe/Rome'}))}</td><td>${esc(o.customer.name)}<br>${esc(o.customer.email)}</td><td>${o.lines.map(l=>esc(l.quantity+' × '+l.type+' '+l.name+' · '+l.variant+' · '+l.finish)).join('<br>')}</td><td>${esc(o.supplier_status)}<br>Email: ${esc(o.email_status)}</td><td>${money(+o.gross_cents)}</td><td>${money(+o.cost_cents)}</td><td>${money(Math.round(+o.gross_cents/1.22)-Number(o.cost_cents))}</td></tr>`).join('');
const dir=path.join(os.homedir(),'RAIA-report-privati');await fs.mkdir(dir,{recursive:true,mode:0o700});
const file=path.join(dir,'ordini-demo.html');
await fs.writeFile(file,`<!doctype html><meta charset=utf-8><title>RAIA · Ordini demo</title><style>body{font:15px system-ui;background:#f8f5ef;color:#302824;padding:3vw}h1,th{color:#792f40}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:10px;border-bottom:1px solid #d6ccc5}</style><h1>Ordini demo · RAIA</h1><p>${orders.length} richieste · Incasso effettivo 0,00 €</p><table><tr><th>Ordine</th><th>Cliente</th><th>Prodotti</th><th>Stato</th><th>Totale IVA inclusa</th><th>Costo merce Makito netto</th><th>Margine stimato prima delle spese</th></tr>${rows}</table>`,{mode:0o600});console.log(file);
