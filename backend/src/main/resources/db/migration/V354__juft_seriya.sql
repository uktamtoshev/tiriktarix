-- «Juft seriya» (B89): sinfdosh bilan umumiy seriya. Olov SAQLANMAYDI —
-- har o'qishda learner_activity_days dan hisoblanadi; bu jadval faqat
-- juftlik (taklif → faol → tugagan) va «turtki» sanalarini saqlaydi.
CREATE TABLE IF NOT EXISTS pair_streaks (
    id                  BIGSERIAL PRIMARY KEY,
    classroom_id        BIGINT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
    inviter_profile_id  BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    invitee_profile_id  BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    status              TEXT   NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'ACTIVE', 'DECLINED', 'CANCELLED', 'ENDED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    responded_at        TIMESTAMPTZ,
    accepted_on         DATE,
    ended_at            TIMESTAMPTZ,
    ended_by_profile_id BIGINT,
    inviter_nudged_on   DATE,
    invitee_nudged_on   DATE,
    CONSTRAINT pair_streaks_self_chk   CHECK (inviter_profile_id <> invitee_profile_id),
    CONSTRAINT pair_streaks_active_chk CHECK (status <> 'ACTIVE' OR accepted_on IS NOT NULL)
);

-- Bir juftlik uchun bir vaqtda bitta ochiq (kutilayotgan yoki faol) qator
CREATE UNIQUE INDEX IF NOT EXISTS pair_streaks_open_uq ON pair_streaks
    (LEAST(inviter_profile_id, invitee_profile_id), GREATEST(inviter_profile_id, invitee_profile_id))
    WHERE status IN ('PENDING', 'ACTIVE');
CREATE INDEX IF NOT EXISTS pair_streaks_inviter_idx   ON pair_streaks (inviter_profile_id, status);
CREATE INDEX IF NOT EXISTS pair_streaks_invitee_idx   ON pair_streaks (invitee_profile_id, status);
CREATE INDEX IF NOT EXISTS pair_streaks_classroom_idx ON pair_streaks (classroom_id, status);
