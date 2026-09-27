-- Ajdodlar zalida portreti yo'q 66 ta ajdod bor edi, yana bir nechtasida
-- «uslubiy byust» (Blender'da chizilgan, «portret emas») turardi. Bu
-- migratsiya ularning 30 tasiga Wikimedia Commons'dan erkin litsenziyali
-- HAQIQIY tasvir qo'yadi.
--
-- Qoida V327 dagi bilan bir xil: hech narsa o'ylab topilmaydi. Har bir fayl
-- Commons API (extmetadata) orqali tekshirilgan, muallifi va litsenziyasi
-- `portrait_source` ga yozilgan. CC BY / CC BY-SA bo'lsa, muallif ismi
-- SAHIFADA ko'rinadigan izohga ham qo'shilgan (V328 qoidasi).
--
-- Tasvir turi:
--   PHOTO     — odamning o'zi tushgan fotosurat (marka ham shu fotodan);
--   MINIATURE — davr qo'lyozmasidagi miniatyura;
--   ARTWORK   — haykal, byust, keyingi davr rasmi yoki maqbara surati:
--               tasvir bor, lekin «portret emas» — izohda shunday deyilgan.
--
-- Fayllar Commons'dan to'liq o'lchamda olinib, YUZGA qirqilgan va eng uzun
-- tomoni 560 px gacha keltirilgan (Pillow, Lanczos + yengil unsharp).
--
-- Qolgan ajdodlarga (Zulfiya, Furqat, Muqimiy'dan boshqa jadid shoirlari,
-- Temur Malik, Spitamen, Shiroq, Lutfiy, Sakkokiy, Atoiy, Sayfi Saroyi va
-- boshqalar) Commons'da erkin litsenziyali tasvir TOPILMADI — ular emoji
-- bilan qoladi, keyingi qidiruvda ko'riladi.

UPDATE heroes SET
    portrait_url        = '/portretlar/asqad-muxtor-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat — muallif: SixxToNine',
    portrait_caption_ru = 'Фотография — автор: SixxToNine',
    portrait_source     = 'Wikimedia Commons — «AsqadMuxtorYozuvchi.jpg», muallif: SixxToNine, 2024-12-15 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'asqad-muxtor';

UPDATE heroes SET
    portrait_url        = '/portretlar/otkir-hoshimov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat',
    portrait_caption_ru = 'Фотография',
    portrait_source     = 'Wikimedia Commons — «O''tkir Hoshimov.jpg», muallif: Nurlibek Urgenichbaev, 2024-06-14 — CC0'
WHERE slug = 'otkir-hoshimov';

UPDATE heroes SET
    portrait_url        = '/portretlar/qori-niyoziy-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, XX asr',
    portrait_caption_ru = 'Фотография, XX век',
    portrait_source     = 'Wikimedia Commons — «Toshmuhammad Qori-Niyoziy.jpg», before 196 — Public domain'
WHERE slug = 'qori-niyoziy';

UPDATE heroes SET
    portrait_url        = '/portretlar/sora-eshonturayeva-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1947-yil',
    portrait_caption_ru = 'Фотография, 1947 год',
    portrait_source     = 'Wikimedia Commons — «Ишантураева Сара Абдурахмановна.jpg», 1947 — Public domain'
WHERE slug = 'sora-eshonturayeva';

UPDATE heroes SET
    portrait_url        = '/portretlar/togay-murod-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat — muallif: SixxToNine',
    portrait_caption_ru = 'Фотография — автор: SixxToNine',
    portrait_source     = 'Wikimedia Commons — «Togay-Murod.jpg», muallif: SixxToNine, 2024-12-14 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'togay-murod';

UPDATE heroes SET
    portrait_url        = '/portretlar/toshmuhammad-sarimsoqov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1960-yillar',
    portrait_caption_ru = 'Фотография, 1960-е годы',
    portrait_source     = 'Wikimedia Commons — «Toshmuhammad Sarimsoqov portrait.jpg», 1960sdate  — Public domain'
WHERE slug = 'toshmuhammad-sarimsoqov';

UPDATE heroes SET
    portrait_url        = '/portretlar/sadriddin-ayniy-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat',
    portrait_caption_ru = 'Фотография',
    portrait_source     = 'Wikimedia Commons — «AyniSadriddin.jpg», no later t — Public domain'
WHERE slug = 'sadriddin-ayniy';

UPDATE heroes SET
    portrait_url        = '/portretlar/habib-abdullayev-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, XX asr o''rtalari',
    portrait_caption_ru = 'Фотография, середина XX века',
    portrait_source     = 'Wikimedia Commons — «Хабиб Мухаммедович Абдуллаев (портрет).jpg», mid 20th c — Public domain'
WHERE slug = 'habib-abdullayev';

UPDATE heroes SET
    portrait_url        = '/portretlar/botir-zokirov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 2022 (fotosurat asosida)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 2022 (по фотографии)',
    portrait_source     = 'Wikimedia Commons — «Botir Zokirov 2022 stamp of Uzbekistan.jpg», muallif: Post of Uzbekistan, 2022-03-07 — Public domain'
WHERE slug = 'botir-zokirov';

UPDATE heroes SET
    portrait_url        = '/portretlar/yahyo-gulomov-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 2008 (fotosurat asosida)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 2008 (по фотографии)',
    portrait_source     = 'Wikimedia Commons — «Stamps of Uzbekistan, 2008-20.jpg», muallif: Post of Uzbekistan, 2008 — Public domain'
WHERE slug = 'yahyo-gulomov';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdullaxon-ii-miniatura.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = 'Davr miniaturasi',
    portrait_caption_ru = 'Миниатюра эпохи',
    portrait_source     = 'Wikimedia Commons — «AbdullakhanII.jpg», 2009-05-16 — Public domain'
WHERE slug = 'abdullaxon-ii';

UPDATE heroes SET
    portrait_url        = '/portretlar/shayboniyxon-miniatura.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = 'XVIII asr hind maktabi rasmi (portret emas) — muallif: Indian School, 18th century',
    portrait_caption_ru = 'Картина индийской школы XVIII века (не портрет) — автор: Indian School, 18th century',
    portrait_source     = 'Wikimedia Commons — «Shaybani Khan.jpg», muallif: Indian School, 18th century, 2026 — CC BY-SA 3.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'shayboniyxon';

UPDATE heroes SET
    portrait_url        = '/portretlar/ahmad-yassaviy-miniatura.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = 'Miniatyura (portret emas) — muallif: Cihangir ASHUROV',
    portrait_caption_ru = 'Миниатюра (не портрет) — автор: Cihangir ASHUROV',
    portrait_source     = 'Wikimedia Commons — «Ahmad Yasawi miniature.png», muallif: Cihangir ASHUROV, 2020-07-21 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'ahmad-yassaviy';

UPDATE heroes SET
    portrait_url        = '/portretlar/ali-qushchi-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Rassom tasavvuri, 2024-yil (portret emas) — muallif: Leonid Kaydalov',
    portrait_caption_ru = 'Представление художника, 2024 год (не портрет) — автор: Leonid Kaydalov',
    portrait_source     = 'Wikimedia Commons — «Ali-qushchi.jpg», muallif: Leonid Kaydalov, 2024-05-10 — CC BY 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'ali-qushchi';

UPDATE heroes SET
    portrait_url        = '/portretlar/muqimiy-rasm.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Rassom chizgan tasvir (portret emas) — muallif: Skylord92',
    portrait_caption_ru = 'Рисунок художника (не портрет) — автор: Skylord92',
    portrait_source     = 'Wikimedia Commons — «Мукумий.jpg», muallif: Skylord92, 2013-03-10 — CC BY-SA 3.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'muqimiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdulla-qahhor-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas) — muallif: Humoyun Mehridinov',
    portrait_caption_ru = 'Памятник, современный (не портрет) — автор: Humoyun Mehridinov',
    portrait_source     = 'Wikimedia Commons — «Abdulla Qahhor.jpg», muallif: Humoyun Mehridinov, 2023-10-29 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'abdulla-qahhor';

