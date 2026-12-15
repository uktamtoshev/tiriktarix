-- Fakt kartochkalarining inglizcha matni — faqat ustunlar.
--
-- Matnlarning o'zi V358+ da (partiyalar bo'yicha). Ustun bo'sh bo'lsa —
-- o'zbekcha asl matn ko'rsatiladi (V108 dagi ruscha ustunlar bilan bir xil qoida).
--
-- TEKSHIRUV. Inglizcha tarjimani metodist ko'rmagan; ustunlarni panel orqali
-- tahrirlash mumkin.

ALTER TABLE fact_cards
    ADD COLUMN topic_en    text,
    ADD COLUMN question_en text,
    ADD COLUMN fact_en     text,
    ADD COLUMN detail_en   text;
