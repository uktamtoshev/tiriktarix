-- V327 o'zi yozganidek: "CC BY / CC BY-SA uchun muallif ko'rsatilishi SHART".
-- Ammo muallif ismi faqat `portrait_source` ustunida turardi, u esa faqat
-- boshqaruv panelida ko'rinadi (frontend/src/app/(shell)/qahramonlar/**
-- sahifalari saytda `portrait_caption_uz/_ru` ni ko'rsatadi, `portrait_source`
-- emas). Natijada bola ko'rgan sahifada muallif ismi umuman yo'q edi —
-- litsenziya shartiga amal qilinmagan bo'lib chiqadi.
--
-- Bu migratsiya izohga muallif ismini qo'shadi (mazmuni o'zgarmaydi, faqat
-- «— foto: X» / «— muallif: X» qo'shiladi). Giyosiddin Koshiyda muallif ismi
-- allaqachon izohning o'zida bor edi ("Leonid Kaydalovning rasmi") —
-- unga tegilmaydi. Public domain va CC0 rasmlarda muallif ko'rsatish shart
-- emas — ularga ham tegilmaydi.

UPDATE heroes SET
    portrait_caption_uz = 'Fotosurat, 1925-yil (rang: Alisher Ghulom)',
    portrait_caption_ru = 'Фотография 1925 года (колоризация: Alisher Ghulom)'
WHERE slug = 'cholpon';

UPDATE heroes SET
    portrait_caption_uz = 'Fotosurat, 2006-yil — foto: Husniddin Ato',
    portrait_caption_ru = 'Фотография 2006 года — фото: Husniddin Ato'
WHERE slug = 'erkin-vohidov';

UPDATE heroes SET
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas) — foto: Bobonazarovna',
    portrait_caption_ru = 'Памятник, современный (не портрет) — фото: Bobonazarovna'
WHERE slug = 'abdurauf-fitrat';

UPDATE heroes SET
    portrait_caption_uz = 'Gravyura uslubidagi tasvir, 1973-yilgi marka asosida (portret emas) — muallif: Michel Bakni',
    portrait_caption_ru = 'Изображение в стиле гравюры, по марке 1973 года (не портрет) — автор: Michel Bakni'
WHERE slug = 'abu-rayhon-beruniy';

UPDATE heroes SET
    portrait_caption_uz = 'Urganchdagi haykal, zamonaviy — foto: Adam Harangozó',
    portrait_caption_ru = 'Памятник в Ургенче, современный — фото: Adam Harangozó'
WHERE slug = 'al-xorazmiy';

UPDATE heroes SET
    portrait_caption_uz = 'Byust, Pinarbashi (Turkiya), zamonaviy (portret emas) — foto: Vikiçizer',
    portrait_caption_ru = 'Бюст в Пынарбашы (Турция), современный (не портрет) — фото: Vikiçizer'
WHERE slug = 'bumin-xoqon';

UPDATE heroes SET
    portrait_caption_uz = 'Imom al-Buxoriy yodgorlik majmuasi (bino surati, portret emas) — foto: MinaUktamova',
    portrait_caption_ru = 'Мемориальный комплекс Имама аль-Бухари (снимок здания, не портрет) — фото: MinaUktamova'
WHERE slug = 'imom-al-buxoriy';
