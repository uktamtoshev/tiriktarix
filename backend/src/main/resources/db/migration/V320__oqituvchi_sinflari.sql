-- O'qituvchi kabineti: sinflar va o'quvchining sinfga a'zoligi.
--
-- MODEL. O'qituvchi — oddiy hisob, unga metodist boshqaruv panelidan
-- TEACHER rolini beradi. O'qituvchi sinf yaratadi, tizim unga qisqa kod
-- beradi (masalan, K7M3PX). O'quvchi kodni profilida kiritadi — shu bilan
-- sinfga qo'shiladi. O'qituvchi o'z sinfidagi bolalarning XP, seriyasi,
-- testlari va suhbatlarini ko'radi — faqat o'zinikini.
--
-- Sinf kodi — umumiy sir: kim bilsa, kirishi mumkin. Pilot uchun yetarli;
-- kod o'qituvchining o'zi tomonidan tarqatiladi.

CREATE TABLE classrooms (
    id              BIGSERIAL PRIMARY KEY,
    code            TEXT NOT NULL UNIQUE,
    name_uz         TEXT NOT NULL,
    teacher_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    school_uz       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX classrooms_teacher_idx ON classrooms(teacher_user_id);

-- O'quvchi bir vaqtda bitta sinfda. Sinf o'chsa, bola sinfsiz qoladi,
-- progressi saqlanadi.
ALTER TABLE learner_profiles
    ADD COLUMN classroom_id BIGINT REFERENCES classrooms(id) ON DELETE SET NULL;

CREATE INDEX learner_profiles_classroom_idx ON learner_profiles(classroom_id);
