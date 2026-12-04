import fs from 'node:fs';
import path from 'node:path';

const DISTRICTS = [
  'Altıeylül', 'Ayvalık', 'Balya', 'Bandırma', 'Bigadiç',
  'Burhaniye', 'Dursunbey', 'Edremit', 'Erdek', 'Gömeç',
  'Gönen', 'Havran', 'İvrindi', 'Karesi', 'Kepsut',
  'Manyas', 'Marmara', 'Savaştepe', 'Sındırgı', 'Susurluk'
];

const RSS_URLS = [
  'https://news.google.com/rss/search?q=Bal%C4%B1kesir&hl=tr&gl=TR&ceid=TR:tr',
  'https://news.google.com/rss/search?q=Ayval%C4%B1k+OR+Band%C4%B1rma+OR+Edremit+OR+Burhaniye+OR+G%C3%B6nen&hl=tr&gl=TR&ceid=TR:tr'
];

const strip = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ').trim();

const tag = (b, t) => {
  const m = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i'));
  return m ? strip(m[1]) : '';
};

async function fetchRss(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'BalikesirDailyEN/1.0' } });
    if (!res.ok) return [];
    const xml = await res.text();
    return (xml.match(/<item[\s\S]*?<\/item>/gi) || []).slice(0, 8).map((b) => ({
      title: tag(b, 'title'),
      description: tag(b, 'description'),
      link: tag(b, 'link'),
      sourceName: tag(b, 'source') || 'Balıkesir Yerel Haber'
    })).filter((x) => x.title && x.link);
  } catch { return []; }
}

function dateTrNow() {
  const d = new Date(Date.now() + 3 * 3600 * 1000);
  const m = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  return `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`;
}

async function main() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY eksik');

  const raw = (await Promise.all(RSS_URLS.map(fetchRss))).flat();
  const seen = new Set();
  const unique = raw.filter((x) => {
    const k = x.title.toLowerCase().slice(0, 45);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 14);

  const dateTr = dateTrNow();
  const prompt = `Select the 8 best local Balıkesir news stories below and rewrite each into a short 3-sentence beginner English (CEFR A1-A2) summary for Turkish learners.
Rules:
1. "district" MUST be one of: ${DISTRICTS.join(', ')} (use "Altıeylül" if province-wide).
2. Extract 4 useful beginner English words appearing verbatim in bodyEn: {word, match, pos (isim/fiil/sıfat/zarf), tr}.
3. Return ONLY a JSON array with keys: district, category, level ("A1" or "A2"), titleEn, bodyEn, summaryTr, sourceName, sourceUrl, vocab.
ITEMS: ${JSON.stringify(unique)}`;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.3 }
    })
  });
  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);

  const data = await res.json();
  const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
  const pfx = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let vc = 1;

  const items = parsed.slice(0, 10).map((it, i) => ({
    id: `n${pfx}-${i + 1}`,
    district: DISTRICTS.includes(it.district) ? it.district : 'Altıeylül',
    category: it.category || 'Gündem',
    level: it.level === 'A2' ? 'A2' : 'A1',
    date: dateTr,
    titleEn: String(it.titleEn || '').trim(),
    bodyEn: String(it.bodyEn || '').trim(),
    summaryTr: String(it.summaryTr || '').trim(),
    sourceName: String(it.sourceName || 'Balıkesir Yerel Haber').trim(),
    sourceUrl: String(it.sourceUrl || 'https://balikesir.bel.tr/haberler').trim(),
    vocab: (it.vocab || []).slice(0, 5).map((v) => ({
      id: `v${pfx}-${vc++}`,
      word: String(v.word || '').trim(),
      match: String(v.match || v.word || '').trim(),
      pos: String(v.pos || 'isim').trim(),
      tr: String(v.tr || '').trim()
    })).filter((v) => v.word && v.tr)
  })).filter((x) => x.titleEn && x.bodyEn);

  const out = path.join(process.cwd(), 'data', 'news.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ updated_iso: new Date().toISOString(), updated_date_tr: dateTr, items }, null, 2));
  console.log(`Updated ${items.length} stories for ${dateTr}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
