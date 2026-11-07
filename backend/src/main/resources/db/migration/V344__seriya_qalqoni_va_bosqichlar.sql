-- Seriya qalqoni va bosqich bayramlari (B05).
--
-- QALQON. Bola bir kunni o'tkazib yuborsa, seriya 1 ga tushib ketardi —
-- bu eng ko'p xafa qiladigan joy edi. Endi profilda 0–2 ta qalqon turadi:
-- aynan BIR kun o'tkazilganda bittasi sarflanadi va seriya saqlanadi.
-- Qalqon sotilmaydi: har 7 kunlik seriya uchun va xatosiz test uchun beriladi.
--
-- BOSQICH. 3/7/14/30/100 kunda bola «muhr» ekranini ko'radi va jihoz oladi.
-- Ko'rilgan bosqich saqlanadi — ekran bir marta chiqadi.

ALTER TABLE learner_profiles
    ADD COLUMN streak_shields        INTEGER NOT NULL DEFAULT 0
        CHECK (streak_shields BETWEEN 0 AND 2),
    ADD COLUMN shield_awarded_streak INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN shield_used_on        DATE,
    ADD COLUMN milestone_seen        INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN best_streak           INTEGER NOT NULL DEFAULT 0;

UPDATE learner_profiles SET best_streak = streak_days;

-- Mavjud o'quvchilar uchun bosqich ekrani «birdaniga» chiqib ketmasin:
-- allaqachon erishilgan bosqichlar ko'rilgan hisoblanadi (bayram faqat yangi bosqichlarga).
-- Qalqon ham 7 ning karrali kunlari uchun qaytadan berilmaydi.
UPDATE learner_profiles
   SET milestone_seen = COALESCE((SELECT MAX(m) FROM (VALUES (3), (7), (14), (30), (100)) AS ms(m)
                                   WHERE m <= streak_days), 0),
       shield_awarded_streak = (streak_days / 7) * 7;

-- Haftaning 7 doirasi uchun faol kunlar tarixi: profilda faqat oxirgi kun
-- bor edi, suhbat kunlarini esa conversations dan aniqlab bo'lmaydi
-- (suhbat qayta ishlatiladi).
CREATE TABLE learner_activity_days (
    profile_id BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    day        DATE   NOT NULL,
    PRIMARY KEY (profile_id, day)
);

-- Mavjud seriya — ketma-ket kunlar edi: oxirgi faol kundan boshlab (eng ko'pi bilan 7 kun)
-- orqaga qarab to'ldiramiz, shunda profildagi hafta bo'sh ko'rinmaydi.
INSERT INTO learner_activity_days (profile_id, day)
SELECT p.id, p.last_active_date - g.n
  FROM learner_profiles p
  CROSS JOIN generate_series(0, 6) AS g(n)
 WHERE p.last_active_date IS NOT NULL
   AND p.streak_days > g.n
ON CONFLICT DO NOTHING;

-- Bosqich jihozlari: har bir bosqich uchun STREAK sharti bilan jihoz bo'lsin.
-- Mavjud bo'lsa (V11/V12 kvestlari) — tegilmaydi.
INSERT INTO avatar_items (code, name_uz, name_ru, slot, description_uz, description_ru,
                          unlock_type, unlock_value, unlock_ref, ordinal, rarity)
SELECT v.code, v.name_uz, v.name_ru, v.slot, v.description_uz, v.description_ru,
       'STREAK', v.days, NULL,
       (SELECT COALESCE(MAX(ordinal), 0) FROM avatar_items) + v.n, v.rarity
FROM (VALUES
    (1, 'seriya-tasmasi-3',    'Uch kunlik tasma',    'Трёхдневная лента',    'ACCESSORY', '3 kun ketma-ket shug''ullanganlarga',   'За 3 дня занятий подряд',    3,   'COMMON'),
    (2, 'seriya-kamari-7',     'Haftalik kamar',      'Недельный пояс',       'ACCESSORY', '7 kun ketma-ket shug''ullanganlarga',   'За 7 дней занятий подряд',   7,   'COMMON'),
    (3, 'seriya-tumori-14',    'Ikki haftalik tumor', 'Двухнедельный амулет', 'ACCESSORY', '14 kun ketma-ket shug''ullanganlarga',  'За 14 дней занятий подряд',  14,  'COMMON'),
    (4, 'seriya-dubulgasi-30', 'Oylik dubulg''a',     'Месячный шлем',        'HEAD',      '30 kun ketma-ket shug''ullanganlarga',  'За 30 дней занятий подряд',  30,  'RARE'),
    (5, 'seriya-qalqoni-100',  'Yuz kunlik qalqon',   'Щит ста дней',         'SHIELD',    '100 kun ketma-ket shug''ullanganlarga', 'За 100 дней занятий подряд', 100, 'RARE')
) AS v(n, code, name_uz, name_ru, slot, description_uz, description_ru, days, rarity)
WHERE NOT EXISTS (
    SELECT 1 FROM avatar_items a WHERE a.unlock_type = 'STREAK' AND a.unlock_value = v.days
);
