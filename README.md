# Quran-Karim

Quran Karim PWA: works offline for reading and search, with online AI assistance.

## Mushaf reader

The separate **Pages** mode renders the standard 604-page Madinah Mushaf using the original QPC2 verse and line boundaries: 8 lines on the opening two pages and 15 lines on the remaining pages. Page layout is loaded on demand, cached in IndexedDB, and adjacent pages are prefetched. The renderer uses the page-specific QPC2 glyph font for each Mushaf page, loaded on demand from the pinned upstream revision; Amiri remains only a fallback for headings and interface text.

The **Feed** mode remains a continuous vertical reader with its independent scrolling and auto-scroll controls. Tapping an ayah in either mode saves the same bookmark. The full-screen translation panel displays the existing Osmanov translation and Russian Tafsir as-Saadi.

See [DATA-SOURCES.md](./DATA-SOURCES.md) for data attribution and font/licensing notes.
