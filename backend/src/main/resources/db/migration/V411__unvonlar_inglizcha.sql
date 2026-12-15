-- ranks — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator name_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE ranks SET name_en = $en$Beginner$en$ WHERE id = 1 AND md5(name_uz) = '7d46aab72438e80714ec9f4e8ac229a5';
UPDATE ranks SET name_en = $en$Advanced$en$ WHERE id = 2 AND md5(name_uz) = 'ee3b763a76299a88b49e2a44872a091f';
UPDATE ranks SET name_en = $en$Expert$en$ WHERE id = 3 AND md5(name_uz) = '9cdda11b9c4199e80aca56243225f0a4';
UPDATE ranks SET name_en = $en$Historian$en$ WHERE id = 4 AND md5(name_uz) = 'd147048c74f32d9b137986c37d1b4b7e';
UPDATE ranks SET name_en = $en$Great Scholar$en$ WHERE id = 5 AND md5(name_uz) = 'c40f30967cfa4064a49937db16939726';
UPDATE ranks SET name_en = $en$Sage$en$ WHERE id = 6 AND md5(name_uz) = '9b0433e592fd6511de340b2f008d4b95';
UPDATE ranks SET name_en = $en$Sahibqiran$en$ WHERE id = 7 AND md5(name_uz) = '471e905981565a7fddb305da34bafd6f';
