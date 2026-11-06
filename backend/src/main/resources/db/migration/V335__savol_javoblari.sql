-- Savollar bo'yicha javoblar (B10).
--
-- quiz_results faqat JAMLANMANI saqlaydi (ball / jami). Bu jadval esa HAR BIR
-- savolga berilgan javobni yozadi: keyingi sprintlardagi xatolar daftari,
-- maslahatlar va o'qituvchining «eng qiyin savollar» hisoboti shundan quriladi.
--
-- result_id bo'sh bo'lishi mumkin: bellashuvda quiz_results yozilmaydi,
-- javob esa yoziladi. profile_id va scope ataylab takrorlanadi — «bolaning
-- barcha xatolari» so'rovi join'siz ishlasin. hint_used hozircha doim false:
-- maydon B22 (maslahat) uchun oldindan ochilgan.
--
-- ON DELETE CASCADE uchala tashqi kalitda: profil o'chirilganda (boshqaruv
-- paneli), natija o'chirilganda va savol bankdan olib tashlanganda javoblar
-- o'z-o'zidan yo'qoladi — mavjud o'chirish kodiga tegilmaydi.

CREATE TABLE quiz_answers (
    id           BIGSERIAL   PRIMARY KEY,
    result_id    BIGINT      REFERENCES quiz_results (id) ON DELETE CASCADE,
    profile_id   BIGINT      NOT NULL REFERENCES learner_profiles (id) ON DELETE CASCADE,
    question_id  BIGINT      NOT NULL REFERENCES quiz_questions (id) ON DELETE CASCADE,
    scope        TEXT        NOT NULL,
    source       TEXT        NOT NULL DEFAULT 'QUIZ',
    chosen_index INT         NOT NULL,
    correct      BOOLEAN     NOT NULL,
    hint_used    BOOLEAN     NOT NULL DEFAULT FALSE,
    answered_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT quiz_answers_source_chk CHECK (source IN ('QUIZ', 'FILM', 'RIDDLE', 'DUEL'))
);

-- Bolaning javoblari vaqt bo'yicha (xatolar daftari)
CREATE INDEX idx_quiz_answers_profile ON quiz_answers (profile_id, answered_at DESC);
-- Savol bo'yicha statistika (o'qituvchi hisoboti: eng qiyin savollar)
CREATE INDEX idx_quiz_answers_question ON quiz_answers (question_id);
-- Bitta sinov natijasining tafsiloti
CREATE INDEX idx_quiz_answers_result ON quiz_answers (result_id);
-- Faqat xato javoblar — takrorlash ro'yxati uchun
CREATE INDEX idx_quiz_answers_wrong ON quiz_answers (profile_id, question_id) WHERE correct = FALSE;