UPDATE heroes SET
    portrait_url        = '/portretlar/ajiniyoz-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Byusti, zamonaviy (portret emas) — muallif: Oybarchin0302',
    portrait_caption_ru = 'Бюст, современный (не портрет) — автор: Oybarchin0302',
    portrait_source     = 'Wikimedia Commons — «Ájiniyaz Qosıbay ulı (cropped).jpg», muallif: Oybarchin0302, 2024-05-21 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'ajiniyoz';

UPDATE heroes SET
    portrait_url        = '/portretlar/berdaq-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Mo''ynoqdagi byust, zamonaviy (portret emas) — muallif: Adam Harangozó',
    portrait_caption_ru = 'Бюст в Муйнаке, современный (не портрет) — автор: Adam Harangozó',
    portrait_source     = 'Wikimedia Commons — «Statue of Berdakh in Mo‘ynoq.jpg», muallif: Adam Harangozó, 2018-08-02 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'berdaq';

UPDATE heroes SET
    portrait_url        = '/portretlar/ibrayim-yusupov-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Byusti, zamonaviy (portret emas) — muallif: Aysabirlijol',
    portrait_caption_ru = 'Бюст, современный (не портрет) — автор: Aysabirlijol',
    portrait_source     = 'Wikimedia Commons — «I.Yusupov.jpg», muallif: Aysabirlijol, 2024-10-09 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'ibrayim-yusupov';

UPDATE heroes SET
    portrait_url        = '/portretlar/orol-tansiqboyev-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Olmatidagi byust, zamonaviy (portret emas) — muallif: МаратД',
    portrait_caption_ru = 'Бюст в Алматы, современный (не портрет) — автор: МаратД',
    portrait_source     = 'Wikimedia Commons — «Ural Tansykbayev''s monument in Almaty.jpg», muallif: МаратД, 2018-09-10 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'orol-tansiqboyev';

