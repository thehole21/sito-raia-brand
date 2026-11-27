import { makitoDemoEnabled } from '@/lib/makito-demo';
import { makitoCatalog } from '@/lib/makito-api';

export async function GET() {
  if (!makitoDemoEnabled()) return new Response(null, { status: 404 });
  try {
    const catalog = await makitoCatalog();
    const products = Array.isArray(catalog) ? catalog : catalog.products;
    if (!Array.isArray(products)) return Response.json({ format: Object.keys(catalog), sample: JSON.stringify(catalog).slice(0, 6000) });
    return Response.json({ count: products.length, sample: products.slice(0, 1) }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  } catch (error) {
    return Response.json({ error: 'Collegamento Makito temporaneamente non disponibile.', code: ['test-credentials-required','makito-auth','makito-token','makito-catalog'].includes(error.message) ? error.message : error.name === 'TimeoutError' ? 'upstream-timeout' : error.name === 'SyntaxError' ? 'invalid-json' : ['UNABLE_TO_VERIFY_LEAF_SIGNATURE','CERT_HAS_EXPIRED','ETIMEDOUT','ECONNREFUSED','ENOTFOUND'].includes(error.cause?.code) ? error.cause.code : 'upstream-network' }, { status: 503 });
  }
}
