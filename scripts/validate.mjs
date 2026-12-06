import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) throw new Error('No inline scripts found');
scripts.forEach((match, index) => new vm.Script(match[1], { filename: `index.html:inline-script-${index + 1}` }));

new vm.Script(readFileSync('sw.js', 'utf8'), { filename: 'sw.js' });

const serviceWorker = readFileSync('sw.js', 'utf8');
if (!serviceWorker.includes('mushaf-pages.json') || !serviceWorker.includes('mushaf-juz.json')) {
  throw new Error('Service worker must precache Mushaf metadata');
}
if (!serviceWorker.includes("koran-osmanov-v33") ||
    !serviceWorker.includes("QPC_FONT_CACHE") ||
    !serviceWorker.includes("/fonts/QPC2/") ||
    !serviceWorker.includes("QPC2BSML.ttf") ||
    !serviceWorker.includes("/fonts/Surahs.ttf")) {
  throw new Error('Service worker must version the app cache and retain visited QPC2 fonts for offline use');
}

const source = readFileSync('index.html', 'utf8');
for (const required of ['fetchMushafPageLayout', 'MUSHAF_LAYOUT_BASE_URL', 'mushaf-verse-data', 'mushaf-line-inner', 'grid-template-rows: repeat(var(--mushaf-line-count']) {
  if (!source.includes(required)) throw new Error('Missing Mushaf layout feature: ' + required);
}
if (!source.includes('indexedDB.open(DB_NAME, 3)')) throw new Error('Mushaf page cache database must be version 3');
if (!source.includes("if (loadedMaxSurah >= 114)") || source.includes("loadedMaxSurah < 114 ? loadedMaxSurah + 1 : 1")) {
  throw new Error('Feed auto-read must stop at the end of the Quran instead of looping back to Al-Fatiha');
}
if (!source.includes("autoPageTurn('forward', true)")) throw new Error('Paged auto-read must use the shared page-turn handler');
if (!source.includes("page-turn-sheet::after") || !source.includes("rotateY(-180deg)") || !source.includes("rotateY(180deg)")) {
  throw new Error('Page-turn animation must render both faces of a full-turn sheet');
}
if (!source.includes("pageElapsed >= pageInterval") || !source.includes("currentMushafPage >= 604")) {
  throw new Error('Paged auto-read must use a timed turn and stop at page 604');
}
if (!source.includes("if (autoScrollOn) autoScrollTimer = requestAnimationFrame(tick)")) {
  throw new Error('Auto-read must schedule only one next animation frame while active');
}
if (!source.includes('autoScrollRunId') || !source.includes('runId !== autoScrollRunId')) throw new Error('Auto-read must invalidate stale animation frames after pause or mode changes');
if (!source.includes('if (runId === autoScrollRunId) stopAutoScroll()')) throw new Error('A stale auto-read failure must not stop a newer session');
if (source.includes('#book-fullscreen.is-paged #auto-scroll-btn')) throw new Error('Auto-read controls must remain visible in Mushaf mode');
if (!source.includes("bindThreeSecondHold(miniBook") || !source.includes("bindThreeSecondHold(fullscreenBook") ||
    !source.includes("bindThreeSecondHold($('book-close-btn')") ||
    source.includes("$('book-close-btn')?.addEventListener('click', closeFullscreenBook)") ||
    source.includes("miniBook?.addEventListener('click'") || !source.includes("/ 3000) * 100")) {
  throw new Error('Book opening and closing must require one continuous three-second hold');
}
if (!source.includes("const nextDirection = deltaX < 0 ? 1 : -1") ||
    !source.includes("startPage + direction") ||
    source.includes("renderMushafPage(nextPage).catch")) {
  throw new Error('Mushaf swipe must turn one page in RTL direction without rendering during the drag');
}
if (!source.includes("new FontFace(family") ||
    !source.includes("QPC_FONT_RAW") ||
    !source.includes("word.qpcV2 || word.word") ||
    !source.includes("pageFontLoaded ?") ||
    !source.includes("unicode-bidi: bidi-override")) {
  throw new Error('QPC2 glyphs must only render after the exact page font loads, with Unicode fallback');
}
if (!source.includes("const SPEED_STEPS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0]") ||
    !source.includes("subPixelAcc += 2.0 * scrollSpeed")) {
  throw new Error('Feed auto-scroll must expose a wider speed range and apply it proportionally');
}
if (!source.includes("word.qpcV2 || word.word") ||
    !source.includes("line.qpcV2 || ''") ||
    !source.includes("line.surah || ''") ||
    !source.includes("QPC2/p") ||
    !source.includes("QPC2Basmala") ||
    !source.includes("QPCSurahs") ||
    !source.includes("document.fonts.load") ||
    !source.includes("inner.style.transform = 'scaleX('")) {
  throw new Error('Mushaf pages must use page-specific QPC2 glyph fonts and fit each line to the page width');
}
if (!source.includes("finally {\n                turning = false;\n            }")) throw new Error('Feed page-turn lock must always be released');

const pages = JSON.parse(readFileSync('mushaf-pages.json', 'utf8'));
const juz = JSON.parse(readFileSync('mushaf-juz.json', 'utf8'));
const qpc2VersePages = JSON.parse(readFileSync('mushaf-qpc2-verse-mapping.json', 'utf8'));
if (pages.length !== 604 || pages[0].page !== 1 || pages.at(-1).page !== 604) {
  throw new Error('Mushaf page map must contain pages 1–604');
}
if (juz.length !== 30 || juz[0].juz !== 1 || juz.at(-1).juz !== 30) {
  throw new Error('Juz map must contain juz 1–30');
}
for (let i = 0; i < pages.length; i++) {
  if (pages[i].page !== i + 1) throw new Error(`Invalid page index at ${i + 1}`);
  const verseKey = `${pages[i].sura}:${pages[i].aya}`;
  const expectedPage = `QPC2_p${String(pages[i].page).padStart(3, '0')}`;
  if (qpc2VersePages[verseKey] !== expectedPage) {
    throw new Error(`QPC2 page boundary mismatch for ${verseKey}: expected ${expectedPage}, got ${qpc2VersePages[verseKey]}`);
  }
  if (i && (pages[i].sura < pages[i - 1].sura ||
      (pages[i].sura === pages[i - 1].sura && pages[i].aya <= pages[i - 1].aya))) {
    throw new Error(`Non-increasing verse boundary at page ${i + 1}`);
  }
}
console.log(`Validated ${scripts.length} inline scripts, ${pages.length} QPC2 page boundaries, ${juz.length} juz and the service worker.`);
