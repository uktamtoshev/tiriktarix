-- Halol nazorat (B91): javoblar muddatdan keyin ochiladi va/yoki har kimga o'z varianti.
ALTER TABLE classroom_assignments
    ADD COLUMN IF NOT EXISTS reveal_after_due  BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS per_pupil_variant BOOLEAN NOT NULL DEFAULT FALSE,
    -- Javoblar ochilgan payt (RevealScheduler): bildirishnoma va xatolar daftari bir marta.
    ADD COLUMN IF NOT EXISTS revealed_at       TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_classroom_assignments_reveal_pending
    ON classroom_assignments (due_at) WHERE reveal_after_due AND revealed_at IS NULL;
