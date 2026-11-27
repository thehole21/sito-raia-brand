import { makitoDemoEnabled } from '@/lib/makito-demo';
import { makitoToken } from '@/lib/makito-api';
export async function GET(request) {
  if (!makitoDemoEnabled()) return new Response(null,{status:404});
  const file = new URL(request.url).searchParams.get('file') || '';
  if (!/^\w+(?:\/\w+)?\/(?:principal|thumbnail)\/[\w. -]+\.(?:png|jpe?g|webp)$/i.test(file)) return new Response(null,{status:404});
  try {
    const result = await fetch('https://apis.makito.es/catalog/assets/'+file,{
      headers:{Authorization:'Bearer '+await makitoToken()},signal:AbortSignal.timeout(20000),redirect:'error'});
    const type = result.headers.get('content-type') || '';
    if (!result.ok || !/^image\/(jpeg|png|webp)/i.test(type)) return new Response(null,{status:result.status===404?404:503});
    return new Response(result.body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400, s-maxage=604800'}});
  } catch {return new Response(null,{status:503});}
}
