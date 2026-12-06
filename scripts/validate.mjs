import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) throw new Error('No inline scripts found');
scripts.forEach((match, index) => new vm.Script(match[1], { filename: 'index.html:inline-script-' + (index + 1) }));

const serviceWorkerSource = readFileSync('sw.js', 'utf8');
new vm.Script(serviceWorkerSource, { filename: 'sw.js' });
for (const required of ['mushaf-pages.json', 'mushaf-juz.json', 'koran-osmanov-v34', 'qpc2-page-fonts-v4', 'cdn.jsdelivr.net', 'raw.githubusercontent.com', '/mushaf-layout@']) {
  if (!serviceWorkerSource.includes(required)) throw new Error('Service worker missing: ' + required);
}

const source = html;
for (const required of ['fetchMushafPageLayout', 'MUSHAF_LAYOUT_BASE_URL', 'mushaf-verse-data', 'mushaf-line-inner', 'grid-template-rows: repeat(var(--mushaf-line-count']) {
  if (!source.includes(required)) throw new Error('Missing Mushaf layout feature: ' + required);
}
if (!source.includes('indexedDB.open(DB_NAME, 3)')) throw new Error('Mushaf page cache database must be version 3');

if (!source.includes('new FontFace(family') ||
    !source.includes('QPC_FONT_CDN') ||
    !source.includes('QPC_FONT_RAW') ||
    !source.includes("QPC2/p' + String(page).padStart(3, '0') + '.woff2") ||
    !source.includes("QPC2/QPC2BSML.ttf") ||
    !source.includes("'Surahs.ttf'") ||
    !source.includes('pageFontLoaded ?') ||
    !source.includes('mushaf-qpc-glyph') ||
    !source.includes('mushaf-unicode-fallback') ||
    !source.includes("loadQpcFont('QPCPage' + padded") ||
    !source.includes('unicode-bidi: bidi-override')) {
  throw new Error('QPC2 glyphs must only render after the exact page font loads, with Unicode fallback');
}

if (!source.includes("bindThreeSecondHold(miniBook") ||
    !source.includes("bindThreeSecondHold(fullscreenBook") ||
    !source.includes("bindThreeSecondHold($('book-close-btn')") ||
    source.includes("$('book-close-btn')?.addEventListener('click', closeFullscreenBook)") ||
    source.includes("miniBook?.addEventListener('click'") ||
    !source.includes('/ 3000) * 100')) {
  throw new Error('Book opening and closing must require a continuous three-second hold');
}

if (!source.includes("scrollBox.addEventListener('pointerdown'") ||
    !source.includes("scrollBox.addEventListener('pointermove'") ||
    !source.includes("scrollBox.addEventListener('pointerup'") ||
    !source.includes('const nextDirection = deltaX < 0 ? 1 : -1') ||
    !source.includes('const targetPage = startPage + direction') ||
    source.includes('renderMushafPage(nextPage).catch')) {
  throw new Error('Mushaf must turn exactly one page per horizontal RTL swipe');
}

if (!source.includes('const SPEED_STEPS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0]') ||
    !source.includes('subPixelAcc += 2.0 * scrollSpeed') ||
    !source.includes('requestAnimationFrame(tick)')) {
  throw new Error('Feed auto-scroll speed controls or animation loop are missing');
}

if (!source.includes('autoScrollRunId') || !source.includes('runId !== autoScrollRunId')) {
  throw new Error('Auto-scroll must invalidate stale animation frames');
}
if (!source.includes('if (loadedMaxSurah >= 114)')) {
  throw new Error('Feed auto-read must stop at the end of the Quran');
}

const pages = JSON.parse(readFileSync('mushaf-pages.json', 'utf8'));
const juz = JSON.parse(readFileSync('mushaf-juz.json', 'utf8'));
const versePages = JSON.parse(readFileSync('mushaf-qpc2-verse-mapping.json', 'utf8'));
if (pages.length !== 604 || pages[0].page !== 1 || pages.at(-1).page !== 604) {
  throw new Error('Mushaf page map must contain pages 1–604');
}
if (juz.length !== 30 || juz[0].juz !== 1 || juz.at(-1).juz !== 30) {
  throw new Error('Juz map must contain juz 1–30');
}
for (let index = 0; index < pages.length; index++) {
  const page = pages[index];
  if (page.page !== index + 1) throw new Error('Invalid Mushaf page index: ' + (index + 1));
  const verseKey = page.sura + ':' + page.aya;
  const expected = 'QPC2_p' + String(page.page).padStart(3, '0');
  if (versePages[verseKey] !== expected) {
    throw new Error('QPC2 page boundary mismatch for ' + verseKey);
  }
  if (index && (page.sura < pages[index - 1].sura ||
      (page.sura === pages[index - 1].sura && page.aya <= pages[index - 1].aya))) {
    throw new Error('Non-increasing verse boundary at page ' + page.page);
  }
}

console.log('Validated ' + scripts.length + ' inline scripts, 604 QPC2 page boundaries, 30 juz, QPC font loading, swipe, hold controls and feed auto-scroll.');
