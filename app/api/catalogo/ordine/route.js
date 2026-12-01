import {settings,visible} from '@/lib/catalog-policy';
import {finishesFor} from '@/lib/print-rates';
import {readShipping} from '@/lib/order-shipping';
import {office} from '@/lib/demo-office';
import {createHash} from 'node:crypto';
import {makitoDemoEnabled} from '@/lib/makito-demo';
import {products,material} from '@/lib/makito-products';
import {retailPrices, purchaseCost} from '@/lib/makito-prices';
export const maxDuration=60;
const error=(msg,status)=>Response.json({error:msg},{status});
const finishes=['Neutro','Scritta','Logo','Scritta e logo'];
export async function POST(req){
  if(!makitoDemoEnabled())return new Response(null,{status:404});
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>4_000_000)return error('Riduci il peso complessivo dei loghi.',413);
  let body;try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{return error('Dati non validi.',400);}
  const {reference,customer,items}=body??{};
  if(!/^RAIA-[A-F0-9]{12}$/.test(reference)||!Array.isArray(items)||!items.length||items.length>100||
    typeof customer?.name!=='string'||!customer.name.trim()||customer.name.length>100||
    typeof customer.email!=='string'||customer.email.length>254||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(customer.email))return error('Verifica i dati del cliente e del carrello.',400);
  const shipping=readShipping(customer.shipping);
  if(!shipping)return error('Completa l’indirizzo di spedizione e verifica il CAP.',400);
  const hash=createHash('sha256').update(JSON.stringify([customer,items])).digest('hex');
  try{
    const [all,prices,policy]=await Promise.all([products(),retailPrices(),settings()]);
    const variants=new Map();
    for(const p of all)for(const v of p.variants||[])variants.set(material(p,v),p);
    const quantities=new Map(),lines=[];
    let net=0,cost=0;
    for(const line of items){
      const {variant,quantity,print,caption,design,logoData}=line||{};
      const p=variants.get(variant);
      if(!p||!variant||!Number.isInteger(quantity)||quantity<1||quantity>99999||!Number.isInteger(print)||print<0||print>3||
        typeof caption!=='string'||caption.length>32||Boolean(caption.trim())!==Boolean(print&1)||
        Boolean(logoData)!==Boolean(print&2)||(logoData && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(logoData))||
        JSON.stringify(design??{}).length>1200)return error('Riga ordine non valida.',400);
      if(!visible(policy,p))return error('Articolo ritirato dal catalogo. Aggiorna il carrello.',409);
      const key=prices.has(variant)?variant:String(p.ref);
      const tier=prices.get(key)?.findLast(t=>t.min<=quantity);
      const base=purchaseCost(key,tier?.min);
      if(!tier||base==null)return error('Prezzo non disponibile per questa quantità.',409);
      const rate=print?finishesFor(policy,String(p.ref))[print-1]:{fee:0,cost:0};
      const unitNet=(policy.fixed[String(p.ref)]??tier.cents)+rate.fee;
      if(line.expected!==unitNet)return error('Prezzo aggiornato. Ricarica il catalogo e seleziona nuovamente l’articolo.',409);
      const amount=unitNet*quantity;
      const supplier=Math.round(base*quantity*100);
      net+=amount;cost+=supplier;
      const sum=(quantities.get(variant)||0)+quantity;
      if(sum>99999)return error('Quantità eccessiva.',400);
      quantities.set(variant,sum);
      lines.push({variant,quantity,name:p.name,type:p.type,finish:finishes[print],printFee:rate.fee,printCost:rate.cost,caption,design,logoData,amount,supplier});
    }
    const vat=Math.round(net*.22),gross=net+vat;
    const result=await office('save',{reference,hash,customer:{name:customer.name.trim(),email:customer.email,shipping},lines,net,vat,gross,cost});
    if(!result.ok)return error('Archivio demo temporaneamente indisponibile.',503);
    return Response.json(await result.json(),{headers:{'Cache-Control':'no-store'}});
  }catch{return error('Registrazione temporaneamente indisponibile. Puoi riprovare con lo stesso carrello.',503);}
}
