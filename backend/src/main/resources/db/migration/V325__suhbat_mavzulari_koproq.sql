-- Ajdodlar bilan suhbat uchun ko'proq mavzu.
--
-- MUAMMO. 121 ajdodning 54 tasida 8 tadan kam kartochka bor edi, ulardan
-- ham ikkitasi «tug'ilishim» va «umrimning oxiri». Bola ikki-uch savoldan
-- keyin «Bu haqda tarix sukut saqlaydi» devoriga urilardi. «Nima haqida
-- so'rash mumkin» qatorida esa faqat olti taklif ko'rinardi.
--
-- IKKI QISM.
--
-- 1) HAMMA AJDOD UCHUN ikkita umumiy mavzu — «Kimman?» va «Yashagan
--    davrim». Matn qo'lda yozilmagan: ajdodning nomi, unvoni, davri va
--    yillari bazadagi mavjud (saytda allaqachon ko'rsatiladigan) maydonlardan
--    yig'iladi. Shu sabab ularda yangi fakt yo'q — faqat bolaga ajdod o'zini
--    tanishtiradigan tabiiy kirish paydo bo'ladi. Ilgari «Kimman?» faqat
--    7 ajdodda, «Yashagan davrim» 5 ajdodda bor edi — ularga tegilmaydi.
--
-- 2) O'N AJDOD UCHUN qo'lda yozilgan kartochkalar — kartochkasi eng kam,
--    shuhrati eng katta bo'lganlarga: Pahlavon Mahmud, Odil Yoqubov,
--    al-Moturidiy, Berdaq, Hamid Olimjon, Shayboniyxon, Usmon Nosir, Lutfiy,
--    Sadriddin Ayniy, Xoja Ahror Valiy. MATN QAYERDAN: har bir kartochkada
--    aniq maqola ko'rsatilgan (Ziyouz.com / Ziyouz.uz ensiklopedik
--    bo'limlari). Manbada bo'lmagan raqam yoki sana bu yerda yo'q. Faqat
--    mavjud kartochkalarda YO'Q faktlar olindi — takror mavzu ochilmadi.
--
-- VAFOT CHEGARASI. Vafotdan keyingi voqealar (yubiley, muzey) mavjud
-- kartochkalardagi uslubda — ajdod avval o'z vafotini aytib, keyin
-- «oradan yillar o'tib…» deb davom etadi; M1 ning to'rtinchi qoidasi
-- buzilmaydi.
--
-- METODIST TEKSHIRUVI KERAK. `verified = TRUE` bazadagi qolgan kartochkalar
-- bilan bir xil qo'yildi (aks holda kartochka umuman ishlatilmaydi), lekin
-- 2-qismdagi matnlarni tarixchi-metodist o'qib chiqishi shart.

-- ═══════════════════ 1-QISM: UMUMIY MAVZULAR ═══════════════════

