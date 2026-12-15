-- archetypes — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator name_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE archetypes SET name_en = $en$Warrior$en$, tagline_en = $en$A broad-shouldered fighter who stands in the ranks with shield and sword.$en$ WHERE id = 1 AND md5(name_uz) = '1f638ccad69e80736bba3aad50ede10c';
UPDATE archetypes SET name_en = $en$Nomad$en$, tagline_en = $en$Child of the steppe: born in the saddle, raised with a bow.$en$ WHERE id = 2 AND md5(name_uz) = '503b2df545eb0749426f94e7b829deaf';
UPDATE archetypes SET name_en = $en$Prince$en$, tagline_en = $en$A child of the palace, owner of a silk robe and a golden belt.$en$ WHERE id = 3 AND md5(name_uz) = '5d5706a9e5115fcbee2803de5117efe5';
UPDATE archetypes SET name_en = $en$Commander$en$, tagline_en = $en$Leader of the army: where his standard stands, the ranks never break.$en$ WHERE id = 4 AND md5(name_uz) = '5656e4be16235542d5579885853c5926';
UPDATE archetypes SET name_en = $en$Common Lad$en$, tagline_en = $en$A plain robe and a skullcap: everything begins here.$en$ WHERE id = 5 AND md5(name_uz) = 'ef9ac91ee8ed89dfc3dd59e74c8c9d33';
UPDATE archetypes SET name_en = $en$Warrior Girl$en$, tagline_en = $en$Her sword hand is strong, and her gaze is sharp.$en$ WHERE id = 6 AND md5(name_uz) = '10395395784f5dcfb27ca547c98191ed';
UPDATE archetypes SET name_en = $en$Nomad Girl$en$, tagline_en = $en$Steppe wind and a long braid: she knows how to gallop a horse.$en$ WHERE id = 7 AND md5(name_uz) = '22d1e0c8b0b3eefccc00780ff4a66c53';
UPDATE archetypes SET name_en = $en$Princess$en$, tagline_en = $en$Crown and golden gown: the sharpest mind in the palace.$en$ WHERE id = 8 AND md5(name_uz) = '19caeb1841597a209ba79f90e1997e68';
UPDATE archetypes SET name_en = $en$Scholar$en$, tagline_en = $en$A scholar who counts the stars in Ulugbek's observatory.$en$ WHERE id = 9 AND md5(name_uz) = '180f59124d9c41e95a78f972f5ef215f';
UPDATE archetypes SET name_en = $en$Common Girl$en$, tagline_en = $en$A plain dress and a skullcap: everything begins here.$en$ WHERE id = 10 AND md5(name_uz) = '0f39e8117aedddb28c5a52526a567949';
