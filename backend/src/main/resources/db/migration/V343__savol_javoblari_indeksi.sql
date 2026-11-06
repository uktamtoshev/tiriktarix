-- Savollar hisoboti (B57): sinf bo'yicha davr kesimida javoblarni o'qish va
-- topshiriq bo'yicha jadval uchun indekslar. quiz_answers — V335 jadvali
-- (vaqt ustuni answered_at).
--
-- «Eng qiyin savollar» hisoboti sinf o'quvchilarining davr ichidagi javoblarini
-- (profile_id IN (...) AND answered_at > ?) bir so'rovda o'qiydi; topshiriq
-- jadvali esa mavzu (scope) prefiksi bo'yicha. IF NOT EXISTS — takror xato bermaydi.
CREATE INDEX IF NOT EXISTS idx_quiz_answers_profile_answered ON quiz_answers (profile_id, answered_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_question_answered ON quiz_answers (question_id, answered_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_scope ON quiz_answers (scope text_pattern_ops);

-- «Shu savollardan topshiriq»: o'qituvchi topshirig'ining yangi turi QUESTIONS —
-- mavzu emas, aniq savollar ro'yxati. Savollar alohida jadvalda (tartib bilan).
ALTER TABLE classroom_assignments DROP CONSTRAINT IF EXISTS classroom_assignments_kind_check;
ALTER TABLE classroom_assignments
    ADD CONSTRAINT classroom_assignments_kind_check
    CHECK (kind IN ('QUIZ_ERA', 'QUIZ_HERO', 'FILM', 'HERO_TALK', 'CARDS', 'QUESTIONS'));

-- ON DELETE CASCADE: topshiriq yoki savol o'chirilganda satr o'z-o'zidan yo'qoladi.
CREATE TABLE IF NOT EXISTS assignment_questions (
    assignment_id BIGINT NOT NULL REFERENCES classroom_assignments (id) ON DELETE CASCADE,
    question_id   BIGINT NOT NULL REFERENCES quiz_questions (id) ON DELETE CASCADE,
    position      INT    NOT NULL DEFAULT 0,
    PRIMARY KEY (assignment_id, question_id)
);
