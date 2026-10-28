-- Rus tili interfeysga qaytarildi (frontend: lib/lang.tsx, LangSwitch). Bazadagi
-- barcha `*_ru` ustunlar to'ldirilgan edi — bittadan tashqari: V319 da qo'shilgan
-- Xorazmshohlar davri ruscha nomsiz qolgan, davr tanlagichda bitta o'zbekcha
-- yozuv turardi. Tarjima o'zbekcha asl tavsifdan.
UPDATE eras SET
    name_ru        = 'Эпоха Хорезмшахов',
    description_ru = 'Государства Караханидов, Сельджуков и Хорезмшахов, суфийские школы Яссави и Кубро, монгольское нашествие и сопротивление Джалолиддина Мангуберди.'
WHERE code = 'xorazmshohlar' AND (name_ru IS NULL OR btrim(name_ru) = '');
