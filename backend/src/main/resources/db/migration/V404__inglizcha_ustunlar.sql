-- Inglizcha interfeys uchun qolgan kontent jadvallariga *_en ustunlari.
-- Bo'sh (NULL) ustun — o'zbekcha asl matn ko'rsatiladi. Matnlar V405+ da to'ldiriladi.
ALTER TABLE eras              ADD COLUMN name_en text, ADD COLUMN description_en text, ADD COLUMN biography_en text;
ALTER TABLE historical_events ADD COLUMN title_en text, ADD COLUMN location_en text, ADD COLUMN description_en text;
ALTER TABLE films             ADD COLUMN title_en text, ADD COLUMN synopsis_en text;
ALTER TABLE map_features      ADD COLUMN name_en text, ADD COLUMN description_en text;
ALTER TABLE achievements      ADD COLUMN title_en text, ADD COLUMN description_en text;
ALTER TABLE archetypes        ADD COLUMN name_en text, ADD COLUMN tagline_en text;
ALTER TABLE ranks             ADD COLUMN name_en text;
ALTER TABLE avatar_items      ADD COLUMN name_en text, ADD COLUMN description_en text;
ALTER TABLE heroes            ADD COLUMN name_en text, ADD COLUMN title_en text, ADD COLUMN bio_en text,
                              ADD COLUMN greeting_en text, ADD COLUMN portrait_caption_en text,
                              ADD COLUMN biography_en text, ADD COLUMN summary_en jsonb;
ALTER TABLE quiz_questions    ADD COLUMN question_en text, ADD COLUMN options_en jsonb, ADD COLUMN explanation_en text;
