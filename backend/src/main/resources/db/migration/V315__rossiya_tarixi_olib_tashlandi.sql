-- Rossiya tarixi katalogi butunlay olib tashlanadi (V105 dan beri turgan edi).
-- Loyiha yana faqat O'zbekiston tarixiga qaytadi: mamlakat tanlagichi ham,
-- rus tilidagi interfeys ham frontenddan chiqarildi.
--
-- O'chirish tartibi tashqi kalitlarga qarab: avval ajdod va davrga ishora
-- qiluvchi jadvallar, oxirida ajdodlar va davrlar.

-- Bolalarning RU ajdodlar bilan suhbatlari (xabarlar kaskad bilan ketadi)
DELETE FROM chat_messages WHERE conversation_id IN (
    SELECT c.id FROM conversations c JOIN heroes h ON h.id = c.hero_id WHERE h.country = 'RU');
DELETE FROM conversations WHERE hero_id IN (SELECT id FROM heroes WHERE country = 'RU');

-- Kontent: kartochkalar, savollar, voqealar
DELETE FROM fact_cards WHERE country = 'RU'
    OR hero_id IN (SELECT id FROM heroes WHERE country = 'RU')
    OR era_id IN (SELECT id FROM eras WHERE country = 'RU');
DELETE FROM quiz_questions WHERE country = 'RU'
    OR hero_id IN (SELECT id FROM heroes WHERE country = 'RU')
    OR era_id IN (SELECT id FROM eras WHERE country = 'RU');
DELETE FROM historical_events WHERE country = 'RU'
    OR era_id IN (SELECT id FROM eras WHERE country = 'RU');
DELETE FROM films WHERE country = 'RU'
    OR hero_id IN (SELECT id FROM heroes WHERE country = 'RU')
    OR era_id IN (SELECT id FROM eras WHERE country = 'RU');
DELETE FROM map_features WHERE country = 'RU'
    OR era_id IN (SELECT id FROM eras WHERE country = 'RU');

-- Ajdodlar va davrlar
DELETE FROM heroes WHERE country = 'RU';
DELETE FROM eras WHERE country = 'RU';
