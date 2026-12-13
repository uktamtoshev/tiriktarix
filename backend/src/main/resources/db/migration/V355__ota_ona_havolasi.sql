-- «Ota-onamga ko'rsat» (B50): ota-ona uchun haftalik karta havolasi.
-- Karta SAQLANMAYDI — har ochilishda mavjud jadvallardan hisoblanadi;
-- bu jadval faqat tasodifiy tokenni, bekor qilinganini va ko'rishlar sonini saqlaydi.
-- Token ochiq matnda: o'quvchi o'z havolasini qayta ko'ra olishi kerak (xesh bunga
-- imkon bermaydi). Dump sizib chiqsa ham faqat taxallus ostidagi haftalik yig'indilar ochiladi.
CREATE TABLE IF NOT EXISTS parent_links (
    id             BIGSERIAL PRIMARY KEY,
    profile_id     BIGINT      NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    token          VARCHAR(64) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at     TIMESTAMPTZ,
    last_viewed_at TIMESTAMPTZ,
    view_count     INTEGER     NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    CONSTRAINT parent_links_token_uq UNIQUE (token)
);

-- Bir o'quvchida bir vaqtda bitta faol havola
CREATE UNIQUE INDEX IF NOT EXISTS parent_links_active_uq ON parent_links (profile_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS parent_links_profile_created_idx ON parent_links (profile_id, created_at);