-- Yil matni: manfiy yil — miloddan avvalgi. Sessiya ichidagi vaqtinchalik
-- funksiyalar (pg_temp) — migratsiyadan keyin bazada qolmaydi.
CREATE FUNCTION pg_temp.yil_uz(y integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN y IS NULL THEN NULL
                WHEN y < 0 THEN 'miloddan avvalgi ' || (-y)::text || '-yil'
                ELSE y::text || '-yil' END
$$;
CREATE FUNCTION pg_temp.yil_ru(y integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN y IS NULL THEN NULL
                WHEN y < 0 THEN (-y)::text || ' год до нашей эры'
                ELSE y::text || ' год' END
$$;
-- Predlojniy kelishik: «в 1336 году», «в 328 году до нашей эры».
CREATE FUNCTION pg_temp.yil_ru_v(y integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN y IS NULL THEN NULL
                WHEN y < 0 THEN (-y)::text || ' году до нашей эры'
                ELSE y::text || ' году' END
$$;
-- Davr oralig'i: «1370–1506-yillar», «miloddan avvalgi 3000–330-yillar»,
-- «miloddan avvalgi 329-yildan milodiy 600-yilgacha», «1991-yildan hozirgacha».
CREATE FUNCTION pg_temp.oraliq_uz(a integer, b integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN b IS NULL THEN a::text || '-yildan hozirgacha'
                WHEN a < 0 AND b < 0 THEN 'miloddan avvalgi ' || (-a)::text || '–' || (-b)::text || '-yillar'
                WHEN a < 0 THEN 'miloddan avvalgi ' || (-a)::text || '-yildan milodiy ' || b::text || '-yilgacha bo''lgan yillar'
                ELSE a::text || '–' || b::text || '-yillar' END
$$;
CREATE FUNCTION pg_temp.oraliq_ru(a integer, b integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN b IS NULL THEN 'с ' || a::text || ' года до наших дней'
                WHEN a < 0 AND b < 0 THEN (-a)::text || '–' || (-b)::text || ' годы до нашей эры'
                WHEN a < 0 THEN 'с ' || (-a)::text || ' года до нашей эры по ' || b::text || ' год нашей эры'
                ELSE a::text || '–' || b::text || ' годы' END
$$;

-- «Kimman?» — nom, unvon, davr.
INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz,
                        topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id,
       $$Kimman?$$,
       'Men ' || h.name_uz || ' bo''laman — ' || h.title_uz || '. ' || e.name_uz || 'da yashaganman.',
       $$["kimman", "kimsan", "kimsiz", "kim edi", "kim bolgan", "ozing haqingda", "tanishtir", "ismingiz", "isming"]$$::jsonb,
       $$Tirik tarix ma'lumotlar bazasi — ajdodning nomi, unvoni va davri (heroes, eras jadvallari)$$,
       TRUE,
       h.name_uz || ' kim bo''lgan?',
       h.name_uz || ' — ' || h.title_uz || '. ' || e.name_uz || ' (' || pg_temp.oraliq_uz(e.year_from, e.year_to) || ') vakili.'
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ' Hayot yillari: ' || pg_temp.yil_uz(h.birth_year) || ' — ' || pg_temp.yil_uz(h.death_year) || '.'
                   WHEN h.birth_year IS NOT NULL THEN ' Tug''ilgan: ' || pg_temp.yil_uz(h.birth_year) || '.'
                   WHEN h.death_year IS NOT NULL THEN ' Vafot etgan: ' || pg_temp.yil_uz(h.death_year) || '.'
                   ELSE '' END,
       $$Кто я?$$,
       'Кто такой ' || coalesce(h.name_ru, h.name_uz) || '?',
       'Я — ' || coalesce(h.name_ru, h.name_uz) || ', ' || coalesce(h.title_ru, h.title_uz) || '. Я жил в период, который называют «'
           || coalesce(e.name_ru, e.name_uz) || '».',
       coalesce(h.name_ru, h.name_uz) || ' — ' || coalesce(h.title_ru, h.title_uz) || '. Эпоха: '
           || coalesce(e.name_ru, e.name_uz) || ' (' || pg_temp.oraliq_ru(e.year_from, e.year_to) || ').'
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ' Годы жизни: ' || pg_temp.yil_ru(h.birth_year) || ' — ' || pg_temp.yil_ru(h.death_year) || '.'
                   WHEN h.birth_year IS NOT NULL THEN ' Родился: ' || pg_temp.yil_ru(h.birth_year) || '.'
                   WHEN h.death_year IS NOT NULL THEN ' Умер: ' || pg_temp.yil_ru(h.death_year) || '.'
                   ELSE '' END
  FROM heroes h
  JOIN eras e ON e.id = h.era_id
 WHERE NOT EXISTS (SELECT 1 FROM fact_cards f WHERE f.hero_id = h.id AND f.topic_uz IN ('Kimman?', 'Kimman', 'Kim edim?'));

-- «Yashagan davrim» — davr nomi, oralig'i va ajdodning o'z yillari.
INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz,
                        topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id,
       $$Yashagan davrim$$,
       'Men ' || e.name_uz || 'da yashaganman'
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ': ' || pg_temp.yil_uz(h.birth_year) || 'da tug''ilib, ' || pg_temp.yil_uz(h.death_year) || 'da vafot etganman.'
                   WHEN h.birth_year IS NOT NULL THEN ', ' || pg_temp.yil_uz(h.birth_year) || 'da tug''ilganman.'
                   WHEN h.death_year IS NOT NULL THEN ' va ' || pg_temp.yil_uz(h.death_year) || 'da vafot etganman. Tug''ilgan yilim manbalarda aniq emas.'
                   ELSE '. Aniq tug''ilgan va vafot etgan yillarim manbalarda saqlanmagan.' END
           || CASE WHEN e.year_to IS NULL THEN ' Bu davr ' || e.year_from::text || '-yildan hozirgacha davom etadi.'
                   ELSE ' Bu davr tarixda ' || pg_temp.oraliq_uz(e.year_from, e.year_to) || 'ni qamrab oladi.' END,
       ('["yashagan davrim", "davrim", "qaysi davr", "qaysi asr", "qaysi zamon", "zamon", "necha yil yashagan", "qachon yashagan", "' || e.code || '"]')::jsonb,
       $$Tirik tarix ma'lumotlar bazasi — ajdodning davri va yillari (heroes, eras jadvallari)$$,
       TRUE,
       h.name_uz || ' qaysi davrda yashagan?',
       h.name_uz || ' ' || e.name_uz || ' vakili.'
           || CASE WHEN e.year_to IS NULL THEN ' Davr ' || e.year_from::text || '-yildan hozirgacha davom etadi.'
                   ELSE ' Davr tarixda ' || pg_temp.oraliq_uz(e.year_from, e.year_to) || 'ni qamrab oladi.' END
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ' Hayot yillari: ' || pg_temp.yil_uz(h.birth_year) || ' — ' || pg_temp.yil_uz(h.death_year) || '.'
                   WHEN h.birth_year IS NOT NULL THEN ' Tug''ilgan: ' || pg_temp.yil_uz(h.birth_year) || '.'
                   WHEN h.death_year IS NOT NULL THEN ' Vafot etgan: ' || pg_temp.yil_uz(h.death_year) || '.'
                   ELSE ' Aniq yillari manbalarda saqlanmagan.' END,
       $$Моя эпоха$$,
       'В какую эпоху жил ' || coalesce(h.name_ru, h.name_uz) || '?',
       'Я жил в период, который называют «' || coalesce(e.name_ru, e.name_uz) || '»'
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ': родился в ' || pg_temp.yil_ru_v(h.birth_year) || ' и умер в ' || pg_temp.yil_ru_v(h.death_year) || '.'
                   WHEN h.birth_year IS NOT NULL THEN ', родился в ' || pg_temp.yil_ru_v(h.birth_year) || '.'
                   WHEN h.death_year IS NOT NULL THEN ' и умер в ' || pg_temp.yil_ru_v(h.death_year) || '. Точный год моего рождения источники не сохранили.'
                   ELSE '. Точные годы моей жизни источники не сохранили.' END
           || CASE WHEN e.year_to IS NULL THEN ' Этот период длится с ' || e.year_from::text || ' года до наших дней.'
                   ELSE ' Этот период охватывает ' || pg_temp.oraliq_ru(e.year_from, e.year_to) || '.' END,
       coalesce(h.name_ru, h.name_uz) || ' — представитель эпохи «' || coalesce(e.name_ru, e.name_uz) || '» ('
           || pg_temp.oraliq_ru(e.year_from, e.year_to) || ').'
           || CASE WHEN h.birth_year IS NOT NULL AND h.death_year IS NOT NULL
                       THEN ' Годы жизни: ' || pg_temp.yil_ru(h.birth_year) || ' — ' || pg_temp.yil_ru(h.death_year) || '.'
                   WHEN h.birth_year IS NOT NULL THEN ' Родился: ' || pg_temp.yil_ru(h.birth_year) || '.'
                   WHEN h.death_year IS NOT NULL THEN ' Умер: ' || pg_temp.yil_ru(h.death_year) || '.'
                   ELSE ' Точные годы источники не сохранили.' END
  FROM heroes h
  JOIN eras e ON e.id = h.era_id
 WHERE NOT EXISTS (SELECT 1 FROM fact_cards f WHERE f.hero_id = h.id AND f.topic_uz IN ('Yashagan davrim', 'Davrim', 'Yashagan davrimiz'));

-- ═══════════════════ 2-QISM: QO'LDA YOZILGAN KARTOCHKALAR ═══════════════════
--
-- KALIT SO'ZLAR. Har kartochkaning birinchi kalit so'zi — mavzuning o'zi.
-- «Nima haqida so'rash mumkin» tugmasi mavzu matnini savol qilib yuboradi;
-- mavzu so'zi kalitda bo'lmasa, bir xil ochkoli eskiroq kartochka g'olib
-- chiqadi va bola yangi faktga yetib bormaydi (Lutfiyning «Devonimning
-- qo'lyozmalari»da shunday bo'lgan edi).

-- ─────────────── PAHLAVON MAHMUD (1247–1326) ───────────────
-- Manba: Ziyouz.com — «Fors-tojik she'riyati» bo'limi: Pahlavon Mahmud (1247–1326)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Puryorvaliy nisbam$$,
 $$Meni Puryorvaliy nisbasi bilan ham atashadi — bu nom ismimga qo'shib aytiladi.$$,
 $$["puryorvaliy nisbam", "puryorvaliy", "puryor", "nisba", "laqab", "boshqa nom", "yana qanday atashadi"]$$::jsonb,
 $$Ziyouz.com — «Fors-tojik she'riyati» bo'limi: Pahlavon Mahmud (1247–1326)$$, TRUE,
 $$Pahlavon Mahmudning nisbasi qanday?$$,
 $$Manbalarda Pahlavon Mahmud «Puryorvaliy» nisbasi bilan ham tilga olinadi. Nisba — kishining ismiga qo'shiladigan qo'shimcha nom. Manba: Ziyouz.com — «Fors-tojik she'riyati» bo'limi.$$,
 $$Моя нисба Пурьёрвали$$, $$Какая нисба была у Пахлавана Махмуда?$$,
 $$Меня называют и по нисбе Пурьёрвали — это имя добавляют к моему собственному.$$,
 $$В источниках Пахлаван Махмуд упоминается также под нисбой «Пурьёрвали». Нисба — дополнительное имя, которое присоединяется к личному имени. Источник: Ziyouz.com, раздел «Персидско-таджикская поэзия».$$
  FROM heroes h WHERE h.slug = 'pahlavon-mahmud';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Maqbaramdagi xonlar$$,
 $$Men 1326-yilda vafot etganman. Keyinchalik maqbaramga Qo'ng'irot urug'idan chiqqan Xiva xonlari ham dafn etildi, devorlariga esa ruboiylarim bitildi.$$,
 $$["maqbaramdagi xonlar", "maqbara", "xiva xonlari", "qongirot", "xon", "devor", "ruboiy bitilgan", "ziyoratgoh"]$$::jsonb,
 $$Ziyouz.com — «Fors-tojik she'riyati» bo'limi: Pahlavon Mahmud (1247–1326)$$, TRUE,
 $$Pahlavon Mahmud maqbarasiga yana kimlar dafn etilgan?$$,
 $$Xivadagi Pahlavon Mahmud maqbarasiga keyinchalik Qo'ng'irot urug'idan bo'lgan Xiva xonlari ham dafn etilgan. Maqbara devorlariga shoirning ruboiylari joylashtirilgan. Manba: Ziyouz.com — «Fors-tojik she'riyati» bo'limi.$$,
 $$Ханы в моей усыпальнице$$, $$Кто ещё похоронен в мавзолее Пахлавана Махмуда?$$,
 $$Я умер в 1326 году. Позже в моём мавзолее похоронили и хивинских ханов из рода кунгратов, а на его стенах написали мои рубаи.$$,
 $$В мавзолее Пахлавана Махмуда в Хиве позднее были похоронены хивинские ханы из рода кунгратов. На стенах мавзолея помещены рубаи поэта. Источник: Ziyouz.com, раздел «Персидско-таджикская поэзия».$$
  FROM heroes h WHERE h.slug = 'pahlavon-mahmud';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Ruboiylarimning mavzulari$$,
 $$Ruboiylarimda ilohiy ishq va vahdati vujud falsafasi, futuvvat ruknlari, shuningdek, ijtimoiy tengsizlik haqida yozganman.$$,
 $$["ruboiylarimning mavzulari", "ruboiy mavzu", "nima haqida yozgan", "ishq", "vahdat", "tengsizlik", "falsafa", "mavzu"]$$::jsonb,
 $$Ziyouz.com — «Fors-tojik she'riyati» bo'limi: Pahlavon Mahmud (1247–1326)$$, TRUE,
 $$Pahlavon Mahmud ruboiylarida nima haqida yozgan?$$,
 $$Pahlavon Mahmud ruboiylari falsafiy: ularda ilohiy ishq va vahdati vujud falsafasi, futuvvat (javonmardlik) ruknlari, shuningdek, ijtimoiy tengsizlik ifodalangan. Manba: Ziyouz.com — «Fors-tojik she'riyati» bo'limi.$$,
 $$Темы моих рубаи$$, $$О чём писал Пахлаван Махмуд в своих рубаи?$$,
 $$В рубаи я писал о божественной любви и философии единства бытия, о правилах футуввата, а также о социальной несправедливости.$$,
 $$Рубаи Пахлавана Махмуда философские: в них выражены божественная любовь и философия единства бытия, правила футуввата (рыцарского братства), а также социальное неравенство. Источник: Ziyouz.com, раздел «Персидско-таджикская поэзия».$$
  FROM heroes h WHERE h.slug = 'pahlavon-mahmud';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Meni o'rgangan olimlar$$,
 $$Men 1326-yilda vafot etganman. Keyinchalik merosimni To'xtasin Jalolov, N. Komilov, Yo. Ishoqov, H. Homidiy kabi olimlar o'rgangan.$$,
 $$["meni o'rgangan olimlar", "olimlar", "tadqiqot", "organgan", "jalolov", "komilov", "ishoqov", "homidiy", "kim organgan"]$$::jsonb,
 $$Ziyouz.com — «Fors-tojik she'riyati» bo'limi: Pahlavon Mahmud (1247–1326)$$, TRUE,
 $$Pahlavon Mahmud merosini qaysi olimlar o'rgangan?$$,
 $$Pahlavon Mahmud hayoti va ijodini To'xtasin Jalolov, N. Komilov, Yo. Ishoqov, H. Homidiy va boshqa olimlar tadqiq qilgan. Manba: Ziyouz.com — «Fors-tojik she'riyati» bo'limi.$$,
 $$Учёные, изучавшие меня$$, $$Какие учёные изучали наследие Пахлавана Махмуда?$$,
 $$Я умер в 1326 году. Позже моё наследие изучали такие учёные, как Тухтасин Джалолов, Н. Комилов, Ё. Исхаков, Х. Хамидий.$$,
 $$Жизнь и творчество Пахлавана Махмуда исследовали Тухтасин Джалолов, Н. Комилов, Ё. Исхаков, Х. Хамидий и другие учёные. Источник: Ziyouz.com, раздел «Персидско-таджикская поэзия».$$
  FROM heroes h WHERE h.slug = 'pahlavon-mahmud';

-- ─────────────── ODIL YOQUBOV (1926–2009) ───────────────
-- Manba: Ziyouz.com — «O'zbek ziyolilari» va «O'zbek nasri» bo'limlari: Odil Yoqubov (1926–2009)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Urush qatnashchisiman$$,
 $$Men Ikkinchi jahon urushi qatnashchisiman — yozuvchilik yo'lim urushdan keyin boshlandi.$$,
 $$["urush qatnashchisiman", "urush", "jahon urushi", "front", "askar", "jang", "harbiy", "qatnash"]$$::jsonb,
 $$Ziyouz.com — «O'zbek ziyolilari» bo'limi: Odil Yoqubov (1926–2009)$$, TRUE,
 $$Odil Yoqubov urushda qatnashganmi?$$,
 $$Odil Yoqubov Ikkinchi jahon urushi qatnashchisi. Universitetni u urushdan keyin, 1956-yilda tamomlagan, ilk qissasi esa 1951-yilda chiqqan. Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi.$$,
 $$Я — участник войны$$, $$Участвовал ли Адыл Якубов в войне?$$,
 $$Я участник Второй мировой войны — мой писательский путь начался уже после неё.$$,
 $$Адыл Якубов — участник Второй мировой войны. Университет он окончил после войны, в 1956 году, а первая повесть вышла в 1951 году. Источник: Ziyouz.com, раздел «Узбекская интеллигенция».$$
  FROM heroes h WHERE h.slug = 'odil-yoqubov';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Ishlagan joylarim$$,
 $$Yozuvchilar uyushmasida adabiy maslahatchi (1955–59), «Literaturnaya gazeta»ning O'zbekistondagi maxsus muxbiri (1959–63, 1967–70), «O'zbekfilm»da bosh muharrir (1963–67), «O'zbekiston adabiyoti va san'ati» gazetasi bosh muharriri (1982–87) va Yozuvchilar uyushmasi boshqaruvining birinchi kotibi (1987–91) bo'lib ishlaganman.$$,
 $$["ishlagan joylarim", "ishlagan", "qayerda ishlagan", "lavozim", "muharrir", "muxbir", "gazeta", "ozbekfilm", "uyushma", "kotib", "ish"]$$::jsonb,
 $$Ziyouz.com — «O'zbek ziyolilari» bo'limi: Odil Yoqubov (1926–2009)$$, TRUE,
 $$Odil Yoqubov qayerlarda ishlagan?$$,
 $$Odil Yoqubov O'zbekiston Yozuvchilar uyushmasida adabiy maslahatchi (1955–59), «Literaturnaya gazeta»ning O'zbekistondagi maxsus muxbiri (1959–63; 1967–70), «O'zbekfilm» kinostudiyasi va Kinematografiya qo'mitasida bosh muharrir (1963–67), G'afur G'ulom nomidagi nashriyotda bosh muharrir o'rinbosari (1970–82), «O'zbekiston adabiyoti va san'ati» gazetasi bosh muharriri (1982–87), Yozuvchilar uyushmasi boshqaruvining birinchi kotibi (1987–91), 1991-yildan Atamashunoslik qo'mitasi raisi, 1995-yildan Markaziy Osiyo xalqlari madaniyati Assambleyasining birinchi vitse-prezidenti bo'lgan. Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi.$$,
 $$Где я работал$$, $$Где работал Адыл Якубов?$$,
 $$Я работал литературным консультантом в Союзе писателей (1955–59), собкором «Литературной газеты» по Узбекистану (1959–63, 1967–70), главным редактором «Узбекфильма» (1963–67), главным редактором газеты «Ўзбекистон адабиёти ва санъати» (1982–87) и первым секретарём правления Союза писателей (1987–91).$$,
 $$Адыл Якубов работал литературным консультантом Союза писателей Узбекистана (1955–59), специальным корреспондентом «Литературной газеты» по Узбекистану (1959–63; 1967–70), главным редактором киностудии «Узбекфильм» и Госкомитета по кинематографии (1963–67), заместителем главного редактора издательства имени Гафура Гуляма (1970–82), главным редактором газеты «Ўзбекистон адабиёти ва санъати» (1982–87), первым секретарём правления Союза писателей (1987–91), с 1991 года — председателем Комитета по терминологии, с 1995 года — первым вице-президентом Ассамблеи культур народов Центральной Азии. Источник: Ziyouz.com, раздел «Узбекская интеллигенция».$$
  FROM heroes h WHERE h.slug = 'odil-yoqubov';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Sahna asarlarim$$,
 $$Teatr uchun «Chin muhabbat» (1955), «Yurak yonmog'i kerak» (1958), «Olma gullaganda» (1961), «Muzaffar Temur» (1996) va «Bir koshona sirlari» (2000) pyesalarini yozganman.$$,
 $$["sahna asarlarim", "pyesa", "sahna", "teatr", "drama", "spektakl", "chin muhabbat", "olma gullaganda", "muzaffar temur", "koshona"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Odil Yoqubov (1926–2009)$$, TRUE,
 $$Odil Yoqubov qanday pyesalar yozgan?$$,
 $$Odil Yoqubovning sahna asarlari: «Chin muhabbat» (1955), «Yurak yonmog'i kerak» (1958), «Olma gullaganda» (1961), «Muzaffar Temur» (1996), «Bir koshona sirlari» (2000). Ular respublika teatrlarida sahnalashtirilgan. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мои пьесы$$, $$Какие пьесы написал Адыл Якубов?$$,
 $$Для театра я написал пьесы «Истинная любовь» (1955), «Сердце должно гореть» (1958), «Когда цветут яблони» (1961), «Музаффар Темур» (1996) и «Тайны одного дворца» (2000).$$,
 $$Пьесы Адыла Якубова: «Чин муҳаббат» (1955), «Юрак ёнмоғи керак» (1958), «Олма гуллаганда» (1961), «Музаффар Темур» (1996), «Бир кошона сирлари» (2000). Они ставились в театрах республики. Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'odil-yoqubov';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Kino stsenariylarim$$,
 $$«Dilbarim» va «Bahor yomg'irlari» (1971) filmlariga stsenariy yozganman.$$,
 $$["kino stsenariylarim", "stsenariy", "kino", "film", "dilbarim", "bahor yomgirlari", "ekran"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Odil Yoqubov (1926–2009)$$, TRUE,
 $$Odil Yoqubov qaysi filmlarga stsenariy yozgan?$$,
 $$Odil Yoqubov «Dilbarim» va «Bahor yomg'irlari» (1971) kinostsenariylarining muallifi. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мои киносценарии$$, $$К каким фильмам Адыл Якубов написал сценарии?$$,
 $$Я написал сценарии к фильмам «Дилбарим» и «Весенние дожди» (1971).$$,
 $$Адыл Якубов — автор киносценариев «Дилбарим» и «Баҳор ёмғирлари» («Весенние дожди», 1971). Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'odil-yoqubov';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Qissalarim$$,
 $$Romanlardan oldin qissalar yozganman: «Dastlabki qadam» (1953), «Ikki muhabbat» (1955), «Muqaddas» (1960), «Tilla uzuk» va «Bir feleton qissasi» (1961), «Matluba» (1970).$$,
 $$["qissalarim", "qissa", "hikoya", "dastlabki qadam", "ikki muhabbat", "muqaddas", "tilla uzuk", "feleton", "matluba"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Odil Yoqubov (1926–2009)$$, TRUE,
 $$Odil Yoqubov qanday qissalar yozgan?$$,
 $$Odil Yoqubovning qissa va hikoyalar to'plamlari: «Dastlabki qadam» (1953), «Ikki muhabbat» (1955), «Muqaddas» (1960), «Tilla uzuk», «Bir feleton qissasi» (1961), «Qanot juft bo'ladi», «Matluba» (1970). Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мои повести$$, $$Какие повести написал Адыл Якубов?$$,
 $$До романов я писал повести: «Первый шаг» (1953), «Две любви» (1955), «Мукаддас» (1960), «Золотое кольцо» и «История одного фельетона» (1961), «Матлуба» (1970).$$,
 $$Сборники повестей и рассказов Адыла Якубова: «Дастлабки қадам» (1953), «Икки муҳаббат» (1955), «Муқаддас» (1960), «Тилла узук», «Бир фелетон қиссаси» (1961), «Қанот жуфт бўлади», «Матлуба» (1970). Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'odil-yoqubov';

-- ─────────────── ABU MANSUR AL-MOTURIDIY (870–946) ───────────────
-- Manba: Ziyouz.com — «Qomusiy olimlar, sarkardalar» bo'limi: Abu Mansur al-Moturidiy (870–946)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$To'liq ismim$$,
 $$To'liq ismim — Abu Mansur Muhammad ibn Mahmud al-Hanafiy al-Moturidiy as-Samarqandiy.$$,
 $$["to'liq ismim", "toliq ism", "toliq nom", "ismingiz", "muhammad ibn mahmud", "hanafiy", "samarqandiy", "asl ism"]$$::jsonb,
 $$Ziyouz.com — «Qomusiy olimlar, sarkardalar» bo'limi: Abu Mansur al-Moturidiy (870–946)$$, TRUE,
 $$Abu Mansur al-Moturidiyning to'liq ismi qanday?$$,
 $$Allomaning to'liq ismi — Abu Mansur Muhammad ibn Mahmud al-Hanafiy al-Moturidiy as-Samarqandiy. «Al-Moturidiy» — Samarqand yaqinidagi Moturid qishlog'idan, «as-Samarqandiy» — Samarqanddan ekanini bildiradi. Manba: Ziyouz.com — «Qomusiy olimlar, sarkardalar» bo'limi.$$,
 $$Моё полное имя$$, $$Каково полное имя Абу Мансура аль-Матуриди?$$,
 $$Моё полное имя — Абу Мансур Мухаммад ибн Махмуд аль-Ханафи аль-Матуриди ас-Самарканди.$$,
 $$Полное имя учёного — Абу Мансур Мухаммад ибн Махмуд аль-Ханафи аль-Матуриди ас-Самарканди. «Аль-Матуриди» указывает на селение Матурид близ Самарканда, «ас-Самарканди» — на Самарканд. Источник: Ziyouz.com, раздел «Энциклопедисты, полководцы».$$
  FROM heroes h WHERE h.slug = 'abu-mansur-moturidiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
-- Mavzu matnida raqam YO'Q: 1130 > vafot yili, M1 ning 4-qoidasi savolni rad etardi.
SELECT h.id, h.era_id, $$Yubileyim O'zbekistonda$$,
 $$Men 946-yilda vafot etganman. Oradan asrlar o'tib, O'zbekistonda tavalludimning 1130 yilligi keng nishonlandi.$$,
 $$["yubileyim o'zbekistonda", "yubiley", "nishonlan", "xotira", "bugun", "hozir", "eslashadi", "yilligi"]$$::jsonb,
 $$Ziyouz.com — «Qomusiy olimlar, sarkardalar» bo'limi: Abu Mansur al-Moturidiy (870–946)$$, TRUE,
 $$Al-Moturidiyning qaysi yubileyi O'zbekistonda nishonlangan?$$,
 $$O'zbekistonda Abu Mansur al-Moturidiy tavalludining 1130 yilligi keng nishonlangan. Manba: Ziyouz.com — «Qomusiy olimlar, sarkardalar» bo'limi.$$,
 $$Мой 1130-летний юбилей$$, $$Какой юбилей аль-Матуриди отмечали в Узбекистане?$$,
 $$Я умер в 946 году. Спустя века в Узбекистане широко отметили 1130-летие со дня моего рождения.$$,
 $$В Узбекистане широко отмечалось 1130-летие со дня рождения Абу Мансура аль-Матуриди. Источник: Ziyouz.com, раздел «Энциклопедисты, полководцы».$$
  FROM heroes h WHERE h.slug = 'abu-mansur-moturidiy';

-- ─────────────── BERDAQ (1827–1900) ───────────────
-- Manba: Ziyouz.com — «Qoraqalpoq she'riyati» bo'limi: Berdaq (1827–1900)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Ahmoq podsho» va «Aydosbiy» dostonlarim$$,
 $$«Shajara» va «Xorazm»dan tashqari «Amongeldi», «Aydosbiy» va «Ahmoq podsho» dostonlarini ham yozganman.$$,
 $$["«ahmoq podsho» va «aydosbiy» dostonlarim", "ahmoq podsho", "aydosbiy", "amongeldi", "doston", "qaysi dostonlar", "podsho"]$$::jsonb,
 $$Ziyouz.com — «Qoraqalpoq she'riyati» bo'limi: Berdaq (1827–1900)$$, TRUE,
 $$Berdaq yana qanday dostonlar yozgan?$$,
 $$Berdaq «Shajara», «Xorazm», «Amongeldi», «Aydosbiy» va «Ahmoq podsho» dostonlarining muallifi. Manba: Ziyouz.com — «Qoraqalpoq she'riyati» bo'limi.$$,
 $$Мои дастаны «Глупый царь» и «Айдос-бий»$$, $$Какие ещё дастаны написал Бердах?$$,
 $$Кроме «Шежере» и «Хорезма» я написал дастаны «Амангельды», «Айдос-бий» и «Глупый царь».$$,
 $$Бердах — автор дастанов «Шажара», «Хорезм», «Амангельды», «Айдосбий» и «Ахмак подшо» («Глупый царь»). Источник: Ziyouz.com, раздел «Каракалпакская поэзия».$$
  FROM heroes h WHERE h.slug = 'berdaq';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Yigirma besh yoshimda$$,
 $$Yigirma besh yoshimda xalq orasida iste'dodli shoir sifatida tanilganman.$$,
 $$["yigirma besh yoshimda", "yigirma besh", "25", "necha yoshda", "tanilgan", "mashhur", "shuhrat", "yosh"]$$::jsonb,
 $$Ziyouz.com — «Qoraqalpoq she'riyati» bo'limi: Berdaq (1827–1900)$$, TRUE,
 $$Berdaq necha yoshida shoir sifatida tanilgan?$$,
 $$Berdaq 18–19 yoshidan do'mbira chertib she'r ayta boshlagan, 25 yoshida esa xalq orasida iste'dodli shoir sifatida tanilgan. Manba: Ziyouz.com — «Qoraqalpoq she'riyati» bo'limi.$$,
 $$В двадцать пять лет$$, $$В каком возрасте Бердах стал известен как поэт?$$,
 $$В двадцать пять лет я стал известен в народе как талантливый поэт.$$,
 $$С 18–19 лет Бердах играл на домбре и слагал стихи, а в 25 лет стал известен в народе как талантливый поэт. Источник: Ziyouz.com, раздел «Каракалпакская поэзия».$$
  FROM heroes h WHERE h.slug = 'berdaq';

-- ─────────────── HAMID OLIMJON (1909–1944) ───────────────
-- Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi: Hamid Olimjon (1909–1944)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Alpomish»ni nashr etganim$$,
 $$Xalqimizning «Alpomish» dostonini birinchi marta nashrga tayyorlab, 1938-yilda chop ettirganman.$$,
 $$["«alpomish»ni nashr etganim", "alpomish", "doston nashr", "xalq dostoni", "nashrga tayyorla", "1938", "chop"]$$::jsonb,
 $$Ziyouz.com — «O'zbek ziyolilari» bo'limi: Hamid Olimjon (1909–1944)$$, TRUE,
 $$«Alpomish» dostonini birinchi marta kim nashr etgan?$$,
 $$O'zbek xalq dostoni «Alpomish» birinchi marta Hamid Olimjon tomonidan nashrga tayyorlanib, 1938-yilda chop etilgan. Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi.$$,
 $$Я издал «Алпамыш»$$, $$Кто первым издал дастан «Алпамыш»?$$,
 $$Народный дастан «Алпамыш» я первым подготовил к печати и издал в 1938 году.$$,
 $$Узбекский народный дастан «Алпамыш» впервые подготовил к изданию и выпустил в 1938 году Хамид Алимджан. Источник: Ziyouz.com, раздел «Узбекская интеллигенция».$$
  FROM heroes h WHERE h.slug = 'hamid-olimjon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Ilk she'rlarim «Zarafshon»da$$,
 $$Ilk she'rlarim 1926-yildan «Zarafshon» gazetasida chiqa boshlagan, 1927-yildan esa shu gazeta tahririyatida ishlaganman.$$,
 $$["ilk she'rlarim «zarafshon»da", "zarafshon", "gazeta", "ilk sher", "birinchi sher", "qachon yoza boshlagan", "tahririyat", "1926", "1927"]$$::jsonb,
 $$Ziyouz.com — «O'zbek ziyolilari» bo'limi: Hamid Olimjon (1909–1944)$$, TRUE,
 $$Hamid Olimjonning ilk she'rlari qayerda chop etilgan?$$,
 $$Hamid Olimjonning asarlari 1926-yildan Samarqanddagi «Zarafshon» gazetasida nashr etila boshlagan; 1927-yildan u shu gazeta tahririyatida ishlagan. Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi.$$,
 $$Первые стихи в «Зарафшане»$$, $$Где были напечатаны первые стихи Хамида Алимджана?$$,
 $$Мои первые стихи стали выходить с 1926 года в газете «Зарафшан», а с 1927 года я работал в её редакции.$$,
 $$Произведения Хамида Алимджана публиковались с 1926 года в самаркандской газете «Зарафшан»; с 1927 года он работал в редакции этой газеты. Источник: Ziyouz.com, раздел «Узбекская интеллигенция».$$
  FROM heroes h WHERE h.slug = 'hamid-olimjon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Balladalarim$$,
 $$«Jangchi Tursun» va «Roksananing ko'z yoshlari» balladalarini yozganman.$$,
 $$["balladalarim", "ballada", "jangchi tursun", "roksana", "koz yoshlari"]$$::jsonb,
 $$Ziyouz.com — «O'zbek ziyolilari» bo'limi: Hamid Olimjon (1909–1944)$$, TRUE,
 $$Hamid Olimjon qanday balladalar yozgan?$$,
 $$Hamid Olimjonning balladalari: «Jangchi Tursun» va «Roksananing ko'z yoshlari». Manba: Ziyouz.com — «O'zbek ziyolilari» bo'limi.$$,
 $$Мои баллады$$, $$Какие баллады написал Хамид Алимджан?$$,
 $$Я написал баллады «Воин Турсун» и «Слёзы Роксаны».$$,
 $$Баллады Хамида Алимджана: «Жангчи Турсун» («Воин Турсун») и «Роксананинг кўз ёшлари» («Слёзы Роксаны»). Источник: Ziyouz.com, раздел «Узбекская интеллигенция».$$
  FROM heroes h WHERE h.slug = 'hamid-olimjon';

-- ─────────────── MUHAMMAD SHAYBONIYXON (1451–1510) ───────────────
-- Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Laqablarim$$,
 $$Meni Shohbaxt, Shoyboq, Shayboqxon — «kuch-qudrat egasi», shuningdek, «Xalifa ur-Rahmon» va «Imom az-Zamon» deb ham atashgan.$$,
 $$["laqablarim", "laqab", "shohbaxt", "shoyboq", "shayboqxon", "xalifa", "imom az zamon", "qanday atashgan", "boshqa nom"]$$::jsonb,
 $$Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon$$, TRUE,
 $$Shayboniyxonning laqablari qanday bo'lgan?$$,
 $$Muhammad Shayboniyxonning to'liq ismi — Sulton Muhammad Shayboniyxon ibn Budoq Sulton ibn Abulxayrxon. Laqablari: Shohbaxt, Shoyboq, Sheboni, Shohibek, «Shayboqxon» (kuch-qudrat egasi), «Xalifa ur-Rahmon», «Imom az-Zamon». Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi.$$,
 $$Мои прозвища$$, $$Какие прозвища носил Шейбани-хан?$$,
 $$Меня называли Шахбахт, Шайбак, Шайбак-хан — «обладатель силы и могущества», а также «Халифа ур-Рахман» и «Имам аз-Заман».$$,
 $$Полное имя — Султан Мухаммад Шейбани-хан ибн Будак-султан ибн Абулхайр-хан. Прозвища: Шахбахт, Шайбак, Шебани, Шахибек, «Шайбак-хан» (обладатель могущества), «Халифа ур-Рахман», «Имам аз-Заман». Источник: Ziyouz.com, раздел «Правители Узбекистана».$$
  FROM heroes h WHERE h.slug = 'shayboniyxon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Bahr ul-hudo» asarim$$,
 $$«Bahr ul-hudo» asarimni 1508-yil 14-mayda Domg'on yaqinidagi Bastomda yakunlaganman.$$,
 $$["«bahr ul-hudo» asarim", "bahr ul-hudo", "ul-hudo", "hudo", "bahr ul hudo", "bahrul hudo", "bastom", "domgon", "1508", "qaysi asar"]$$::jsonb,
 $$Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon$$, TRUE,
 $$Shayboniyxon «Bahr ul-hudo» asarini qachon yozib tugatgan?$$,
 $$Muhammad Shayboniyxonning «Bahr ul-hudo» asari 1508-yil 14-mayda Bastomda (Domg'on) yakunlangan. Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi.$$,
 $$Моё сочинение «Бахр уль-худа»$$, $$Когда Шейбани-хан завершил «Бахр уль-худа»?$$,
 $$Сочинение «Бахр уль-худа» я завершил 14 мая 1508 года в Бастаме близ Дамгана.$$,
 $$Сочинение Мухаммада Шейбани-хана «Бахр уль-худа» завершено 14 мая 1508 года в Бастаме (Дамган). Источник: Ziyouz.com, раздел «Правители Узбекистана».$$
  FROM heroes h WHERE h.slug = 'shayboniyxon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$O'g'limga pandnomam$$,
 $$O'g'lim Temur Sultonga atab pand-nasihatlar kitobini yozganman.$$,
 $$["o'g'limga pandnomam", "pand", "nasihat", "ogil", "temur sulton", "farzand", "vasiyat", "kimga yozgan"]$$::jsonb,
 $$Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon$$, TRUE,
 $$Shayboniyxon pand-nasihatlarini kimga bag'ishlagan?$$,
 $$Muhammad Shayboniyxon o'g'li Temur Sultonga atab pand-nasihatlar kitobini yozgan. Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi.$$,
 $$Наставления сыну$$, $$Кому Шейбани-хан посвятил свои наставления?$$,
 $$Я написал книгу наставлений для своего сына Темур-султана.$$,
 $$Мухаммад Шейбани-хан написал книгу наставлений, обращённую к его сыну Темур-султану. Источник: Ziyouz.com, раздел «Правители Узбекистана».$$
  FROM heroes h WHERE h.slug = 'shayboniyxon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Bobur bilan jangim$$,
 $$1501-yilda Ko'hak daryosi bo'yida Bobur Mirzo qo'shinini yengganman.$$,
 $$["bobur bilan jangim", "bobur", "kohak", "1501", "jang", "yeng", "galaba", "daryo boyida"]$$::jsonb,
 $$Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon$$, TRUE,
 $$Shayboniyxon Boburni qachon va qayerda yenggan?$$,
 $$1501-yilda Muhammad Shayboniyxon Ko'hak daryosi bo'yidagi jangda Zahiriddin Muhammad Boburni mag'lub etgan. Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi.$$,
 $$Моя битва с Бабуром$$, $$Когда и где Шейбани-хан победил Бабура?$$,
 $$В 1501 году на берегу реки Кухак я разбил войско Бабура-мирзы.$$,
 $$В 1501 году Мухаммад Шейбани-хан нанёс поражение Захириддину Мухаммаду Бабуру в сражении на берегу реки Кухак. Источник: Ziyouz.com, раздел «Правители Узбекистана».$$
  FROM heroes h WHERE h.slug = 'shayboniyxon';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Pul islohotim$$,
 $$1507-yilda davlatimda pul islohotini o'tkazganman.$$,
 $$["pul islohotim", "pul", "tanga", "isloh", "1507", "pul islohoti", "chaqa"]$$::jsonb,
 $$Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi: Sulton Muhammad Shayboniyxon$$, TRUE,
 $$Shayboniyxon pul islohotini qachon o'tkazgan?$$,
 $$Muhammad Shayboniyxon 1507-yilda pul islohotini o'tkazgan; u suyurg'ol tizimi, yer-suv taqsimoti va ta'lim tizimi bo'yicha ham islohotlar qilgan. Manba: Ziyouz.com — «O'zbekiston hukmdorlari» bo'limi.$$,
 $$Моя денежная реформа$$, $$Когда Шейбани-хан провёл денежную реформу?$$,
 $$В 1507 году я провёл в своём государстве денежную реформу.$$,
 $$Мухаммад Шейбани-хан провёл денежную реформу в 1507 году; он также реформировал систему суюргала, распределение земли и воды и систему образования. Источник: Ziyouz.com, раздел «Правители Узбекистана».$$
  FROM heroes h WHERE h.slug = 'shayboniyxon';

-- ─────────────── USMON NOSIR (1912–1944) ───────────────
-- Manba: Ziyouz.com — «Zamonaviy o'zbek she'riyati» bo'limi: Usmon Nosir (1912–1944)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Norbo'ta» va «Naxshon» dostonlarim$$,
 $$1934-yilda «Norbo'ta» va «Naxshon» dostonlarimni yozganman.$$,
 $$["«norbo'ta» va «naxshon» dostonlarim", "norbota", "naxshon", "doston", "1934", "qaysi dostonlar"]$$::jsonb,
 $$Ziyouz.com — «Zamonaviy o'zbek she'riyati» bo'limi: Usmon Nosir (1912–1944)$$, TRUE,
 $$Usmon Nosir qanday dostonlar yozgan?$$,
 $$Usmon Nosirning dostonlari — «Norbo'ta» va «Naxshon» (1934). Manba: Ziyouz.com — «Zamonaviy o'zbek she'riyati» bo'limi.$$,
 $$Мои поэмы «Нарбута» и «Нахшон»$$, $$Какие поэмы написал Усман Насыр?$$,
 $$В 1934 году я написал поэмы «Нарбута» и «Нахшон».$$,
 $$Поэмы Усмана Насыра — «Норбўта» и «Нахшон» (1934). Источник: Ziyouz.com, раздел «Современная узбекская поэзия».$$
  FROM heroes h WHERE h.slug = 'usmon-nosir';

-- ─────────────── MAVLONO LUTFIY (1366–1465) ───────────────
-- Manba: Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi: Mavlono Lutfiy (1366–1465)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$To'qson to'qqiz yillik umrim$$,
 $$Men to'qson to'qqiz yil umr ko'rganman — 1366-yilda tug'ilib, 1465-yilda vafot etganman.$$,
 $$["to'qson to'qqiz yillik umrim", "necha yil", "necha yosh", "toqson toqqiz", "99", "uzoq umr", "umr"]$$::jsonb,
 $$Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi: Mavlono Lutfiy (1366–1465)$$, TRUE,
 $$Lutfiy necha yil umr ko'rgan?$$,
 $$Mavlono Lutfiy 99 yil umr ko'rgan (1366–1465). Tug'ilgan va vafot etgan joyi haqida ikki fikr bor: Hirot yoki Toshkent. Manba: Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi.$$,
 $$Мои девяносто девять лет$$, $$Сколько лет прожил Лутфи?$$,
 $$Я прожил девяносто девять лет — родился в 1366 году и умер в 1465-м.$$,
 $$Мавлоно Лутфи прожил 99 лет (1366–1465). О месте его рождения и смерти есть два мнения: Герат или Ташкент. Источник: Ziyouz.com, раздел «Узбекская классическая литература».$$
  FROM heroes h WHERE h.slug = 'lutfiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Devonimning qo'lyozmalari$$,
 $$Devonimning XVI–XX asrlarda ko'chirilgan 33 ta qo'lyozma nusxasi saqlanib qolgan; unda 2774 bayt, ya'ni 5548 misradan ortiq she'r bor.$$,
 $$["devonimning qo'lyozmalari", "devonimning", "qolyozmalari", "qolyozma", "nusxa", "33", "2774", "5548", "bayt", "misra", "nechta sher", "saqlangan"]$$::jsonb,
 $$Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi: Mavlono Lutfiy (1366–1465)$$, TRUE,
 $$Lutfiy devonining nechta qo'lyozmasi saqlanib qolgan?$$,
 $$Lutfiy devonining XVI–XX asrlar mobaynida ko'chirilgan 33 qo'lyozma nusxasi ma'lum. Devon 2774 bayt (5548 misradan ortiq) she'rni o'z ichiga oladi. Manba: Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi.$$,
 $$Рукописи моего дивана$$, $$Сколько рукописей дивана Лутфи сохранилось?$$,
 $$Сохранились 33 рукописи моего дивана, переписанные в XVI–XX веках; в нём 2774 бейта — больше 5548 строк.$$,
 $$Известны 33 рукописи дивана Лутфи, переписанные в XVI–XX веках. Диван содержит 2774 бейта (более 5548 строк). Источник: Ziyouz.com, раздел «Узбекская классическая литература».$$
  FROM heroes h WHERE h.slug = 'lutfiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$She'r janrlarim$$,
 $$G'azal, ruboiy, tuyuq, qit'a va fard janrlarida yozganman; devonimdagi g'azallarning o'zi 2086 baytni tashkil etadi.$$,
 $$["she'r janrlarim", "janr", "qaysi janr", "gazal", "ruboiy", "tuyuq", "qita", "fard", "2086"]$$::jsonb,
 $$Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi: Mavlono Lutfiy (1366–1465)$$, TRUE,
 $$Lutfiy qaysi janrlarda ijod qilgan?$$,
 $$Lutfiy g'azal (devonida 2086 bayt), ruboiy, tuyuq, qit'a va fard janrlarida ijod qilgan. Manba: Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi.$$,
 $$Жанры моих стихов$$, $$В каких жанрах писал Лутфи?$$,
 $$Я писал газели, рубаи, туюги, кыта и фарды; одни только газели в моём диване составляют 2086 бейтов.$$,
 $$Лутфи писал в жанрах газель (в диване 2086 бейтов), рубаи, туюг, кыта и фард. Источник: Ziyouz.com, раздел «Узбекская классическая литература».$$
  FROM heroes h WHERE h.slug = 'lutfiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$She'riyatimning ta'siri$$,
 $$She'riyatim O'rta Osiyo, Yaqin va O'rta Sharq mamlakatlariga, hatto usmonli turk shoirlarigacha yetib borgan.$$,
 $$["she'riyatimning ta'siri", "tasir", "shuhrat", "qayerda mashhur", "usmonli", "turk", "sharq", "tanilgan"]$$::jsonb,
 $$Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi: Mavlono Lutfiy (1366–1465)$$, TRUE,
 $$Lutfiy she'riyati qayerlarda mashhur bo'lgan?$$,
 $$Lutfiy ijodining ta'siri O'rta Osiyo, Yaqin va O'rta Sharq mamlakatlariga, usmonli turk shoirlarigacha yetib borgan. Manba: Ziyouz.com — «O'zbek mumtoz adabiyoti» bo'limi.$$,
 $$Влияние моей поэзии$$, $$Где была известна поэзия Лутфи?$$,
 $$Моя поэзия дошла до стран Средней Азии, Ближнего и Среднего Востока и даже до османских турецких поэтов.$$,
 $$Влияние творчества Лутфи распространилось на Среднюю Азию, страны Ближнего и Среднего Востока, вплоть до османских турецких поэтов. Источник: Ziyouz.com, раздел «Узбекская классическая литература».$$
  FROM heroes h WHERE h.slug = 'lutfiy';

-- ─────────────── SADRIDDIN AYNIY (1878–1954) ───────────────
-- Manba: Ziyouz.com — «O'zbek nasri» bo'limi: Sadriddin Ayniy (1878–1954)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Doxunda» romanim$$,
 $$«Doxunda» romanimni 1927–1929-yillarda tojik tilida yozganman.$$,
 $$["«doxunda» romanim", "doxunda", "roman", "tojik tilida", "1927", "1929"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Sadriddin Ayniy (1878–1954)$$, TRUE,
 $$Ayniy «Doxunda» romanini qachon va qaysi tilda yozgan?$$,
 $$Sadriddin Ayniyning «Doxunda» romani 1927–1929-yillarda tojik tilida yozilgan. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мой роман «Дохунда»$$, $$Когда и на каком языке Айни написал «Дохунду»?$$,
 $$Роман «Дохунда» я написал в 1927–1929 годах на таджикском языке.$$,
 $$Роман Садриддина Айни «Дохунда» написан в 1927–1929 годах на таджикском языке. Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'sadriddin-ayniy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$«Buxoro jallodlari»$$,
 $$1921-yilda «Buxoro mang'it amirligining tarixi»ni, 1922-yilda esa «Buxoro jallodlari» povestini yozganman.$$,
 $$["«buxoro jallodlari»", "buxoro jallodlari", "jallod", "mangit", "amirlik tarixi", "1921", "1922", "povest"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Sadriddin Ayniy (1878–1954)$$, TRUE,
 $$Ayniy Buxoro amirligi haqida qanday asarlar yozgan?$$,
 $$Sadriddin Ayniy «Buxoro mang'it amirligining tarixi» (1921) va «Buxoro jallodlari» povesti (1922) muallifi — ularda Buxoroning ijtimoiy-siyosiy hayoti aks etgan. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$«Бухарские палачи»$$, $$Какие произведения Айни посвящены Бухарскому эмирату?$$,
 $$В 1921 году я написал «Историю Бухарского мангытского эмирата», а в 1922-м — повесть «Бухарские палачи».$$,
 $$Садриддин Айни — автор «Истории мангытского эмирата Бухары» (1921) и повести «Бухарские палачи» (1922), отразивших общественно-политическую жизнь Бухары. Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'sadriddin-ayniy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Ilmiy unvonlarim$$,
 $$1940-yilda Tojikistonda xizmat ko'rsatgan fan arbobi, 1948-yilda filologiya fanlari doktori, 1950-yilda professor bo'lganman; 1943-yilda O'zbekiston Fanlar akademiyasining faxriy a'zosi etib saylanganman.$$,
 $$["ilmiy unvonlarim", "unvon", "doktor", "professor", "fan arbobi", "faxriy azo", "1948", "1950", "1940", "1943"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Sadriddin Ayniy (1878–1954)$$, TRUE,
 $$Sadriddin Ayniy qanday ilmiy unvonlarga ega bo'lgan?$$,
 $$Sadriddin Ayniy — Tojikistonda xizmat ko'rsatgan fan arbobi (1940), O'zbekiston Fanlar akademiyasining faxriy a'zosi (1943), filologiya fanlari doktori (1948), professor (1950). 1951–54-yillarda Tojikiston Fanlar akademiyasining birinchi prezidenti bo'lgan. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мои учёные звания$$, $$Какие учёные звания имел Садриддин Айни?$$,
 $$В 1940 году я стал заслуженным деятелем науки Таджикистана, в 1948-м — доктором филологических наук, в 1950-м — профессором; в 1943 году меня избрали почётным членом Академии наук Узбекистана.$$,
 $$Садриддин Айни — заслуженный деятель науки Таджикистана (1940), почётный член Академии наук Узбекистана (1943), доктор филологических наук (1948), профессор (1950). В 1951–54 годах он был первым президентом Академии наук Таджикистана. Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'sadriddin-ayniy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Uy-muzeyim$$,
 $$Men 1954-yilda vafot etganman. Oradan yillar o'tib, 1967-yilda Samarqandda yodgorlik uy-muzeyim ochildi.$$,
 $$["uy-muzeyim", "muzey", "uy muzey", "samarqand", "1967", "yodgorlik", "xotira", "bugun"]$$::jsonb,
 $$Ziyouz.com — «O'zbek nasri» bo'limi: Sadriddin Ayniy (1878–1954)$$, TRUE,
 $$Ayniyning uy-muzeyi qayerda va qachon ochilgan?$$,
 $$Sadriddin Ayniyning yodgorlik uy-muzeyi 1967-yilda Samarqandda ochilgan. Manba: Ziyouz.com — «O'zbek nasri» bo'limi.$$,
 $$Мой дом-музей$$, $$Где и когда открыт дом-музей Айни?$$,
 $$Я умер в 1954 году. Спустя годы, в 1967-м, в Самарканде открыли мой мемориальный дом-музей.$$,
 $$Мемориальный дом-музей Садриддина Айни открыт в Самарканде в 1967 году. Источник: Ziyouz.com, раздел «Узбекская проза».$$
  FROM heroes h WHERE h.slug = 'sadriddin-ayniy';

-- ─────────────── XOJA AHROR VALIY (1404–1490) ───────────────
-- Manba: Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi: Xoja Ahror Valiy (1404–1490)

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Abu Said Mirzo bilan$$,
 $$1451-yilda Abu Said Mirzo meni ma'naviy madadkori deb tanidi va shu yili Samarqandga ko'chib keldim.$$,
 $$["abu said mirzo bilan", "abu said", "abusaid", "mirzo", "madadkor", "1451", "samarqandga kochish", "hukmdor"]$$::jsonb,
 $$Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi: Xoja Ahror Valiy (1404–1490)$$, TRUE,
 $$Xoja Ahror Samarqandga qachon va nima sababdan ko'chgan?$$,
 $$1451-yilda temuriy shahzoda Abu Said Mirzo Xoja Ahrorni o'zining ma'naviy madadkori deb tan olgan; shu yili Xoja Ahror Toshkentdan Samarqandga ko'chib, umrining oxirigacha shu yerda yashagan. Manba: Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi.$$,
 $$С Абу Саидом-мирзой$$, $$Когда и почему Ходжа Ахрар переехал в Самарканд?$$,
 $$В 1451 году Абу Саид-мирза признал меня своим духовным наставником, и в том же году я переселился в Самарканд.$$,
 $$В 1451 году тимуридский царевич Абу Саид-мирза признал Ходжу Ахрара своим духовным наставником; в том же году Ходжа Ахрар переехал из Ташкента в Самарканд, где жил до конца жизни. Источник: Ziyouz.uz, раздел «Звёзды духовности».$$
  FROM heroes h WHERE h.slug = 'xoja-ahror-valiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Samarqand himoyasi$$,
 $$1454-yilda Sulton Abulqosim Bobur qo'shini Samarqandga kelganda shahar himoyachilariga bosh bo'lganman.$$,
 $$["samarqand himoyasi", "himoya", "qamal", "1454", "abulqosim bobur", "shahar himoyasi", "samarqandni himoya"]$$::jsonb,
 $$Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi: Xoja Ahror Valiy (1404–1490)$$, TRUE,
 $$Xoja Ahror Samarqand himoyasida qanday ishtirok etgan?$$,
 $$1454-yilda Sulton Abulqosim Bobur Samarqandga yurish qilganda Xoja Ahror shahar himoyachilariga boshchilik qilgan. Manba: Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi.$$,
 $$Оборона Самарканда$$, $$Как Ходжа Ахрар участвовал в обороне Самарканда?$$,
 $$В 1454 году, когда к Самарканду подошло войско султана Абулкасима Бабура, я возглавил защитников города.$$,
 $$В 1454 году, когда султан Абулкасим Бабур двинулся на Самарканд, Ходжа Ахрар возглавил защитников города. Источник: Ziyouz.uz, раздел «Звёзды духовности».$$
  FROM heroes h WHERE h.slug = 'xoja-ahror-valiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Hukmdorlarni yarashtirganim$$,
 $$1458-yilda uchta hukmdor o'rtasidagi nizoni sulh bilan bartaraf etganman.$$,
 $$["hukmdorlarni yarashtirganim", "sulh", "yarash", "nizo", "1458", "tinchlik", "hukmdorlar", "urushni toxtat"]$$::jsonb,
 $$Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi: Xoja Ahror Valiy (1404–1490)$$, TRUE,
 $$Xoja Ahror hukmdorlarni qachon yarashtirgan?$$,
 $$1458-yilda Xoja Ahror uchta hukmdor o'rtasidagi nizoni sulh yo'li bilan bartaraf etgan. Manba: Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi.$$,
 $$Как я мирил правителей$$, $$Когда Ходжа Ахрар примирил правителей?$$,
 $$В 1458 году я уладил миром распрю между тремя правителями.$$,
 $$В 1458 году Ходжа Ахрар уладил мирным путём распрю между тремя правителями. Источник: Ziyouz.uz, раздел «Звёзды духовности».$$
  FROM heroes h WHERE h.slug = 'xoja-ahror-valiy';

INSERT INTO fact_cards (hero_id, era_id, topic_uz, fact_uz, keywords, source, verified, question_uz, detail_uz, topic_ru, question_ru, fact_ru, detail_ru)
SELECT h.id, h.era_id, $$Maktublarim$$,
 $$Mendan «Faqarot ul-orifin», «Volidiya», «Havroiya» asarlari va 128 ta ruq'a — maktub saqlanib qolgan.$$,
 $$["maktublarim", "maktub", "ruqa", "xat", "128", "faqarot", "havroiya", "nechta asar", "yozishma"]$$::jsonb,
 $$Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi: Xoja Ahror Valiy (1404–1490)$$, TRUE,
 $$Xoja Ahrordan qanday yozma meros qolgan?$$,
 $$Xoja Ahror Valiydan «Faqarot ul-orifin», «Volidiya», «Havroiya» asarlari hamda 128 ta ruq'a (maktub) yetib kelgan. Manba: Ziyouz.uz — «Ma'naviyat yulduzlari» bo'limi.$$,
 $$Мои письма$$, $$Какое письменное наследие оставил Ходжа Ахрар?$$,
 $$От меня сохранились сочинения «Факарат уль-арифин», «Валидия», «Хаураия» и 128 рукʼа — писем.$$,
 $$От Ходжи Ахрара Вали дошли сочинения «Факарат уль-арифин», «Валидия», «Хаураия» и 128 рукʼа (писем). Источник: Ziyouz.uz, раздел «Звёзды духовности».$$
  FROM heroes h WHERE h.slug = 'xoja-ahror-valiy';

-- Vaqtinchalik funksiyalar sessiya bilan ketadi; ochiq tozalab qo'yamiz.
DROP FUNCTION pg_temp.yil_uz(integer);
DROP FUNCTION pg_temp.yil_ru(integer);
DROP FUNCTION pg_temp.yil_ru_v(integer);
DROP FUNCTION pg_temp.oraliq_uz(integer, integer);
DROP FUNCTION pg_temp.oraliq_ru(integer, integer);
