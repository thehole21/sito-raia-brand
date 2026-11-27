import { makitoDemoEnabled } from '@/lib/makito-demo';
import { products, category, present } from '@/lib/makito-products';
import { retailPrices } from '@/lib/makito-prices';
export const maxDuration = 60;

export async function GET(request) {
  if (!makitoDemoEnabled()) return new Response(null,{status:404});
  const params = new URL(request.url).searchParams;
  try {
    const [all,prices] = await Promise.all([products(),retailPrices()]);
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
