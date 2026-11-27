import { makitoDemoEnabled } from '@/lib/makito-demo';
import { makitoToken } from '@/lib/makito-api';
import { products, material } from '@/lib/makito-products';
export const maxDuration = 60;
export async function POST(request) {
  if (!makitoDemoEnabled()) return new Response(null,{status:404});
  const input = await request.json().catch(()=>null);
  if (!/^RAIA-[A-F0-9]{12}$/.test(input?.reference) || !Array.isArray(input.items) ||
      !input.items.length || input.items.length>100) return new Response(null,{status:400});
  try {
    const all = await products();
    const valid = new Set(all.flatMap(p=>(p.variants || []).map(v=>material(p,v))).filter(Boolean));
    const items = [];
    for (const row of input.items) {
      if (!valid.has(row?.variant) || !Number.isSafeInteger(row.quantity) || row.quantity<1 || row.quantity>99999)
        return Response.json({error:'Controlla variante e quantità.'},{status:400});
      items.push({variant:row.variant,quantity:row.quantity});
    }
    const result = await fetch('https://apis.makito.es/orders',{
      method:'POST',redirect:'error',headers:{Authorization:'Bearer '+await makitoToken(),'Content-Type':'application/json'},
      body:JSON.stringify({customerOrder:input.reference,items}),signal:AbortSignal.timeout(25000)});
    if (!result.ok) return Response.json({error:'Makito non ha confermato l’ordine di test.',status:result.status},{status:502});
    return Response.json({reference:input.reference});
  } catch {return Response.json({error:'Conferma non disponibile. Verifica il riferimento prima di ripetere l’ordine.'},{status:503});}
}
