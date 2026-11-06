-- O'qituvchi topshiriqlari (B27): o'qituvchi sinfga muddatli topshiriq beradi,
-- bajarilgani quiz_results / film_watches / conversations / card_sessions dan
-- AVTOMATIK hisoblanadi — «topshirish» tugmasi yo'q.
--
-- ON DELETE CASCADE: sinf, o'qituvchi yoki profil o'chirilganda (boshqaruv
-- paneli) bog'liq satrlar o'z-o'zidan yo'qoladi — mavjud o'chirish kodiga
-- tegilmaydi.

CREATE TABLE classroom_assignments (
    id              BIGSERIAL PRIMARY KEY,
    classroom_id    BIGINT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
    teacher_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind            TEXT NOT NULL CHECK (kind IN ('QUIZ_ERA', 'QUIZ_HERO', 'FILM', 'HERO_TALK', 'CARDS')),
    -- quiz_results dagi kabi: era:{code}, hero:{slug}, film:{id}
    scope           TEXT NOT NULL,
    title_uz        TEXT NOT NULL,
    title_ru        TEXT,
    due_at          TIMESTAMPTZ NOT NULL,
    -- foizda; NULL — bajarilgani yetarli
    min_score       INT CHECK (min_score IS NULL OR min_score BETWEEN 1 AND 100),
    attempts        INT CHECK (attempts IS NULL OR attempts >= 1),
    bonus_xp        INT NOT NULL DEFAULT 20,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at       TIMESTAMPTZ
);

CREATE INDEX classroom_assignments_class_idx ON classroom_assignments(classroom_id, due_at);

-- Alohida o'quvchilar uchun topshiriq; satr bo'lmasa — butun sinfga.
CREATE TABLE assignment_targets (
    assignment_id BIGINT NOT NULL REFERENCES classroom_assignments(id) ON DELETE CASCADE,
    profile_id    BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    PRIMARY KEY (assignment_id, profile_id)
);

-- Bajarilgani bir marta yoziladi — bonus XP ikki marta berilmasin.
CREATE TABLE assignment_completions (
    assignment_id  BIGINT NOT NULL REFERENCES classroom_assignments(id) ON DELETE CASCADE,
    profile_id     BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    completed_at   TIMESTAMPTZ NOT NULL,
    best_score_pct INT,
    late           BOOLEAN NOT NULL DEFAULT false,
    bonus_xp       INT NOT NULL DEFAULT 0,
    PRIMARY KEY (assignment_id, profile_id)
);

-- Flesh-kartalar to'plami tugatilgani (CARDS turidagi topshiriq uchun).
CREATE TABLE card_sessions (
    id         BIGSERIAL PRIMARY KEY,
    profile_id BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    scope      TEXT NOT NULL,
    cards      INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX card_sessions_profile_idx ON card_sessions(profile_id, created_at);
