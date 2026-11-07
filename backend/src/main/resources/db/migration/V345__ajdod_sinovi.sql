-- «Meni sinab ko'r» — ajdod suhbatda aytganidan savol beradi (B19).
--
-- Nega jadval. XP kartochka uchun suhbatda BIR marta beriladi va bir
-- kartochka ikki marta so'ralmaydi — buning uchun qaysi savol berilgani va
-- javob to'g'ri-noto'g'riligi saqlanishi kerak. chat_messages ga yozib
-- bo'lmaydi: u yerda rol USER/HERO va metodist paneli ularni suhbat deb
-- sanaydi. Suhbat o'chsa (profil o'chirilganda) probalar ham ketadi.

CREATE TABLE chat_probes (
    id              BIGSERIAL   PRIMARY KEY,
    conversation_id BIGINT      NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    fact_card_id    BIGINT      NOT NULL REFERENCES fact_cards(id) ON DELETE CASCADE,
    -- NULL — hali javob berilmagan
    correct         BOOLEAN,
    xp_earned       INTEGER     NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX chat_probes_conversation_idx ON chat_probes (conversation_id, created_at DESC);
