// Watches the official rate-schedule pages of BWDB, PWD, LGED and RHD and records new entries.
// Run: node watch/watch.mjs   (Node 20+, no packages). Used by .github/workflows/watch.yml every 6 hours.
// Writes watch/news.json. Prints the new entries as JSON to watch/new-items.json (for the notification issue).
// It only records titles and links to the official websites. It never extracts or publishes rates:
// a new rate schedule reaches the apps only after the owner checks it and publishes a signed rate pack.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = new URL('./', import.meta.url);
const NEWS = new URL('news.json', DIR);
const MAX_ITEMS = 300;

/** Only links on these official hosts are recorded (the apps apply the same list). */
export const OFFICIAL_HOSTS = [
  'bwdb.gov.bd', 'www.bwdb.gov.bd', 'pani.bwdb.gov.bd',
  'pwd.gov.bd', 'www.pwd.gov.bd', 'pwd.portal.gov.bd', 'ss.pwd.gov.bd',
  'lged.gov.bd', 'www.lged.gov.bd', 'lged.portal.gov.bd',
  'rhd.gov.bd', 'www.rhd.gov.bd', 'rhd.portal.gov.bd',
  'railway.gov.bd', 'www.railway.gov.bd',
  'objectstorage.ap-dcc-gazipur-1.oraclecloud15.com'
];

/** Price lists that are not rates for works (railway ticket fares). */
export const NOT_RATE_RE = /টিকিট|ticket|fare\b/i;
export const RATE_RE = /schedule\s*of\s*rate|rate\s*schedule|\bSoR\b|basic\s*(element|material)|item\s*rate|রেট\s*শিডিউল|রেইট\s*শিডিউল|রেট\s*সিডিউল|সিডিউল\s*অব\s*রেট|দর\s*তফসিল|মূল্য\s*তালিকা|বাজার\s*দর|প্রাক্কলিত\s*দর|দর\s*হালনাগাদ|দর\s*নির্ধারণ|এলিমেন্ট\s*কোড/i;

const BN = '০১২৩৪৫৬৭৮৯';
const latin = (s) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
const unescape = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const text = (html) => unescape(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const abs = (href, base) => { try { const u = new URL(unescape(href).trim(), base); u.hash = ''; return u.protocol === 'http:' ? u.toString().replace(/^http:/, 'https:') : u.toString(); } catch { return null; } };
const official = (url) => { try { const u = new URL(url); return u.protocol === 'https:' && OFFICIAL_HOSTS.includes(u.hostname); } catch { return false; } };
/** dd-mm-yyyy (Bangla or Latin digits) → yyyy-mm-dd */
const findDate = (s) => { const m = latin(s).match(/\b(\d{2})[-./](\d{2})[-./](\d{4})\b/); return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined; };
export const itemId = (dept, url, title) => createHash('sha256').update(`${dept}|${url}|${title}`).digest('hex').slice(0, 16);

/** BWDB archive / notice tables: one row per document (title, type, office, date, link). */
export function parseBwdbArchive(html, base) {
  const out = [];
  for (const row of html.match(/<tr[\s\S]*?<\/tr>/gi) ?? []) {
    const link = row.match(/href=["']([^"']*archive\/[^"']+)["']/i);
    if (!link) continue;
    const cells = (row.match(/<td[\s\S]*?<\/td>/gi) ?? []).map(text).filter(Boolean);
    const all = text(row);
    if (!RATE_RE.test(all)) continue;
    const url = abs(link[1], base);
    if (!url || !official(url)) continue;
    out.push({ title: cells[0] || all.slice(0, 200), date: findDate(all), url });
  }
  return out;
}

/** Any page: links whose text or address speaks of rate schedules. */
export function parseLinks(html, base) {
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const t = text(m[2]);
    const url = abs(m[1], base);
    if (!url || !official(url) || !t) continue;
    if (!RATE_RE.test(t) && !RATE_RE.test(decodeURIComponent(url))) continue;
    if (NOT_RATE_RE.test(t)) continue;
    out.push({ title: t.slice(0, 200), date: findDate(t), url });
  }
  // gov.bd portal file lists: <div class="chip" title='Schedule of Rates-2021 (Part 1)'> … <a href="….pdf">
  for (const m of html.matchAll(/<div\b[^>]*class=["']chip["'][^>]*title=(["'])([^"']+)\1[^>]*>[\s\S]*?<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
    const t = text(m[2]);
    const url = abs(m[3], base);
    if (!url || !official(url) || !RATE_RE.test(t) || NOT_RATE_RE.test(t)) continue;
    out.push({ title: t.slice(0, 200), date: findDate(t), url });
  }
  return out;
}

const PARSERS = { 'bwdb-archive': parseBwdbArchive, links: parseLinks };

async function get(url) {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'BWDB-Estimation-update-watch/1 (+https://github.com/sohag2011/bwdb-estimation-updates)' }, signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) { last = e; }
  }
  const c = last?.cause;
  throw new Error([last?.message, c?.code, c?.message].filter(Boolean).join(' – '));
}

export async function run(now = new Date().toISOString(), fetchPage = get) {
  const { sources } = JSON.parse(readFileSync(new URL('sources.json', DIR), 'utf8'));
  const prev = existsSync(NEWS) ? JSON.parse(readFileSync(NEWS, 'utf8')) : { items: [], sources: [] };
  const known = new Map(prev.items.map((i) => [i.id, i]));
  const seenSource = new Set(prev.items.map((i) => i.source));
  const added = [];
  const status = [];
  for (const s of sources) {
    try {
      const html = await fetchPage(s.url);
      const found = PARSERS[s.parser](html, s.url);
      const uniq = new Map(found.map((f) => [itemId(s.department, f.url, f.title), f]));
      // The first successful read of a source records what is already there; only later entries are "new".
      const baseline = !seenSource.has(s.id);
      for (const [id, f] of uniq) {
        if (known.has(id)) continue;
        const item = { id, source: s.id, department: s.department, title: f.title, date: f.date, url: f.url, page: s.url, firstSeen: now, ...(baseline ? { baseline: true } : {}) };
        known.set(id, item);
        if (!baseline) added.push(item);
      }
      status.push({ id: s.id, department: s.department, name: s.name, url: s.url, ok: true, checked: now, entries: uniq.size });
    } catch (e) {
      const before = prev.sources?.find((x) => x.id === s.id);
      status.push({ id: s.id, department: s.department, name: s.name, url: s.url, ok: false, checked: now, error: String(e.message || e).slice(0, 200), lastOk: before?.ok ? before.checked : before?.lastOk });
    }
  }
  const items = [...known.values()].sort((a, b) => (b.firstSeen.localeCompare(a.firstSeen)) || (b.date ?? '').localeCompare(a.date ?? '')).slice(0, MAX_ITEMS);
  const news = { format: 1, note: 'Automatic alerts from official websites. Not checked by the publisher; rates are added to the apps only through the signed feed.', checked: now, sources: status, items };
  writeFileSync(NEWS, JSON.stringify(news, null, 2) + '\n');
  writeFileSync(new URL('new-items.json', DIR), JSON.stringify(added, null, 2) + '\n');
  return { added, status };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { added, status } = await run();
  for (const s of status) console.log(`${s.ok ? 'OK  ' : 'FAIL'} ${s.id.padEnd(12)} ${s.ok ? s.entries + ' rate entries' : s.error}`);
  console.log(`${added.length} new entr${added.length === 1 ? 'y' : 'ies'}.`);
}
