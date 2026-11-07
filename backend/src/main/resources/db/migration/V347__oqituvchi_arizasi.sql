-- O'qituvchi hisobi: «Men o'qituvchiman» arizasi (B52).
--
-- Ilgari o'qituvchi faqat bolalar ro'yxatidan o'tib, metodist qo'lda TEACHER
-- rolini bergach paydo bo'lardi. Endi ro'yxatda alohida yo'l bor: ariza
-- PENDING holatida saqlanadi, metodist panelda tasdiqlaydi yoki rad etadi.
-- Rol (users.role) avvalgidek haqiqiy ruxsat manbai; teacher_status — faqat
-- ariza holati.

ALTER TABLE users
    ADD COLUMN teacher_status       TEXT
        CHECK (teacher_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    ADD COLUMN teacher_requested_at TIMESTAMPTZ,
    ADD COLUMN teacher_reviewed_at  TIMESTAMPTZ;

-- Navbat kichik, lekin panel har ochilganda so'raladi
CREATE INDEX users_teacher_pending_idx ON users (teacher_requested_at)
    WHERE teacher_status = 'PENDING';

-- O'qituvchi (va administrator) profili ochiq reytingda ko'rinmaydi:
-- bolalar jadvalida kattalar bo'lmasin.
ALTER TABLE learner_profiles
    ADD COLUMN excluded_from_ranking BOOLEAN NOT NULL DEFAULT false;

UPDATE learner_profiles p
   SET excluded_from_ranking = true
  FROM users u
 WHERE u.id = p.user_id AND u.role IN ('TEACHER', 'ADMIN');

-- Mavjud o'qituvchilar — allaqachon tasdiqlangan
UPDATE users
   SET teacher_status = 'APPROVED', teacher_reviewed_at = now()
 WHERE role = 'TEACHER';
