-- Diniy arboblar suratida yuz umuman bo'lmasligi kerak — bino/maqbara surati
-- yoki mavhum byust, lekin YUZ CHIZILGAN tasvir emas. Ikki holatda buzilgan
-- edi: Ahmad Yassaviy va Xoja Ahror Valiyda keyingi davr rasmchisi chizgan
-- yuzli miniatyura/rasm turardi (garchi «portret emas» deb izohlangan bo'lsa
-- ham, o'zi baribir kimningdir yuzini tasvirlaydi). Imom al-Buxoriyda esa
-- yodgorlik majmuasi surati turardi — izchillik uchun u ham boshqa diniy
-- arboblar kabi (Hakim at-Termiziy, Yusuf Hamadoniy, So'fi Olloyor va h.k.)
-- yuzsiz uslubiy byustga almashtirildi (V332 dagi bilan bir xil til).

UPDATE heroes SET
    portrait_url        = '/portretlar/imom-al-buxoriy-byust.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Uslubiy byust — zamonaviy tasvir (portret emas)',
    portrait_caption_ru = 'Стилизованный бюст — современное изображение (не портрет)',
    portrait_source     = 'Tirik tarix loyihasi uchun yaratilgan uslubiy tasvir, 2026'
WHERE slug = 'imom-al-buxoriy';

UPDATE heroes SET
    portrait_url        = '/portretlar/ahmad-yassaviy-byust.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Uslubiy byust — zamonaviy tasvir (portret emas)',
    portrait_caption_ru = 'Стилизованный бюст — современное изображение (не портрет)',
    portrait_source     = 'Tirik tarix loyihasi uchun yaratilgan uslubiy tasvir, 2026'
WHERE slug = 'ahmad-yassaviy';

UPDATE heroes SET
    portrait_url        = '/portretlar/xoja-ahror-valiy-byust.jpg',
    portrait_kind       = 'ARTWORK',
    portrait_caption_uz = 'Uslubiy byust — zamonaviy tasvir (portret emas)',
    portrait_caption_ru = 'Стилизованный бюст — современное изображение (не портрет)',
    portrait_source     = 'Tirik tarix loyihasi uchun yaratilgan uslubiy tasvir, 2026'
WHERE slug = 'xoja-ahror-valiy';
