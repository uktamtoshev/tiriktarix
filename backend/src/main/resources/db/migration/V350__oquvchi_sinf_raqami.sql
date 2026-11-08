-- O'quvchining sinfi (6–9) — «Nechinchi sinfdasan?» savoliga javob.
--
-- NIMA UCHUN. Onboarding qisqardi: ro'yxatdan o'tishda ism, maktab va hudud
-- endi majburiy emas (V91 tekshiruvi faqat maydon TO'LDIRILGAN bo'lsa
-- ishlaydi). Lekin bolaga mos davrni ko'rsatish uchun bitta raqam yetadi —
-- sinfi. U bosh sahifada va sinovlarda o'z sinfi davrini birinchi qiladi.
-- Ustun ixtiyoriy: eski profillar va mehmonlar bo'sh qoladi.

ALTER TABLE learner_profiles
    ADD COLUMN grade SMALLINT,
    ADD CONSTRAINT learner_profiles_grade_chk CHECK (grade IS NULL OR grade BETWEEN 1 AND 11);
