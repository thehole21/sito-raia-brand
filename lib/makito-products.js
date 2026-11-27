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

export function present(p) {
  return {
    id: String(p.ref), ref: p.web_reference, name: p.name, type: p.type, category: category(p),
    description: (p.description || '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),
    image: photo(p.thumbnail_image || p.image),
    variants: (p.variants || []).map(v => ({
      ref: v.variant_reference, label: v.variant_name || v.variant_reference, code: material(p,v),
      image: photo(v.variant_thumbnail || v.variant_image)
    })).filter(v => v.code)
  };
}

function photo(url) {
  const prefix = 'https://apis.makito.es/catalog/assets/';
  return url?.startsWith(prefix) ? '/api/catalogo/foto?file=' + encodeURIComponent(url.slice(prefix.length)) : '';
}
