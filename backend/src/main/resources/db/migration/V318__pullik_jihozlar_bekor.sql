-- Pullik jihozlar bekor qilinadi: do'konda hech narsa sotilmaydi.
--
-- 92 ta PAID jihoz (Marg'ilon, Qo'qon, Samarqand, Shahrisabz — har birida
-- 23 ta) O'CHIRILMAYDI: ular Buxorodagi bepul jihozlarning aynan o'sha
-- modellari, faqat «sotib olinadi» deb belgilangan edi. Har biriga o'z
-- Buxoro egizagining ochilish sharti ko'chiriladi (suffiks bo'yicha:
-- margilon-charm-sovut ← buxoro-charm-sovut). Shunday qilib to'rt shahar
-- qolgan to'rttasi bilan tenglashadi: 27 tadan jihoz, hammasi o'qish bilan
-- ochiladi.
--
-- Keyin pul mexanizmi butunlay olib tashlanadi: narx ustuni va xaridlar
-- jadvali. Xaridlar jadvali bo'sh — to'lov provayderi hech qachon ulanmagan.

UPDATE avatar_items p
   SET unlock_type  = f.unlock_type,
       unlock_value = f.unlock_value,
       unlock_ref   = f.unlock_ref,
       price_uzs    = NULL
  FROM avatar_items f
 WHERE p.unlock_type = 'PAID'
   AND split_part(f.code, '-', 1) = 'buxoro'
   AND substr(f.code, position('-' in f.code) + 1) = substr(p.code, position('-' in p.code) + 1);

-- Egizagi topilmagan PAID qolsa — bu xato, migratsiya to'xtasin.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM avatar_items WHERE unlock_type = 'PAID') THEN
        RAISE EXCEPTION 'Buxoro egizagi topilmagan PAID jihoz qoldi';
    END IF;
END $$;

DROP TABLE IF EXISTS avatar_purchases;
ALTER TABLE avatar_items DROP COLUMN IF EXISTS price_uzs;
