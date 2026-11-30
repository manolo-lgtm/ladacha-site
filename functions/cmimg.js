// Same-origin image relay for the private catalog page (/p-13cdefa9b1/).
// ?u=<image url>  -> returns that image
// ?page=<product page url> -> finds the page's og:image and returns it
const HOSTS = ['uniqlo.com','rei.com','kith.com','oaklandish.com','walmartimages.com','walmart.com','ctfassets.net','bbystatic.com','bestbuy.com','nike.com','target.com','scene7.com','on.com','amazon.com','media-amazon.com','bhphotovideo.com','disclosureofficial.com','redbubble.com','rbcdn.net','boulderingproject.com','reebok.com','shopify.com','nintendo.com','apple.com','samsung.com','apc.com','dji.com','peakdesign.com','sandisk.com'];
const ok = (u) => { try { const h = new URL(u).hostname; return HOSTS.some(d => h === d || h.endsWith('.' + d)); } catch { return false; } };
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams;
  let img = q.get('u');
  const page = q.get('page');
  const cache = caches.default;
  const hit = await cache.match(request);
  if (hit) return hit;
  if (!img && page && ok(page)) {
    const r = await fetch(page, { headers: { 'User-Agent': UA, 'Accept': 'text/html' } });
    if (r.ok) {
      const html = (await r.text()).slice(0, 400000);
      const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:image["']/i);
      if (m) img = new URL(m[1].replace(/&amp;/g, '&'), page).href;
    }
  }
  if (!img || !ok(img)) return new Response('not found', { status: 404 });
  const r = await fetch(img, { headers: { 'User-Agent': UA, 'Accept': 'image/avif,image/webp,image/*' } });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !type.startsWith('image/')) return new Response('not found', { status: 404 });
  const res = new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } });
  await cache.put(request, res.clone());
  return res;
}
