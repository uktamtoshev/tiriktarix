-- Xatolar daftari (B11): noto'g'ri javob berilgan savollar oraliqlar bilan
-- qaytariladi (1 → 3 → 7 → 14 kun). Ikki marta ketma-ket to'g'ri yechilsa —
-- xato yopiladi va +5 XP beriladi.
--
-- Manba — QuizService.submit dagi javob tahlili (har bir noto'g'ri javob
-- bitta yozuv). quiz_answers jadvaliga bog'lanmaymiz: daftar o'z holatini
-- (quti, ketma-ket to'g'ri javoblar, muddat) o'zi saqlaydi.
--
-- ON DELETE CASCADE ikkala tashqi kalitda: profil o'chirilganda yoki savol
-- bankdan olib tashlanganda daftar yozuvlari o'z-o'zidan yo'qoladi.

CREATE TABLE review_items (
    id             BIGSERIAL   PRIMARY KEY,
    profile_id     BIGINT      NOT NULL REFERENCES learner_profiles (id) ON DELETE CASCADE,
    question_id    BIGINT      NOT NULL REFERENCES quiz_questions (id) ON DELETE CASCADE,
    -- 0 — darhol, 1..4 — 1 / 3 / 7 / 14 kundan keyin
    box            INT         NOT NULL DEFAULT 0 CHECK (box BETWEEN 0 AND 4),
    -- Ketma-ket to'g'ri javoblar; 2 ga yetsa yozuv yopiladi
    correct_streak INT         NOT NULL DEFAULT 0,
    due_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- null — xato hali ochiq
    closed_at      TIMESTAMPTZ,
    wrong_count    INT         NOT NULL DEFAULT 1,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bitta savol — bitta yozuv: takroriy xato wrong_count ni oshiradi
    CONSTRAINT review_items_profile_question_uq UNIQUE (profile_id, question_id)
);

-- «Hozir takrorlash vaqti kelganlar» — faqat ochiq yozuvlar bo'yicha
CREATE INDEX review_items_due_idx ON review_items (profile_id, due_at) WHERE closed_at IS NULL;
