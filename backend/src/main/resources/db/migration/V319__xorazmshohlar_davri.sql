-- Davrlar lentasidagi bo'shliq yopiladi: Arablar davri 999-yilda tugaydi,
-- Temuriylar davri 1370-yilda boshlanadi. Oradagi 370 yil — Qoraxoniylar,
-- Saljuqiylar, Xorazmshohlar va mo'g'ullar istilosi — hech qaysi davrga
-- kirmasdi. Shu sabab 11 ajdod (Yassaviy, Zamaxshariy, Marg'inoniy, Kubro,
-- Manguberdi va boshqalar — hammasi 1027–1398 yillarda yashagan) davrsiz
-- turardi: davr filtrida, vaqt o'qida va davr testida ko'rinmasdi.
--
-- Yangi davr Arablar va Temuriylar orasiga kiradi; keyingi davrlarning
-- tartib raqami bittaga suriladi. 11 ajdod, ularning 100 kartochkasi va
-- 33 savoli shu davrga bog'lanadi — davr testi va kutubxona filtri
-- darhol to'ladi.
--
-- Tavsif bir jumla, boshqa davrlardagidek. Kengaytirilgan matn
-- (biography_uz) hozircha yo'q — boshqa davrlarda ham yo'q.
--
-- Idempotent: Flyway qayta ishga tushganda davr allaqachon bo'lsa, hech
-- narsa qilmaydi.

DO $$
DECLARE
    yangi_id bigint;
BEGIN
    IF EXISTS (SELECT 1 FROM eras WHERE code = 'xorazmshohlar') THEN
        RETURN;
    END IF;

    UPDATE eras SET ordinal = ordinal + 1
     WHERE country = 'UZ' AND ordinal >= (SELECT ordinal FROM eras WHERE code = 'temuriylar');

    INSERT INTO eras (code, name_uz, ordinal, year_from, year_to, description_uz, country, biography_verified)
    VALUES ('xorazmshohlar', 'Xorazmshohlar davri',
            (SELECT ordinal FROM eras WHERE code = 'arab') + 1,
            1000, 1369,
            'Qoraxoniylar, Saljuqiylar va Xorazmshohlar davlatlari, Yassaviy va Kubro tasavvuf maktablari, mo''g''ullar istilosi va Jaloliddin Manguberdi qarshiligi.',
            'UZ', false)
    RETURNING id INTO yangi_id;

    UPDATE heroes SET era_id = yangi_id
     WHERE country = 'UZ' AND era_id IS NULL
       AND (birth_year BETWEEN 1000 AND 1369 OR death_year BETWEEN 1000 AND 1369
            OR slug = 'temur-malik');   -- Xo'jand mudofaasi, 1220: yillari manbada yo'q

    UPDATE fact_cards SET era_id = yangi_id
     WHERE era_id IS NULL AND hero_id IN (SELECT id FROM heroes WHERE era_id = yangi_id);

    UPDATE quiz_questions SET era_id = yangi_id
     WHERE era_id IS NULL AND hero_id IN (SELECT id FROM heroes WHERE era_id = yangi_id);
END $$;
