-- «Ikkinchi imkoniyat» va test ichidagi seriya (V339).
-- XP endi faqat birinchi urinishda emas: rekord yangilansa — bandning yarmi.
-- Har bir natijada eng uzun ketma-ket to'g'ri javoblar seriyasi saqlanadi —
-- «O'n ketma-ket» yutug'i shundan hisoblanadi.

ALTER TABLE quiz_results ADD COLUMN best_streak   INT     NOT NULL DEFAULT 0;
ALTER TABLE quiz_results ADD COLUMN record_beaten BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_metric_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_metric_check CHECK (metric IN (
    'XP', 'STREAK_DAYS', 'TOTAL_QUIZZES', 'PERFECT_QUIZZES', 'TOTAL_QUESTIONS',
    'CONVERSATIONS', 'HEROES_TALKED', 'RIDDLE_SOLVED',
    'FILMS_COMPLETED', 'DUEL_WINS', 'CLASS_JOINED', 'PERFECT_STREAK',
    'ERAS_EXPLORED', 'WEEKEND_DAYS', 'EARLY_QUIZZES', 'TOP_OF_CLASS_WEEK',
    'BEST_ANSWER_STREAK'));

INSERT INTO achievements (code, metric, target, title_uz, title_ru, description_uz, description_ru, emoji, ordinal) VALUES
('on-ketma-ket', 'BEST_ANSWER_STREAK', 10, 'O''n ketma-ket', 'Десять подряд',
 'Bitta testda 10 ta savolga ketma-ket to''g''ri javob ber', 'Ответь верно на десять вопросов подряд в одном тесте', '⚡', 23);
