-- O'yin-topshiriq (B90): o'qituvchi o'yin, davr va maqsad (jami ball) tanlaydi;
-- bajarilgani quiz_results dagi game:{tur}:{davr} natijalari yig'indisidan hisoblanadi.
-- Cheklov nomi — V343 qayta yaratgani bilan bir xil; ro'yxat to'liq bo'lishi shart.
ALTER TABLE classroom_assignments DROP CONSTRAINT IF EXISTS classroom_assignments_kind_check;
ALTER TABLE classroom_assignments
    ADD CONSTRAINT classroom_assignments_kind_check
    CHECK (kind IN ('QUIZ_ERA', 'QUIZ_HERO', 'FILM', 'HERO_TALK', 'CARDS', 'QUESTIONS', 'GAME'));

-- Maqsad: topshiriq berilgandan keyingi barcha raundlar ballari yig'indisi; faqat GAME uchun.
-- Indeks kerak emas: profile_id + created_at bo'yicha tanlov idx_quiz_results_profile (V1) bilan qoplangan.
ALTER TABLE classroom_assignments
    ADD COLUMN IF NOT EXISTS goal_points INT CHECK (goal_points IS NULL OR goal_points BETWEEN 1 AND 200);
