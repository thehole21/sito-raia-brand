import 'server-only';

const TEST_CLIENT = '286b3fdc-6c99-4310-92db-22fcd7059cf5';
let token;
let tokenExpires = 0;
let catalog;
let catalogExpires = 0;
let pending;

export async function makitoToken() {
  if (process.env.MAKITO_CLIENT_ID !== TEST_CLIENT || !process.env.MAKITO_CLIENT_SECRET) {
    throw new Error('test-credentials-required');
  }
  if (token && Date.now() < tokenExpires) return token;
  const response = await fetch('https://apis.makito.es/access/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId: TEST_CLIENT, clientSecret: process.env.MAKITO_CLIENT_SECRET }),
    cache: 'no-store', signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('makito-auth');
  const result = await response.json();
  if (!result.token) throw new Error('makito-token');
  token = result.token;
  tokenExpires = Date.now() + 5 * 60 * 1000;
  return token;
}

export async function makitoCatalog() {
  if (catalog && Date.now() < catalogExpires) return catalog;
  if (pending) return pending;
  pending = (async () => {
    const response = await fetch('https://apis.makito.es/catalog/files?format=JSON&lang=it', {
      headers: { Authorization: 'Bearer ' + await makitoToken() },
      cache: 'no-store', signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) throw new Error('makito-catalog');
    catalog = await response.json();
    catalogExpires = Date.now() + 60 * 60 * 1000;
    return catalog;
  })();
  try { return await pending; } finally { pending = null; }
}
