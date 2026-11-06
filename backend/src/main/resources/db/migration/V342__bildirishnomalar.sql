-- Sayt ichidagi bildirishnomalar (B29). Push, e-mail, SMS yo'q — faqat qo'ng'iroqcha.
-- Adresat: o'quvchi (profile_id) YOKI o'qituvchi (teacher_user_id) — ikkisidan bittasi.
-- ON DELETE CASCADE: profil yoki hisob o'chirilganda bildirishnomalari ham yo'qoladi.
CREATE TABLE notifications (
    id              BIGSERIAL PRIMARY KEY,
    profile_id      BIGINT REFERENCES learner_profiles(id) ON DELETE CASCADE,
    teacher_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    kind            TEXT NOT NULL,
    title_uz        TEXT NOT NULL,
    title_ru        TEXT,
    body_uz         TEXT,
    body_ru         TEXT,
    link            TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ,
    CONSTRAINT notifications_adresat_chk CHECK (
        (profile_id IS NOT NULL AND teacher_user_id IS NULL) OR
        (profile_id IS NULL AND teacher_user_id IS NOT NULL))
);

-- Lenta (so'nggi 30 ta) — ikkala adresat uchun alohida indeks
CREATE INDEX notifications_profile_idx ON notifications(profile_id, created_at DESC) WHERE profile_id IS NOT NULL;
CREATE INDEX notifications_teacher_idx ON notifications(teacher_user_id, created_at DESC) WHERE teacher_user_id IS NOT NULL;
-- O'qilmaganlar soni va «hammasini o'qildi» — faqat o'qilmagan qatorlar indeksda
CREATE INDEX notifications_unread_profile_idx ON notifications(profile_id) WHERE read_at IS NULL AND profile_id IS NOT NULL;
CREATE INDEX notifications_unread_teacher_idx ON notifications(teacher_user_id) WHERE read_at IS NULL AND teacher_user_id IS NOT NULL;
-- 90 kundan eski qatorlarni tozalash
CREATE INDEX notifications_created_idx ON notifications(created_at);
