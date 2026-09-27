-- CC BY-SA litsenziyali 6 portret majburiyatsiz (public domain) tasvirga
-- almashtirildi. CC BY-SA tasvirni qayta ishlash litsenziyani olib tashlamaydi
-- (hosila asar ham CC BY-SA bo'lib qoladi), shuning uchun yo'l bitta — boshqa,
-- erkin tasvir topish. Topilganlari:
--   * O'zbekiston pochta markalari — rasmiy davlat belgisi, public domain;
--   * XX asr o'rtalaridagi fotosuratlar — muallifi noma'lum, public domain.
-- Ikki holatda (Tansiqboyev, Xo'jayev) haykal o'rniga haqiqiy fotosurat
-- chiqdi — bu mazmun jihatdan ham yaxshilanish.
-- Eski CC BY-SA fayllar diskdan olib tashlandi.

UPDATE heroes SET portrait_url = '/portretlar/cholpon-marka.jpg', portrait_kind = 'PHOTO',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 1997 (fotosurat asosida)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 1997 (по фотографии)',
    portrait_source     = 'Wikimedia Commons — «Choʻlpon 1997 Uzbekistan stamp.jpg», O''zbekiston pochtasi, 1997 — public domain'
WHERE slug = 'cholpon';

UPDATE heroes SET portrait_url = '/portretlar/abdurauf-fitrat-marka.jpg', portrait_kind = 'PHOTO',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 1996 (fotosurat asosida)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 1996 (по фотографии)',
    portrait_source     = 'Wikimedia Commons — «Uzbek Abdurauf Fitrat stamp.jpg», O''zbekiston pochtasi, 1996 — public domain'
WHERE slug = 'abdurauf-fitrat';

UPDATE heroes SET portrait_url = '/portretlar/ajiniyoz-marka.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 2000 (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 2000 (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Uzbekistan stamp №254.jpg», O''zbekiston pochtasi, 2000 — public domain'
WHERE slug = 'ajiniyoz';

UPDATE heroes SET portrait_url = '/portretlar/berdaq-marka.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 2001 — haykali (portret emas)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 2001 — памятник (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Miuz310.jpg», O''zbekiston pochtasi, 2001 — public domain'
WHERE slug = 'berdaq';

UPDATE heroes SET portrait_url = '/portretlar/orol-tansiqboyev-foto.jpg', portrait_kind = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, XX asr',
    portrait_caption_ru = 'Фотография, XX век',
    portrait_source     = 'Wikimedia Commons — «Oʻrol Tansiqboyev.jpg», muallifi noma''lum — public domain'
WHERE slug = 'orol-tansiqboyev';

UPDATE heroes SET portrait_url = '/portretlar/fayzulla-xojayev-foto.jpg', portrait_kind = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1920-yillar',
    portrait_caption_ru = 'Фотография, 1920-е годы',
    portrait_source     = 'Wikimedia Commons — «Ходжаев Файзулла Губайдулаевич (1896).jpg», muallifi noma''lum — public domain'
WHERE slug = 'fayzulla-xojayev';
