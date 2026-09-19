-- 111 ajdodning tarjimai holi yig'iladi.
--
-- QAYERDAN. Faqat metodist TASDIQLAGAN fakt kartochkalaridan: har
-- kartochkaning `detail_uz` matni allaqachon uchinchi shaxsda yozilgan va
-- o'z manbasiga ega. Ya'ni bu yerda bironta YANGI da'vo paydo bo'lmaydi —
-- tekshirilgan matnlar tartibga solinadi, xolos. «Prinsip №1» saqlanadi.
--
-- TUZILISHI. Sahifa matnni `## sarlavha` bloklariga bo'lib o'qiydi
-- (tarjimai-hol/page.tsx dagi parseSections), blok oxiridagi [n] esa
-- manbalar ro'yxatiga ishora qiladi. Shu format aynan takrorlanadi:
-- sarlavha — kartochkaning mavzusi, matn — uning kengaytmasi.
--
-- biography_verified = false: matn odam ko'zidan o'tmaguncha sahifa
-- pastida «metodist hali tasdiqlamagan» degan ogohlantirish turadi.

WITH cards AS (
    -- Kartochka matnining oxirida manba so'z bilan takrorlanadi
    -- («… Manba: Ziyouz.com.»). Tarjimai holda u ortiqcha: har blok
    -- oxirida [n] turadi va manbalar ro'yxati sahifa pastida chiqadi.
    SELECT c.hero_id, c.id, c.topic_uz,
           btrim(regexp_replace(btrim(c.detail_uz), '\s*Manba:[^\n]*$', '')) AS detail,
           c.source
      FROM fact_cards c
      JOIN heroes h ON h.id = c.hero_id
     WHERE h.country = 'UZ'
       AND c.verified
       AND c.detail_uz IS NOT NULL AND btrim(c.detail_uz) <> ''
       AND (h.biography_uz IS NULL OR btrim(h.biography_uz) = '')
),
srcs AS (
    SELECT hero_id, source,
           row_number() OVER (PARTITION BY hero_id ORDER BY min(id)) AS n,
           string_agg(topic_uz, ', ' ORDER BY id) AS note
      FROM cards
     GROUP BY hero_id, source
),
body AS (
    SELECT c.hero_id,
           string_agg('## ' || c.topic_uz || E'\n' || c.detail || ' [' || s.n || ']',
                      E'\n\n' ORDER BY c.id) AS txt
      FROM cards c
      JOIN srcs s ON s.hero_id = c.hero_id AND s.source = c.source
     GROUP BY c.hero_id
),
js AS (
    SELECT hero_id,
           jsonb_agg(jsonb_build_object('n', n, 'url', '', 'title', source, 'note', note)
                     ORDER BY n) AS sources
      FROM srcs
     GROUP BY hero_id
)
UPDATE heroes h
   SET biography_uz = body.txt,
       biography_sources = js.sources,
       biography_verified = false
  FROM body
  JOIN js ON js.hero_id = body.hero_id
 WHERE h.id = body.hero_id;
