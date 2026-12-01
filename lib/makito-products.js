import { makitoCatalog } from './makito-api';

export async function products() {
  const data = await makitoCatalog();
  const items = Array.isArray(data) ? data : data.products;
  if (!Array.isArray(items)) throw Error('catalog-format');
  return items;
}

export function category(p) {
  return p.categories?.[0]?.split(' > ')[2] || 'Altri articoli';
}

export function material(p, v) {
  const path = (v.variant_image || v.variant_thumbnail || '').split('/');
  const i = path.indexOf('assets');
  if (i < 0 || path[i+1] !== String(p.ref)) return '';
  const code = path[i+2];
  return /^[a-z0-9]{1,11}$/i.test(code) ? code : '';
}

const colors = { 'azul marino':'blu navy','azul claro':'azzurro','verde claro':'verde chiaro',rojo:'rosso',roja:'rossa',azul:'blu',negro:'nero',negra:'nera',blanco:'bianco',blanca:'bianca',amarillo:'giallo',amarilla:'gialla',verde:'verde',gris:'grigio',naranja:'arancione',rosa:'rosa',morado:'viola',violeta:'viola',plateado:'argento',dorado:'oro',marrón:'marrone',natural:'naturale',transparente:'trasparente',turquesa:'turchese',fucsia:'fucsia',granate:'bordeaux',beige:'beige',surtido:'assortito'};
function label(p,v) {
  const name = String(v.variant_name || '');
  const index = name.toLowerCase().lastIndexOf(String(p.name).toLowerCase());
  let suffix = index >= 0 ? name.slice(index+p.name.length).trim() : name;
  for (const [es,it] of Object.entries(colors)) suffix = suffix.replace(new RegExp('\\b'+es+'\\b','gi'),it);
  return [p.name,suffix || v.variant_reference].join(' · ');
}

export function present(p, prices, tiersFor) {
  return {
    id: String(p.ref), ref: p.web_reference, name: p.name, type: p.type, category: category(p),
    description: (p.description || '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),
    image: photo(p.image || p.thumbnail_image),
    variants: (p.variants || []).map(v => ({
      ref: v.variant_reference, label: label(p,v), tiers: tiersFor ? tiersFor(v) : prices.get(material(p,v)) || prices.get(String(p.ref)) || [], code: material(p,v),
      image: photo(v.variant_image || v.variant_thumbnail)
    })).filter(v => v.code)
  };
}

export function photo(url) {
  const prefix = 'https://apis.makito.es/catalog/assets/';
  return url?.startsWith(prefix) ? '/api/catalogo/foto?file=' + encodeURIComponent(url.slice(prefix.length)) : '';
}
