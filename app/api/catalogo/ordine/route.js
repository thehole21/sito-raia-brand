import pg from 'pg';
import {createHash} from 'node:crypto';
import {makitoDemoEnabled} from '@/lib/makito-demo';
import {makitoToken} from '@/lib/makito-api';
import {products,material} from '@/lib/makito-products';
import {retailPrices, purchaseCost} from '@/lib/makito-prices';
import {sendReceipt} from '@/lib/order-mail';
export const maxDuration=60;
let db;
const error=(msg,status)=>Response.json({error:msg},{status});
const finishes=['Neutro','Scritta','Logo','Scritta e logo'];
export async function POST(req){
  if(!makitoDemoEnabled())return new Response(null,{status:404});
  if(!process.env.RAIA_ORDERS_DATABASE_URL)return error('Archivio ordini demo in configurazione. Il carrello è disponibile.',503);
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>4_000_000)return error('Riduci il peso complessivo dei loghi.',413);
  let body;try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{return error('Dati non validi.',400);}
  const {reference,customer,items}=body??{};
  if(!/^RAIA-[A-F0-9]{12}$/.test(reference)||!Array.isArray(items)||!items.length||items.length>100||
    typeof customer?.name!=='string'||!customer.name.trim()||customer.name.length>100||
    typeof customer.email!=='string'||customer.email.length>254||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(customer.email))return error('Verifica i dati del cliente e del carrello.',400);
  const hash=createHash('sha256').update(JSON.stringify([customer,items])).digest('hex');
  try{
    db??=new pg.Pool({connectionString:process.env.RAIA_ORDERS_DATABASE_URL,max:2,connectionTimeoutMillis:4000});
    const [all,prices]=await Promise.all([products(),retailPrices()]);
    const variants=new Map();
    for(const p of all)for(const v of p.variants||[])variants.set(material(p,v),p);
    const quantities=new Map(),lines=[];
    let gross=0,cost=0;
    for(const line of items){
      const {variant,quantity,print,caption,design,logoData}=line||{};
      const p=variants.get(variant);
      if(!p||!variant||!Number.isInteger(quantity)||quantity<1||quantity>99999||!Number.isInteger(print)||print<0||print>3||
        typeof caption!=='string'||caption.length>32||Boolean(caption.trim())!==Boolean(print&1)||
        Boolean(logoData)!==Boolean(print&2)||(logoData && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(logoData))||
        JSON.stringify(design??{}).length>1200)return error('Riga ordine non valida.',400);
      const key=prices.has(variant)?variant:String(p.ref);
      const tier=prices.get(key)?.findLast(t=>t.min<=quantity);
      const base=purchaseCost(key,tier?.min);
      if(!tier||base==null)return error('Prezzo non disponibile per questa quantità.',409);
      const amount=(Math.round(tier.cents*1.22)+[0,100,200,250][print])*quantity;
      const supplier=Math.round(base*quantity*100);
      gross+=amount;cost+=supplier;
      const sum=(quantities.get(variant)||0)+quantity;
      if(sum>99999)return error('Quantità eccessiva.',400);
      quantities.set(variant,sum);
      lines.push({variant,quantity,name:p.name,type:p.type,finish:finishes[print],caption,design,logoData,amount,supplier});
    }
    const saved=await db.query('INSERT INTO raia_demo_orders(reference,fingerprint,customer,lines,gross_cents,cost_cents) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING reference',[reference,hash,customer,JSON.stringify(lines),gross,cost]);
    if(!saved.rowCount){
      const previous=(await db.query('SELECT fingerprint,supplier_status FROM raia_demo_orders WHERE reference=$1',[reference])).rows[0];
      if(previous?.fingerprint===hash && previous.supplier_status==='confermato')return Response.json({reference});
      return error('Riferimento già registrato. Verifica lo stato con RAIA.',409);
    }
    const result=await fetch('https://apis.makito.es/orders',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+await makitoToken(),'Content-Type':'application/json'},body:JSON.stringify({customerOrder:reference,items:Array.from(quantities,([variant,quantity])=>({variant,quantity}))}),signal:AbortSignal.timeout(20000)});
    if(!result.ok)return error('Richiesta archiviata. Conferma Makito da verificare.',502);
    await db.query("UPDATE raia_demo_orders SET supplier_status='confermato' WHERE reference=$1",[reference]);
    let mail='inviata';
    try{await sendReceipt(customer.email,reference,lines,gross);}catch{mail='da_inviare';}
    await db.query('UPDATE raia_demo_orders SET email_status=$1 WHERE reference=$2',[mail,reference]);
    return Response.json({reference,mail});
  }catch{return error('Conferma non disponibile. Conserva il riferimento per la verifica.',503);}
}
