-- 24 ta «uslubiy byust» (AI yordamida chizilgan, «portret emas») o'rniga
-- haqiqiy tasvirlar: fotosuratlar, davr miniaturalari, haykallar, rasmlar.
--
-- Qoida: hech narsa o'ylab topilmaydi. Har bir fayl Wikimedia Commons'dan,
-- litsenziyasi Commons API (extmetadata) orqali tekshirilgan va `portrait_source`
-- ga muallif bilan yozilgan — CC BY / CC BY-SA uchun muallif ko'rsatilishi SHART.
-- Fayllar `sips` bilan qirqilgan va kichraytirilgan (JPEG, eng uzun tomon ≤900 px),
-- boshqa ishlov berilmagan.
--
-- Tur (`portrait_kind`) ilgarigi qoidada: PHOTO — odamning o'zi tushgan
-- fotosurat (marka ham shu fotodan); MINIATURE — davr qo'lyozmasidan;
-- ARTWORK — haykal, keyingi davr rasmi yoki tanga: tasvir bor, lekin bu
-- «portret emas», izohda shunday deyilgan.
--
-- 20 ajdodga (Spitamen, Shiroq, Ismoil Somoniy, Muqanna, Behzod, Ali Qushchi,
-- Ogahiy, Uvaysiy, Gavharshodbegim, Abulg'ozi, Munis, Ibrat, Istami xoqon,
-- Narshaxiy, Ubaydulla Xo'jayev, Anbar Otin, Zulfiya, Halima Xudoyberdiyeva,
-- Dilbar Abdurahmonova, Mukarrama Turg'unboyeva) mos erkin tasvir topilmadi —
-- ular hozircha eski holida, keyingi qidiruvda ko'riladi.
--
-- Eski .webp fayllar diskda qoldi (V326 dagi kabi), ularga hech kim murojaat
-- qilmaydi.

-- ---- Fotosuratlar (PHOTO) ------------------------------------------------

UPDATE heroes SET
    portrait_url        = '/portretlar/cholpon-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1925-yil (keyinchalik ranglangan)',
    portrait_caption_ru = 'Фотография 1925 года (позднее колоризована)',
    portrait_source     = 'Wikimedia Commons — «Abdulhamid Cholpon.jpg», 1925-yilgi fotosurat; rang bergan: Alisher Ghulom — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'cholpon';

UPDATE heroes SET
    portrait_url        = '/portretlar/erkin-vohidov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 2006-yil',
    portrait_caption_ru = 'Фотография 2006 года',
    portrait_source     = 'Wikimedia Commons — «Erkin Vohidov 1.jpg», foto: Husniddin Ato, 2006 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'erkin-vohidov';

UPDATE heroes SET
    portrait_url        = '/portretlar/gafur-gulom-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1963-yilgacha',
    portrait_caption_ru = 'Фотография, не позднее 1963 года',
    portrait_source     = 'Wikimedia Commons — «Гафур Гулям (портрет).jpg», «Ленин байрагъы» gazetasi, 1963-yil 9-may, muallifi noma''lum — public domain'
WHERE slug = 'gafur-gulom';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdulla-oripov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat — 2021-yilgi O''zbekiston pochta markasidan',
    portrait_caption_ru = 'Фотография — с почтовой марки Узбекистана 2021 года',
    portrait_source     = 'Wikimedia Commons — «Abdulla Oripov 2021 stamp of Uzbekistan (cropped).jpg» (O''zbekiston pochtasi, 2021) — public domain'
WHERE slug = 'abdulla-oripov';

UPDATE heroes SET
    portrait_url        = '/portretlar/oybek-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat «Guliston» jurnalidan, 1968-yilgacha',
    portrait_caption_ru = 'Фотография из журнала «Гулистон», до 1968 года',
    portrait_source     = 'Wikimedia Commons — «Oybek (Guliston Magazine).jpg», muallifi noma''lum — public domain'
WHERE slug = 'oybek';

UPDATE heroes SET
    portrait_url        = '/portretlar/mahmudxoja-behbudiy-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat — 2026-yilgi O''zbekiston pochta markasidan',
    portrait_caption_ru = 'Фотография — с почтовой марки Узбекистана 2026 года',
    portrait_source     = 'Wikimedia Commons — «Mahmud Khoja Behbudiy 2026 stamp of Uzbekistan.jpg» (O''zbekiston pochtasi, 2026) — public domain'
WHERE slug = 'mahmudxoja-behbudiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/munavvarqori-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat — 2026-yilgi O''zbekiston pochta markasidan',
    portrait_caption_ru = 'Фотография — с почтовой марки Узбекистана 2026 года',
    portrait_source     = 'Wikimedia Commons — «Munawwar Qari 2026 stamp of Uzbekistan.jpg» (O''zbekiston pochtasi, 2026) — public domain'
WHERE slug = 'munavvarqori';

UPDATE heroes SET
    portrait_url        = '/portretlar/tamara-xonim-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1941-yil',
    portrait_caption_ru = 'Фотография 1941 года',
    portrait_source     = 'Wikimedia Commons — «Tamara Khanum photo.jpg», 1941, muallifi noma''lum — public domain'
WHERE slug = 'tamara-xonim';

UPDATE heroes SET
    portrait_url        = '/portretlar/zebo-ganiyeva-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1942-yil, frontda',
    portrait_caption_ru = 'Фотография 1942 года, на фронте',
    portrait_source     = 'Wikimedia Commons — «Зиба Ганиева.jpg», foto: N. D. Kubeyev (1910–1944), 1942 — public domain'
WHERE slug = 'zebo-ganiyeva';

UPDATE heroes SET
    portrait_url        = '/portretlar/feruz-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, Xudoybergan Devonov',
    portrait_caption_ru = 'Фотография Худайбергана Девонова',
    portrait_source     = 'Wikimedia Commons — «Rakhim khan ii.jpg», foto: Xudoybergan Devonov (1878–1940) — public domain'
WHERE slug = 'feruz';

UPDATE heroes SET
    portrait_url        = '/portretlar/halima-nosirova-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1937-yil',
    portrait_caption_ru = 'Фотография 1937 года',
    portrait_source     = 'Wikimedia Commons — «Halima Nosirova.jpg», foto: K. Sabelnikov (Soyuzfoto/TASS), 1937 — public domain'
WHERE slug = 'halima-nosirova';

-- ---- Davr miniaturalari (MINIATURE) -----------------------------------------

UPDATE heroes SET
    portrait_url        = '/portretlar/saroymulkxonim-miniatura.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = '«Zafarnoma» miniaturasi, 1533-yil: Temurning 1370-yilgi to''yida Saroymulkxonim (parcha)',
    portrait_caption_ru = 'Миниатюра «Зафарнаме», 1533 год: Сараймульк-ханум на свадебном пиру Тимура 1370 года (фрагмент)',
    portrait_source     = 'Wikimedia Commons — «Folio 86. Saray Mulk Khanum (detail) in Timur''s marriage feast in 1370. Zafarnama, 1533 (British Library, I.O. Islamic 137).jpg» — public domain'
WHERE slug = 'saroymulkxonim';

UPDATE heroes SET
    portrait_url        = '/portretlar/husayn-boyqaro-behzod.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = 'Kamoliddin Behzod chizgan portret, XV asr oxiri',
    portrait_caption_ru = 'Портрет работы Камолиддина Бехзода, конец XV века',
    portrait_source     = 'Wikimedia Commons — «Behhzad 001a.jpg» (Kamoliddin Behzod, taxminan 1490-yillar) — public domain'
WHERE slug = 'husayn-boyqaro';

-- ---- Haykallar, keyingi davr rasmlari, tanga (ARTWORK, «portret emas») -------

UPDATE heroes SET
    portrait_url        = '/portretlar/tomaris-castagno.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Andrea del Kastanyoning «To''maris» freskasi, taxminan 1450-yil (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Фреска Андреа дель Кастаньо «Томирис», около 1450 года (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Tomyris-Castagno.jpg» (Andrea del Castagno, taxminan 1450) — public domain'
WHERE slug = 'tomaris';

UPDATE heroes SET
    portrait_url        = '/portretlar/ahmad-al-fargoniy-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Farg''onadagi haykali, zamonaviy (portret emas)',
    portrait_caption_ru = 'Памятник в Фергане, современный (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Ahmad Al-Farg''oniy haykali.jpg», foto: Fau33z, 2024 — CC0'
WHERE slug = 'ahmad-al-fargoniy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abu-nasr-forobiy-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Keyingi davr rasmi, muallifi noma''lum (portret emas)',
    portrait_caption_ru = 'Позднее изображение, автор неизвестен (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Al-Farabi.jpg», muallifi va sanasi noma''lum — public domain'
WHERE slug = 'abu-nasr-forobiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdurauf-fitrat-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas)',
    portrait_caption_ru = 'Памятник, современный (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Abdurauf Fitrat haykali.jpg», foto: Bobonazarovna, 2023 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'abdurauf-fitrat';

UPDATE heroes SET
    portrait_url        = '/portretlar/nodira-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Shamsroy Hasanovaning rasmi, 1945-yil (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Картина Шамсрой Хасановой, 1945 год (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Painting of Heroine Nodira by Shamsroi Khasanova.jpg» (Shamsroi Khasanova, 1917–1956; 1945) — public domain'
WHERE slug = 'nodira';

UPDATE heroes SET
    portrait_url        = '/portretlar/boborahim-mashrab-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas)',
    portrait_caption_ru = 'Памятник, современный (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Boborahim Mashrab haykali.jpg», foto: Usmonov Gayrat, 2024 — CC0'
WHERE slug = 'boborahim-mashrab';

UPDATE heroes SET
    portrait_url        = '/portretlar/kanishka-tanga.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Kanishka davrida zarb etilgan oltin tanga: shoh tasviri (Gime muzeyi, Parij)',
    portrait_caption_ru = 'Золотая монета времён Канишки: изображение царя (музей Гиме, Париж)',
    portrait_source     = 'Wikimedia Commons — «Stater Kanishka I obverse Guimet MG24357 v2.jpg», foto: Marie-Lan Nguyen (Jastrow) — public domain'
WHERE slug = 'kanishka';

UPDATE heroes SET
    portrait_url        = '/portretlar/bumin-xoqon-byust.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Byust, Pinarbashi (Turkiya), zamonaviy (portret emas)',
    portrait_caption_ru = 'Бюст в Пынарбашы (Турция), современный (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Pınarbaşı 16.JPG», foto: Vikiçizer, 2012 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'bumin-xoqon';

UPDATE heroes SET
    portrait_url        = '/portretlar/ozod-sharafiddinov-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas)',
    portrait_caption_ru = 'Памятник, современный (не портрет)',
    portrait_source     = 'Wikimedia Commons — «The statue of Ozod Sharafiddinov.jpg», foto: Konstanta0013, 2024 — CC0'
WHERE slug = 'ozod-sharafiddinov';

UPDATE heroes SET
    portrait_url        = '/portretlar/zardusht-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Kitob illyustratsiyasi, 1906-yil (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Книжная иллюстрация 1906 года (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Zartosht 30salegee.jpg», «Persia by a Persian» kitobidan, 1906 — public domain'
WHERE slug = 'zardusht';

UPDATE heroes SET
    portrait_url        = '/portretlar/giyosiddin-koshiy-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Leonid Kaydalovning rasmi, 2024-yil (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Картина Леонида Кайдалова, 2024 год (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Jamshid al Koshiy.jpg», rassom: Leonid Kaydalov, 2024 — CC BY 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'giyosiddin-koshiy';

-- ---- Tuzatish: V326 dagi Avloniy markasi 2025 emas, 2026-yil iyun (Commons: 2026-06)

UPDATE heroes SET
    portrait_caption_uz = 'Fotosurat, 1934-yilgacha — 2026-yilgi O''zbekiston pochta markasidan',
    portrait_caption_ru = 'Фотография до 1934 года — с почтовой марки Узбекистана 2026 года',
    portrait_source     = 'Wikimedia Commons — «Abdulla Avloniy 2026 stamp of Uzbekistan» (O''zbekiston pochtasi, 2026) — public domain'
WHERE slug = 'abdulla-avloniy';
