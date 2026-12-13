// node --test watch/watch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBwdbArchive, parseLinks, RATE_RE } from './watch.mjs';

test('BWDB archive rows: only rate entries, official links, Bangla dates', () => {
  const html = `<table>
    <tr><td>BWDB Standard Schedule of Rates 2026</td><td>কাজের মূল্য তালিকা</td><td>ডিজাইন সার্কেল-২</td><td>১৩-১১-২০২৬</td><td><a href="//www.bwdb.gov.bd/archive/pdf/99999.pdf">৯৯৯৯৯</a></td></tr>
    <tr><td>প্রশিক্ষণ বিজ্ঞপ্তি</td><td>বিজ্ঞপ্তি</td><td>x</td><td>০১-০১-২০২৬</td><td><a href="//www.bwdb.gov.bd/archive/pdf/1.pdf">১</a></td></tr>
    <tr><td>Schedule of Rates (fake host)</td><td><a href="https://evil.example/archive/pdf/2.pdf">2</a></td></tr>
  </table>`;
  const r = parseBwdbArchive(html, 'https://www.bwdb.gov.bd/archive-category/016');
  assert.deepEqual(r, [{ title: 'BWDB Standard Schedule of Rates 2026', date: '2026-11-13', url: 'https://www.bwdb.gov.bd/archive/pdf/99999.pdf' }]);
});

test('links: rate words in Bangla or English; other links ignored', () => {
  const html = `<a href="/a.pdf">রেট শিডিউল ২০২৬</a><a href="/b.pdf">দরপত্র বিজ্ঞপ্তি</a><a href="https://rhd.portal.gov.bd/x.pdf">Schedule of Rates 2026</a><a href="https://x.com/sor.pdf">SoR</a>`;
  const r = parseLinks(html, 'https://rhd.portal.gov.bd/pages/p');
  assert.deepEqual(r.map((x) => x.url), ['https://rhd.portal.gov.bd/a.pdf', 'https://rhd.portal.gov.bd/x.pdf']);
  assert.ok(RATE_RE.test('দর তফসিল') && RATE_RE.test('Schedule of Rates') && !RATE_RE.test('নিয়োগ বিজ্ঞপ্তি'));
});
