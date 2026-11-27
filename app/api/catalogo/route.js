import { makitoDemoEnabled } from '@/lib/makito-demo';
import { products, category, present, material, photo } from '@/lib/makito-products';
import { retailPrices } from '@/lib/makito-prices';
export const maxDuration = 60;

export async function GET(request) {
  if (!makitoDemoEnabled()) return new Response(null,{status:404});
  const params = new URL(request.url).searchParams;
  try {
    const [all,prices] = await Promise.all([products(),retailPrices()]);
    const cache={headers:{'Cache-Control':'public, max-age=300, s-maxage=900, stale-while-revalidate=3600'}};
    if(params.has('id')){
      const item=all.find(p=>String(p.ref)===params.get('id'));
      return item?Response.json(present(item,prices),cache):new Response(null,{status:404});
    }
    if(params.has('index')){
      const groups=[...new Set(all.map(category))].sort((a,b)=>a.localeCompare(b,'it'));
      const rows=all.map(p=>{
        const values=(p.variants||[]).flatMap(v=>(prices.get(material(p,v))||prices.get(String(p.ref))||[]).map(t=>t.cents));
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
    return Response.json({items:hits.slice((page-1)*12,page*12).map(p=>present(p,prices)), total:hits.length,page,pages,
      categories:[...new Set(all.map(category))].sort((a,b)=>a.localeCompare(b,'it'))},
      {headers:{'Cache-Control':'public, s-maxage=600, stale-while-revalidate=3600'}});
  } catch {
    return Response.json({error:'Catalogo temporaneamente indisponibile.'},{status:503});
  }
}
