import {settings,visible,saleTiers} from '@/lib/catalog-policy';
import {finishesFor} from '@/lib/print-rates';
import { makitoDemoEnabled } from '@/lib/makito-demo';
import { products, category, present, photo } from '@/lib/makito-products';
import { retailPrices } from '@/lib/makito-prices';
export const maxDuration = 60;

export async function GET(request) {
  if (!makitoDemoEnabled()) return new Response(null,{status:404});
  const params = new URL(request.url).searchParams;
  try {
    const [raw,prices,policy] = await Promise.all([products(),retailPrices(),settings()]);
    const all=raw.filter(p=>visible(policy,p));
    const detail=p=>({...present(p,prices,v=>saleTiers(prices,p,v,policy)),fees:[0,...finishesFor(policy,String(p.ref)).map(x=>x.fee)]});
    const cache={headers:{'Cache-Control':'no-store'}};
    if(params.has('id')){
      const item=all.find(p=>String(p.ref)===params.get('id'));
      return item?Response.json(detail(item),cache):new Response(null,{status:404});
    }
    if(params.has('index')){
      const groups=[...new Set(all.map(category))].sort((a,b)=>a.localeCompare(b,'it'));
      const rows=all.map(p=>{
        const values=(p.variants||[]).flatMap(v=>saleTiers(prices,p,v,policy).map(t=>t.cents));
        return [p.ref,p.web_reference,p.name,p.type,groups.indexOf(category(p)),photo(p.image || p.thumbnail_image),values.length?Math.min(...values):null];
      });
      return Response.json({groups,rows},cache);
    }
    const search = (params.get('q') || '').toLocaleLowerCase('it').trim();
    const group = params.get('category');
    const hits = all.filter(p => (!group || category(p) === group) &&
      [p.name,p.type,p.web_reference,p.ref,category(p)].join(' ').toLocaleLowerCase('it').includes(search));
    const pages = Math.max(1,Math.ceil(hits.length/12));
    const page = Math.min(pages, Math.max(1,parseInt(params.get('page'),10) || 1));
    return Response.json({items:hits.slice((page-1)*12,page*12).map(detail), total:hits.length,page,pages,
      categories:[...new Set(all.map(category))].sort((a,b)=>a.localeCompare(b,'it'))},
      {headers:{'Cache-Control':'no-store'}});
  } catch {
    return Response.json({error:'Catalogo temporaneamente indisponibile.'},{status:503});
  }
}
