# Data sources and attribution

- **604-page Madani Mushaf page boundaries**: adapted from `Mushaf-Learning/quran-text`, file `metadata/pages.json` (https://github.com/Mushaf-Learning/quran-text). The repository identifies its structural metadata source as Tanzil.net. The repository is distributed under MIT; the underlying Tanzil Quran metadata is CC BY 3.0. Attribution: Tanzil.net — https://tanzil.net.
- **Juz boundaries**: extracted from `metadata/quran-data.xml` in the same repository; the XML header identifies Quran Metadata from Tanzil.net and CC BY 3.0.
- The page map is verse-start metadata for the standard 604-page Madinah Mushaf. The reader keeps complete ayahs together; it does not reproduce the original 15-line calligraphic page image.
- Arabic text and the Russian translation continue to load from the sources already configured in `index.html`. This attribution file does not grant rights to redistribute third-party fonts or translations.

- **Russian Tafsir as-Saadi**: loaded on demand from `spa5k/tafsir_api`, edition `ru-tafseer-al-saddi`, pinned to release `v1.2.3` (https://github.com/spa5k/tafsir_api). The source identifies the edition as Tafsir as-Saadi in Russian and lists Quranic Universal Library as its source. The tafsir text is not bundled in this repository; the app caches a surah locally after the user opens the commentary. Verify source-specific reuse terms before redistributing the tafsir corpus itself.
