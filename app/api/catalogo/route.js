import { makitoDemoEnabled } from '@/lib/makito-demo';
import { makitoCatalog } from '@/lib/makito-api';

export async function GET() {
  if (!makitoDemoEnabled()) return new Response(null, { status: 404 });
  try {
    const catalog = await makitoCatalog();
    const products = Array.isArray(catalog) ? catalog : catalog.products;
    if (!Array.isArray(products)) throw new Error('catalog-format');
    return Response.json({ count: products.length, sample: products.slice(0, 1) }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  } catch {
    return Response.json({ error: 'Collegamento Makito temporaneamente non disponibile.' }, { status: 503 });
  }
}
