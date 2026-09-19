-- Ajdodning ovozi jinsiga qarab: ayol ajdodlar — ayol ovozi, erkak
-- ajdodlar — erkak ovozi. Hozirgi TTS (Chatterbox) bitta ovozda gapiradi,
-- shuning uchun erkak ajdodlarga u yaramaydi: erkak ovozi ulanguncha ular
-- JIM turadi, ayollar esa hozirgi ovoz bilan gapiradi.
--
-- Erkak ovozi ulash — paneldagi TTS_MALE yozuviga manzil qo'yish, kod
-- o'zgarmaydi. Jins ustuni metodist tomonidan paneldan tuzatiladi.

ALTER TABLE heroes ADD COLUMN voice_gender TEXT NOT NULL DEFAULT 'MALE';

UPDATE heroes SET voice_gender = 'FEMALE' WHERE slug IN (
    'tomaris', 'saroymulkxonim', 'gavharshod-begim', 'uvaysiy', 'nodira',
    'dilshod-otin', 'anbar-otin', 'lutfixonim-sarimsoqova', 'tamara-xonim',
    'zulfiya', 'dilbar-abdurahmonova', 'halima-nosirova',
    'mukarrama-turgunboyeva', 'zebo-ganiyeva', 'sora-eshonturayeva',
    'halima-xudoyberdiyeva'
);

-- 16 ta ayol ajdod bo'lishi kerak; slug xato bo'lsa — migratsiya to'xtasin
DO $$
DECLARE n int;
BEGIN
    SELECT count(*) INTO n FROM heroes WHERE voice_gender = 'FEMALE';
    IF n <> 16 THEN
        RAISE EXCEPTION 'Ayol ajdodlar soni 16 emas: %', n;
    END IF;
END $$;

-- Paneldagi yozuvlar: hozirgisi — ayol ovozi; erkak ovozi uchun yangi
-- yozuv, manzili bo'sh (metodist qo'yadi). Faol turadi, chunki manzilsiz
-- yozuvni kod baribir «ulanmagan» deb hisoblaydi.
UPDATE integration_keys
   SET label = 'Озвучка (TTS) — женский голос',
       notes = 'Ayol ajdodlar shu ovoz bilan gapiradi. Sir maydoniga to''liq manzil (…/synthesize) yoziladi — kalitsiz rejim.'
 WHERE code = 'TTS_MAIN';

INSERT INTO integration_keys (code, kind, label, provider, active, notes, updated_at)
SELECT 'TTS_MALE', 'TTS', 'Озвучка (TTS) — мужской голос', NULL, true,
       'Erkak ajdodlar shu ovoz bilan gapiradi. Manzil qo''yilmaguncha ular jim turadi. Sir maydoniga to''liq manzil (…/synthesize) yoziladi.',
       now()
 WHERE NOT EXISTS (SELECT 1 FROM integration_keys WHERE code = 'TTS_MALE');
