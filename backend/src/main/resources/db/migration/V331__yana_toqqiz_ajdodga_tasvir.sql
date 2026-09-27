-- Yana 9 ajdodga haqiqiy tasvir (V329, V330 davomi). Uchtasida Blender'da
-- chizilgan «uslubiy byust» o'rniga (Zulfiya, Ogahiy, Ibrat), bittasida CC BY-SA
-- o'rniga CC0 (Bumin xoqon), qolganlari portretsiz edi. Eng qimmatlisi —
-- Boysung'ur Mirzoning 1429-yilgi Hirot miniatyurasi: u hayotligida chizilgan.
-- Hamid Olimjon va Zulfiyaning umumiy haykali yuqori aniqlikdagi (3840 px)
-- asl fayldan ikkalasining yuziga alohida qirqilgan.

UPDATE heroes SET portrait_url = '/portretlar/hamid-olimjon-haykal.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'Zulfiya bilan haykali, Toshkent (portret emas) — muallif: Visola Tangirova',
    portrait_caption_ru = 'Памятник вместе с Зульфиёй, Ташкент (не портрет) — автор: Visola Tangirova',
    portrait_source     = 'Wikimedia Commons — «Zulfiya va Hamid Olimjon haykali.jpg», muallif: Visola Tangirova, 2023-09-04 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'hamid-olimjon';

UPDATE heroes SET portrait_url = '/portretlar/zulfiya-haykal.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'Hamid Olimjon bilan haykali, Toshkent (portret emas) — muallif: Visola Tangirova',
    portrait_caption_ru = 'Памятник вместе с Хамидом Алимджаном, Ташкент (не портрет) — автор: Visola Tangirova',
    portrait_source     = 'Wikimedia Commons — «Zulfiya va Hamid Olimjon haykali.jpg», muallif: Visola Tangirova, 2023-09-04 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'zulfiya';

UPDATE heroes SET portrait_url = '/portretlar/xoja-ahror-valiy-miniatura.jpg', portrait_kind = 'MINIATURE',
    portrait_caption_uz = 'Boburiylar davri rasmi, Britaniya muzeyi — muallif: 786hak',
    portrait_caption_ru = 'Картина эпохи Великих Моголов, Британский музей — автор: 786hak',
    portrait_source     = 'Wikimedia Commons — «Khwaja Ubaidullah Ahrar, Mughal Archives, British Museum.png», muallif: 786hak, 2018-11-27 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'xoja-ahror-valiy';

UPDATE heroes SET portrait_url = '/portretlar/boysungur-mirzo-miniatura.jpg', portrait_kind = 'MINIATURE',
    portrait_caption_uz = 'Hirot miniatyurasi, 1429-yil — uning hayotligida chizilgan',
    portrait_caption_ru = 'Гератская миниатюра 1429 года — написана при его жизни',
    portrait_source     = 'Wikimedia Commons — «Baysunghur in 1429 in Herat. Frontispiece detail of Kalila wa Dimna, Topkapi R.1022 (detail).jpg», muallif: 1429 artist, Herat, 1429 — Public domain'
WHERE slug = 'boysungur-mirzo';

UPDATE heroes SET portrait_url = '/portretlar/ogahiy-marka.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 1999 (rassom tasavvuri, portret emas)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 1999 (представление художника, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Stamp of Uzbekistan 1999 mi 215.jpg», muallif: Post of Uzbekistan, 1999 — Public domain'
WHERE slug = 'ogahiy';

UPDATE heroes SET portrait_url = '/portretlar/ishoqxon-ibrat-marka.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'O''zbekiston pochta markasi, 2026 (rassom tasavvuri)',
    portrait_caption_ru = 'Почтовая марка Узбекистана, 2026 (представление художника)',
    portrait_source     = 'Wikimedia Commons — «Isḩoķhon Ibrat 2026 stamp of Uzbekistan.jpg», muallif: Post of Uzbekistan, 2026-06 — Public domain'
WHERE slug = 'ishoqxon-ibrat';

UPDATE heroes SET portrait_url = '/portretlar/bumin-xoqon-rasm.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'Rassom tasavvuri, zamonaviy (portret emas)',
    portrait_caption_ru = 'Представление художника, современное (не портрет)',
    portrait_source     = 'Wikimedia Commons — «Bumin-kagan.png», muallif: Arslankagan, 2024-07-21 — CC0'
WHERE slug = 'bumin-xoqon';

UPDATE heroes SET portrait_url = '/portretlar/imom-at-termiziy-maqbara.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'Sherobod yaqinidagi ziyoratgohi (bino surati, portret emas) — muallif: Jonibek Qo''zimurodov',
    portrait_caption_ru = 'Мемориальный комплекс под Шерабадом (снимок здания, не портрет) — автор: Jonibek Qo''zimurodov',
    portrait_source     = 'Wikimedia Commons — «Iso At-Termiziy ziyoratgohi - 26.jpg», muallif: Jonibek Qo''zimurodov, 2022-06-10 — CC BY-SA 4.0 (muallif ko''rsatilishi shart)'
WHERE slug = 'imom-at-termiziy';

UPDATE heroes SET portrait_url = '/portretlar/qozizoda-rumiy-maqbara.jpg', portrait_kind = 'ARTWORK',
    portrait_caption_uz = 'Shohi Zindadagi maqbarasi, Samarqand (bino surati, portret emas)',
    portrait_caption_ru = 'Мавзолей в Шахи-Зинде, Самарканд (снимок здания, не портрет)',
    portrait_source     = 'Wikimedia Commons — «Kazi Zade Rumi Mausoleum 01.jpg», muallif: Bernard Gagnon, 2023-09-30 — CC0'
WHERE slug = 'qozizoda-rumiy';