UPDATE heroes SET
    portrait_url        = '/portretlar/fayzulla-xojayev-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Haykali, zamonaviy (portret emas) — muallif: Yoshlar ishlari agentligi',
    portrait_caption_ru = 'Памятник, современный (не портрет) — автор: Yoshlar ishlari agentligi',
    portrait_source     = 'Wikimedia Commons — «Faizulla Khojayev statue.jpg», muallif: Yoshlar ishlari agentligi, 2018-09-11 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'fayzulla-xojayev';

UPDATE heroes SET
    portrait_url        = '/portretlar/said-ahmad-haykal.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Saida Zunnunova bilan haykali, zamonaviy (portret emas)',
    portrait_caption_ru = 'Памятник вместе с Саидой Зуннуновой (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Said Ahmad va Saida Zununova.jpg», muallif: Shodiyona Otabekovna, 2023-10-23 — CC0'
WHERE slug = 'said-ahmad';

UPDATE heroes SET
    portrait_url        = '/portretlar/qaffol-shoshiy-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Toshkentdagi maqbarasi (bino surati, portret emas) — muallif: Ymblanter',
    portrait_caption_ru = 'Мавзолей в Ташкенте (снимок здания, не портрет) — автор: Ymblanter',
    portrait_source     = 'Wikimedia Commons — «Kaffal Shashi Mausoleum rear view.jpg», muallif: Ymblanter, 2015-08-28 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'qaffol-shoshiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdulholiq-gijduvoniy-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'G''ijduvondagi majmua (bino surati, portret emas) — muallif: Umid1108',
    portrait_caption_ru = 'Комплекс в Гиждуване (снимок здания, не портрет) — автор: Umid1108',
    portrait_source     = 'Wikimedia Commons — «Khoja Abdulkhaliq Ghiduvani complex1.jpg», muallif: Umid1108, 2023-06-26 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'abdulholiq-gijduvoniy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abu-mansur-moturidiy-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Samarqanddagi maqbarasi (bino surati, portret emas)',
    portrait_caption_ru = 'Мавзолей в Самарканде (снимок здания, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Imammaturidi.jpg», muallif: Oltantr, 2008-08-30 — Public domain'
WHERE slug = 'abu-mansur-moturidiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/abul-muin-nasafiy-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Qarshidagi majmua (bino surati, portret emas) — muallif: NorkulovD',
    portrait_caption_ru = 'Комплекс в Карши (снимок здания, не портрет) — автор: NorkulovD',
    portrait_source     = 'Wikimedia Commons — «Abu Mu''in an-Nasafiy majmuasi 14.jpg», muallif: NorkulovD, 2024-07-19 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'abul-muin-nasafiy';

UPDATE heroes SET
    portrait_url        = '/portretlar/pahlavon-mahmud-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Xivadagi maqbarasi (bino surati, portret emas) — muallif: Muzaffar Murodovich',
    portrait_caption_ru = 'Мавзолей в Хиве (снимок здания, не портрет) — автор: Muzaffar Murodovich',
    portrait_source     = 'Wikimedia Commons — «Pahlavon Mahmud mausoleum.jpg», muallif: Muzaffar Murodovich, 2023-10-06 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'pahlavon-mahmud';

UPDATE heroes SET
    portrait_url        = '/portretlar/gavharshod-begim-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Hirotdagi maqbarasi (bino surati, portret emas) — muallif: Sven Dirks, Wien',
    portrait_caption_ru = 'Мавзолей в Герате (снимок здания, не портрет) — автор: Sven Dirks, Wien',
    portrait_source     = 'Wikimedia Commons — «Herat Gawhar Shad mausoleum.jpg», muallif: Sven Dirks, Wien, 2025-06-03 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'gavharshod-begim';

UPDATE heroes SET
    portrait_url        = '/portretlar/najmiddin-kubro-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Ko''hna Urganchdagi maqbarasi (bino surati, portret emas) — muallif: Tim Williams',
    portrait_caption_ru = 'Мавзолей в Куня-Ургенче (снимок здания, не портрет) — автор: Tim Williams',
    portrait_source     = 'Wikimedia Commons — «Najm ad-Din al-Kubra Mausoleum.JPG», muallif: Tim Williams, 2006-05-26 — CC BY-SA 3.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'najmiddin-kubro';

UPDATE heroes SET
    portrait_url        = '/portretlar/bahouddin-naqshband-maqbara.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Buxorodagi dahmasi (qabri surati, portret emas)',
    portrait_caption_ru = 'Дахма в Бухаре (снимок захоронения, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Дахма Бахауддина Накшбанда.jpg», muallif: Наумов Андрей, 2010-01-07 — CC0'
WHERE slug = 'bahouddin-naqshband';
