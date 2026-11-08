-- Kirishsiz topshiriq (B77): qisqa kod (K7P3) va mehmon natijalari.
--
-- HAQIQAT: sinfda 30 bola, 10 ta telefon, yarmida hisob yo'q. Bola
-- tiriktarix.uz/v/K7P3 ni ochadi, faqat ismini yozadi va testni yechadi.
-- Hisob ochilmaydi, aloqa ma'lumoti yig'ilmaydi — faqat ism (2–40 belgi)
-- va brauzerning anonim clientId si saqlanadi. Keyin shu brauzerdan
-- ro'yxatdan o'tsa, natija hisobga «yopishadi» (attached_profile_id);
-- o'qituvchi esa natijani ro'yxatdagi bolaga o'zi ham bog'lay oladi.

ALTER TABLE classroom_assignments
    ADD COLUMN guest_code VARCHAR(4);

-- Mavjud topshiriqlarga kod darhol beriladi (alifbo ClassroomService.CODE_ALPHABET
-- bilan bir xil: 0/O, 1/I/L yo'q — doskadan ko'chirganda adashmasin).
DO $$
DECLARE
    r        RECORD;
    c        TEXT;
    alphabet TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
BEGIN
    FOR r IN SELECT id FROM classroom_assignments WHERE guest_code IS NULL ORDER BY id LOOP
        LOOP
            c := '';
            FOR i IN 1..4 LOOP
                c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
            END LOOP;
            EXIT WHEN NOT EXISTS (SELECT 1 FROM classroom_assignments WHERE guest_code = c);
        END LOOP;
        UPDATE classroom_assignments SET guest_code = c WHERE id = r.id;
    END LOOP;
END $$;

-- NULL ga ruxsat (eski sinovlar/qo'lda yaratilgan satrlar), lekin bor bo'lsa — yagona.
CREATE UNIQUE INDEX classroom_assignments_guest_code_idx ON classroom_assignments (guest_code)
    WHERE guest_code IS NOT NULL;

CREATE TABLE assignment_guest_results (
    id                  BIGSERIAL PRIMARY KEY,
    assignment_id       BIGINT NOT NULL REFERENCES classroom_assignments(id) ON DELETE CASCADE,
    display_name        VARCHAR(40) NOT NULL,
    anonymous_client_id VARCHAR(64) NOT NULL,
    score               INT NOT NULL,
    total               INT NOT NULL,
    xp_earned           INT NOT NULL DEFAULT 0,
    attached_profile_id BIGINT REFERENCES learner_profiles(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- bitta brauzer — bitta topshiriqqa bitta qator (qayta urinish yangilaydi)
    CONSTRAINT assignment_guest_once UNIQUE (assignment_id, anonymous_client_id)
);

CREATE INDEX assignment_guest_results_assignment_idx ON assignment_guest_results (assignment_id);
CREATE INDEX assignment_guest_results_client_idx ON assignment_guest_results (anonymous_client_id);
