# Quran-Karim

Quran Karim PWA: works offline for reading and search, with online AI assistance.

## Mushaf reader

The separate **Mushaf** mode renders the standard 604-page Madinah Mushaf using the original QPC2 verse and line boundaries: 8 lines on the opening two pages and 15 lines on the remaining pages. Page layout is loaded on demand, cached in IndexedDB, and adjacent pages are prefetched. Each page uses its matching QPC2 glyph font; the basmala and surah titles use their dedicated fonts. Fonts are loaded with an explicit FontFace check from a pinned upstream revision, with a second source and readable Unicode fallback. Visited fonts are cached by the service worker. Horizontal swipes turn exactly one page: swipe left advances and swipe right goes back.

The **Feed** mode remains a continuous vertical reader with independent scrolling and auto-scroll controls. Auto-scroll offers speed settings from 0.25× to 5×. The book opens and closes by holding the cover or page for three continuous seconds; the close control also requires the same hold. Tapping an ayah in either mode saves the same bookmark. The full-screen translation panel displays the existing Osmanov translation and Russian Tafsir as-Saadi.

See [DATA-SOURCES.md](./DATA-SOURCES.md) for data attribution and font/licensing notes.
