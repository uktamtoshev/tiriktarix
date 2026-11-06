-- Maslahat bilan berilgan javob (B22): XP yarmi beriladi, o'qituvchi hisobotida ko'rinadi.
--
-- hint_used ustuni quiz_answers bilan birga V335 da allaqachon yaratilgan (B10 uni
-- B22 uchun oldindan ochgan), shuning uchun ADD COLUMN IF NOT EXISTS — takror xato bermaydi.
-- Qo'shimcha: maslahat bilan berilgan javoblarni tez sanash uchun qisman indeks
-- (o'qituvchi hisoboti: «maslahat bilan yechilgan savollar»).
ALTER TABLE quiz_answers
    ADD COLUMN IF NOT EXISTS hint_used BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_quiz_answers_hinted ON quiz_answers (question_id) WHERE hint_used = TRUE;
