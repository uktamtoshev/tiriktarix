-- Kunlik sandiq (B02). Bola kunning uchta topshirig'ini bajargach sandiqni
-- ochadi va XP oladi. TOPSHIRIQLAR VA ULARNING BAJARILISHI BU YERDA
-- SAQLANMAYDI: ular har so'rovda quiz_results, chat_messages va film_watches
-- dan qayta hisoblanadi (DailyQuestService). Bazada faqat «sandiq ochildi»
-- fakti turadi: bir profil — bir kun (Toshkent) — bitta sandiq.
--
-- reward_kind hozircha faqat 'XP'; 'ITEM' (qurolxona jihozi) va 'SHIELD'
-- (seriya qalqoni) keyingi sprintlar uchun zaxiralangan.
--
-- ON DELETE CASCADE: profil o'chirilganda (boshqaruv paneli) sandiqlar
-- o'z-o'zidan yo'qoladi — mavjud o'chirish kodiga tegilmaydi.

CREATE TABLE daily_chests (
    id           BIGSERIAL PRIMARY KEY,
    profile_id   BIGINT NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    day          DATE NOT NULL,
    opened_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    reward_kind  TEXT NOT NULL DEFAULT 'XP',
    reward_value INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT daily_chests_profile_day_uniq UNIQUE (profile_id, day),
    CONSTRAINT daily_chests_reward_kind_chk CHECK (reward_kind IN ('XP', 'ITEM', 'SHIELD'))
);

CREATE INDEX daily_chests_profile_idx ON daily_chests(profile_id);
