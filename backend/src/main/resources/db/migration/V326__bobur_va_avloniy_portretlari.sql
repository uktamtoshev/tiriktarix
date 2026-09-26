-- Bobur va Abdulla Avloniy portretlari yaxshilandi.
--
-- BOBUR. Avvalgi tasvir — Britaniya muzeyidagi 1605–1615-yillar «ideal
-- portret», izohida ham «kimligi aniq emas» deb yozilgan edi. Yangisi —
-- 1598-yilgi «Boburnoma» miniaturasi (Bobur Qunduzda, 1511-yil yanvar):
-- Commons'da aynan «Boburga o'xshashligi bilan mashhur portret» deb
-- belgilangan. Kadr figuraga qirqildi, yuz kattaroq ko'rinadi.
--
-- AVLONIY. Avvalgi tasvir — AI yordamida chizilgan «uslubiy byust»,
-- portret emas. Yangisi — haqiqiy fotosurat (1934-yilgacha), 2025-yilgi
-- O'zbekiston pochta markasidan qirqib olindi (Commons'da marka public
-- domain). Asl fotosuratning katta nusxasi ochiq manbalarda topilmadi:
-- ru.wikipedia'dagi «Abdulla Avlony.jpg» 170×251 px, markadagisi undan ikki
-- baravar katta — shuning uchun marka tanlandi. Medalyon 150–200 px da
-- ko'rsatiladi, 262×318 px yetarli.
--
-- Ikkala fayl Wikimedia Commons'dan, litsenziya Commons API orqali
-- tekshirilgan. Eski fayllar (bobur.webp, abdulla-avloniy.webp) diskda
-- qoldi — hech kim ularga murojaat qilmaydi, keyingi tozalashda o'chirilsa
-- bo'ladi.

UPDATE heroes SET
    portrait_url        = '/portretlar/bobur-qunduz-1598.jpg',
    portrait_kind       = 'MINIATURE',
    portrait_caption_uz = '«Boburnoma» miniaturasi, 1598-yil: Bobur Qunduzda (1511) — Boburga o''xshashligi bilan mashhur tasvir',
    portrait_caption_ru = 'Миниатюра «Бабурнаме», 1598 год: Бабур в Кундузе (1511) — изображение, известное сходством с Бабуром',
    portrait_source     = 'Wikimedia Commons — «Babur at Qunduz in January 1511 (portrait noted for its likeness to Babur). Baburnama of 1598» — public domain'
WHERE slug = 'bobur';

UPDATE heroes SET
    portrait_url        = '/portretlar/abdulla-avloniy-foto.jpg',
    portrait_kind       = 'PHOTO',
    portrait_caption_uz = 'Fotosurat, 1934-yilgacha — 2025-yilgi O''zbekiston pochta markasidan',
    portrait_caption_ru = 'Фотография до 1934 года — с почтовой марки Узбекистана 2025 года',
    portrait_source     = 'Wikimedia Commons — «Abdulla Avloniy 2026 stamp of Uzbekistan» (O''zbekiston pochtasi, 2025) — public domain'
WHERE slug = 'abdulla-avloniy';
