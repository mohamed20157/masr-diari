// Generates static, crawlable pages /ad/<id>/index.html and sitemap.xml from approved, non-expired ads.
// Regenerated on demand 2026-12-10 to drop expired ads (cron stalled).
import fs from 'node:fs';
import path from 'node:path';
const BASE = 'https://masrdiari.work.gd';
const SB = 'https://lvnvriszpujvekyehmap.supabase.co';
const KEY = 'sb_publishable_wqn6uzZR9PTZYeWwQOnVaQ_RZxJlJwb';
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
const get = async q => { const r = await fetch(SB + '/rest/v1/' + q, { headers: H }); if (!r.ok) throw new Error(q + ' ' + r.status); return r.json(); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', LAT = '01234567890123456789';
const norm = t => String(t || '').replace(/[٠-٩۰-۹]/g, c => LAT[AR.indexOf(c)]);
const PHONE = /\+?\d(?:[\d\s\-.()_\u200f\u200e]{4,}\d)/g;
const hasPhone = t => (norm(t).match(PHONE) || []).some(x => x.replace(/\D/g, '').length >= 6) || /wa\.me|https?:|www\.|@|whatsapp/i.test(norm(t)) || /\d{6,}/.test(norm(t).replace(/[\s\-.]/g, ''));
const MARK = /(للتواصل|التواصل|تواصل|واتساب|واتس|اتصال|اتصل|للاتصال|للاستفسار|رقم|جوال|موبايل|هاتف|تليفون|الاسم|اسمي|م\/|أ\/|مع\s*\/)/;
// Public pages never carry contact details: cut the text at the first contact marker or phone-like number.
const clean = t => {
  t = String(t || '');
  let cut = t.length;
  const m = t.match(MARK); if (m) cut = Math.min(cut, m.index);
  const n = norm(t); let mm; PHONE.lastIndex = 0;
  while ((mm = PHONE.exec(n))) { if (mm[0].replace(/\D/g, '').length >= 6) { cut = Math.min(cut, mm.index); break; } }
  const w = n.search(/wa\.me|https?:|www\.|@|whatsapp/i); if (w >= 0) cut = Math.min(cut, w);
  let out = t.slice(0, cut);
  if (cut < t.length) { const i = Math.max(out.lastIndexOf('.'), out.lastIndexOf('\n')); if (i > 20 && cut === t.length) out = out; }
  out = out.replace(/[\s:،,\-–—]+$/, '').trim();
  // Stricter mode: if contact words were cut, or a name-like token appears, keep only the first sentence.
  if (cut < t.length || /(أنا|الأستاذ|الاستاذ|الحاج|الدكتور|أ\/|م\/|د\/|مهندس)\s/.test(out)) { const f = out.split(/[.؟!\n]/)[0].trim(); if (f.length >= 15) out = f; }
  return hasPhone(out) ? '' : out;
};
const now = new Date().toISOString();
const cats = Object.fromEntries((await get('categories?select=key,label')).map(c => [c.key, c.label]));
let ads = (await get('ads?status=eq.approved&is_demo=eq.false&select=id,kind,title,city,to_city,detail,price,ad_date,created_at,expires_at&order=created_at.desc'))
  .filter(a => !a.expires_at || a.expires_at > now);
if (!Array.isArray(ads)) throw new Error('bad response');
ads = ads.map(a => ({ ...a, title: clean(a.title), detail: clean(a.detail) })).filter(a => a.title && !hasPhone(a.title + ' ' + a.detail));
fs.rmSync('ad', { recursive: true, force: true });
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
for (const a of ads) {
  const kind = cats[a.kind] || '';
  const place = a.to_city ? `${a.city} إلى ${a.to_city}` : a.city;
  const title = `${a.title} - ${place} | مصر دياري`;
  const desc = clip(`${a.title} في ${place}. ${a.detail}`, 155);
  const url = `${BASE}/ad/${a.id}/`;
  const priceTxt = a.price != null ? `${Number(a.price).toLocaleString('en-US')} ر.س` : '';
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: a.title, description: clip(a.detail, 300), url, inLanguage: 'ar', datePublished: a.created_at, isPartOf: { '@type': 'WebSite', name: 'مصر دياري', url: BASE + '/' } };
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="مصر دياري"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/5-og-cover.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.9}header{background:#0f766e;padding:12px 16px}header a{color:#fff;font-weight:700;text-decoration:none;font-size:20px}main{max-width:720px;margin:0 auto;padding:16px}.card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px}h1{font-size:22px;margin:0 0 8px}.meta{color:#475569;font-size:14px;margin-bottom:10px}.btn{display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:700;margin:6px 0}.note{color:#64748b;font-size:13px;margin-top:14px}a{color:#0f766e}</style>
</head>
<body>
<header><a href="/">مصر دياري</a></header>
<main>
<article class="card" id="ad">
<h1>${esc(a.title)}</h1>
<div class="meta">${esc(kind)}${kind ? ' · ' : ''}${esc(place)}${a.ad_date ? ' · ' + esc(a.ad_date) : ''}${priceTxt ? ' · ' + esc(priceTxt) : ''}</div>
<p>${esc(a.detail).replace(/\n/g, '<br>')}</p>
<a class="btn" href="/#/ad/${a.id}">فتح الإعلان والتواصل مع صاحبه</a>
</article>
<p class="note">مصر دياري موقع إعلانات غير ربحي للمصريين المغتربين في السعودية. الموقع منصة إعلانات فقط وليس طرفاً في أي اتفاق، وتأكد دايماً من هوية الطرف التاني قبل أي تعامل.</p>
<p><a href="/">كل الإعلانات</a> · <a href="/#/help">إزاي الموقع بيشتغل</a> · <a href="https://www.youtube.com/@MasrDiari" rel="noopener">قناتنا على يوتيوب</a></p>
</main>
<script>
// If the ad was hidden or expired since the last rebuild, tell crawlers and visitors.
fetch('${SB}/rest/v1/ads?id=eq.${a.id}&status=eq.approved&select=id,expires_at',{headers:{apikey:'${KEY}'}}).then(r=>r.json()).then(d=>{if(!d.length||(d[0].expires_at&&new Date(d[0].expires_at)<new Date())){var m=document.createElement('meta');m.name='robots';m.content='noindex';document.head.appendChild(m);document.getElementById('ad').innerHTML='<h1>الإعلان غير متاح</h1><p>الإعلان ده اتحذف أو انتهى. <a href="/">شوف الإعلانات المتاحة</a></p>';}}).catch(()=>{});
</script>
</body>
</html>
`;
  fs.mkdirSync(path.join('ad', a.id), { recursive: true });
  fs.writeFileSync(path.join('ad', a.id, 'index.html'), html);
}
const stat = [['/', '2026-12-03', '1.0'], ['/terms.html', '2026-12-03', '0.3'], ['/privacy.html', '2026-12-03', '0.3']];
let sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
for (const [p, d, pr] of stat) sm += `<url><loc>${BASE}${p}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>\n`;
for (const a of ads) sm += `<url><loc>${BASE}/ad/${a.id}/</loc><lastmod>${a.created_at.slice(0, 10)}</lastmod><priority>0.7</priority></url>\n`;
sm += '</urlset>\n';
fs.writeFileSync('sitemap.xml', sm);
console.log('ads:', ads.length);
