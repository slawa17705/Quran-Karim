# Quran-Karim
Quran Karim PWA: works offline for reading and search, with online AI assistance.

## Mushaf reader

The reader now includes a first implementation of the standard 604-page Madinah Mushaf navigation in the separate **Pages** mode. Page and juz boundary data are stored locally in `mushaf-pages.json` and `mushaf-juz.json`; see [DATA-SOURCES.md](./DATA-SOURCES.md) for attribution.

The **Feed** mode remains the continuous vertical reader. The page renderer keeps whole ayahs together; it does not yet reproduce the original printed 15-line page typography or provide a dedicated full-screen translation panel with Russian Tafsir as-Saadi loaded on demand.
