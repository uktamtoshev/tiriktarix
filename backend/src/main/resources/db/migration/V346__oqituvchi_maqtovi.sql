-- O'qituvchi maqtovi va ballari — bir bosishda (B30, ClassDojo uslubi).
--
-- O'qituvchi sinf yoki bitta o'quvchiga 6 plitkadan birini yuboradi; bola
-- profilda «muhrlangan xat» ko'radi, XP oladi va faqat «Rahmat» deb javob
-- bera oladi — chat yo'q. Kuniga bitta o'qituvchidan bitta stiker (xizmatda
-- tekshiriladi: created_at Toshkent kuni bo'yicha — ifodali indeks
-- IMMUTABLE bo'lmagani uchun bazada cheklab bo'lmaydi).

CREATE TABLE teacher_awards (
    id              BIGSERIAL   PRIMARY KEY,
    teacher_user_id BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    profile_id      BIGINT      NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    classroom_id    BIGINT      REFERENCES classrooms(id) ON DELETE SET NULL,
    skill_code      TEXT        NOT NULL CHECK (skill_code IN (
        'BARAKALLA', 'FAOL', 'DARSDA_SORAYMAN', 'YANA_URIN', 'TEZ_OSDI', 'YORDAMCHI')),
    xp              INTEGER     NOT NULL DEFAULT 5 CHECK (xp BETWEEN 0 AND 10),
    text_uz         TEXT        CHECK (char_length(text_uz) <= 300),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    seen_at         TIMESTAMPTZ,
    thanked_at      TIMESTAMPTZ
);

CREATE INDEX teacher_awards_profile_idx   ON teacher_awards (profile_id, created_at DESC);
CREATE INDEX teacher_awards_classroom_idx ON teacher_awards (classroom_id, created_at DESC);

-- Yangi ochilish turi: unlock_value ta o'qituvchi maqtovi.
ALTER TABLE avatar_items DROP CONSTRAINT IF EXISTS avatar_items_unlock_type_check;
ALTER TABLE avatar_items ADD CONSTRAINT avatar_items_unlock_type_check
    CHECK (unlock_type IN (
        'LEVEL', 'TOTAL_XP', 'STREAK',
        'QUIZ_PERFECT', 'ERA_TEST_SCORE', 'HERO_QUIZ_SCORE',
        'RIDDLE_COUNT', 'TALK_HEROES',
        'TEACHER_AWARDS'    -- unlock_value ta o'qituvchi maqtovi
    ));

-- Nodir jihozlar — faqat ustoz maqtovi bilan ochiladi.
INSERT INTO avatar_items (code, name_uz, name_ru, slot, description_uz, description_ru,
                          unlock_type, unlock_value, unlock_ref, ordinal, rarity)
SELECT v.code, v.name_uz, v.name_ru, v.slot, v.description_uz, v.description_ru,
       'TEACHER_AWARDS', v.need, NULL,
       (SELECT COALESCE(MAX(ordinal), 0) FROM avatar_items) + v.n, 'RARE'
FROM (VALUES
    (1, 'ustoz-muhri',   'Ustoz muhri',   'Печать наставника',  'ACCESSORY', 'O''qituvchidan 3 ta maqtov olganlarga',  'За 3 похвалы от учителя',  3),
    (2, 'ustoz-sallasi', 'Ustoz sallasi', 'Чалма наставника',   'HEAD',      'O''qituvchidan 10 ta maqtov olganlarga', 'За 10 похвал от учителя', 10)
) AS v(n, code, name_uz, name_ru, slot, description_uz, description_ru, need)
WHERE NOT EXISTS (SELECT 1 FROM avatar_items a WHERE a.code = v.code);
