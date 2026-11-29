# 0002. Шрифты: Fira Sans Extra Condensed + Fira Sans

- Статус: принято, 29.11.2026
- Контекст: SPEC предлагал Cormorant Garamond + Manrope. В Manrope нет знака `ʻ` (U+02BB), обязательного для узбекской латиницы (oʻ, gʻ). Проверено fontTools по 50+ семействам Google Fonts.
- Решение: Fira Sans Extra Condensed 800/300 для заголовков (сжатые капсы направления «Хроника») и Fira Sans 400/500 для текста. Один woff2 на начертание с объединённым сабсетом latin + latin-ext + cyrillic (≈ 33 КБ каждый, всего 4 файла), self-hosting через `src/assets/fonts`, preload двух начертаний первого экрана.
- Последствия: шрифты пересобираются скриптом `pyftsubset` при смене набора символов; лицензия OFL — в `src/assets/fonts/OFL-FiraSans.txt`.
