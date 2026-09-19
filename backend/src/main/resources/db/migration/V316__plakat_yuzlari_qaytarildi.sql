-- Plakatdan kesilgan yuzlar olib tashlanadi (V312–V314 ning izlari).
--
-- Ishlab chiqarishda V312–V314 bo'sh bo'lgani uchun bu yerda o'zgartirish
-- bo'lmaydi — metodist qo'ygan portretlarga TEGILMAYDI. Faqat lokal bazada
-- qolib ketgan plakat havolalari tozalanadi: fayllari baribir yo'q.
UPDATE heroes
   SET portrait_url = NULL, portrait_kind = NULL,
       portrait_caption_uz = NULL, portrait_source = NULL
 WHERE portrait_url LIKE '/portretlar/%-plakat.webp'
    OR portrait_source = 'Sun''iy intellekt chizgan plakat, 2026';
