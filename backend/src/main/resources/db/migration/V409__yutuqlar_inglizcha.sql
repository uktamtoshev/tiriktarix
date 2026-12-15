-- achievements — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator title_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE achievements SET title_en = $en$First Step$en$, description_en = $en$Finish your first test$en$ WHERE id = 1 AND md5(title_uz) = '6fcf547889415d0ef5c2524aa4ffba1f';
UPDATE achievements SET title_en = $en$Conversationalist$en$, description_en = $en$Start your first chat with a hero$en$ WHERE id = 2 AND md5(title_uz) = 'f6089f8cecdfd6b512e3355799f39a4a';
UPDATE achievements SET title_en = $en$Friend of Heroes$en$, description_en = $en$Talk with 3 different heroes$en$ WHERE id = 3 AND md5(title_uz) = '754d69b0001d8d5898c38420a9054e56';
UPDATE achievements SET title_en = $en$Top Student$en$, description_en = $en$Finish one test with no mistakes$en$ WHERE id = 4 AND md5(title_uz) = '15a26bab86975391c14816e6299e8d2a';
UPDATE achievements SET title_en = $en$Captain of Stars$en$, description_en = $en$Finish 5 tests with no mistakes$en$ WHERE id = 5 AND md5(title_uz) = 'a544386dfb0501ea0782e3c2c856b37a';
UPDATE achievements SET title_en = $en$Riddle Solver$en$, description_en = $en$Solve the daily riddle correctly$en$ WHERE id = 6 AND md5(title_uz) = '0d499d07bb704124f448ba4e0c52a62d';
UPDATE achievements SET title_en = $en$Fiery Streak$en$, description_en = $en$Practice 3 days in a row$en$ WHERE id = 7 AND md5(title_uz) = '0276aa2f7a27365a680742f20c76a5e6';
UPDATE achievements SET title_en = $en$A Week on Fire$en$, description_en = $en$Reach a 7-day streak$en$ WHERE id = 8 AND md5(title_uz) = '8df20276b791daebe26e6e73ae176ed9';
UPDATE achievements SET title_en = $en$First Hundred$en$, description_en = $en$Earn 100 XP$en$ WHERE id = 9 AND md5(title_uz) = '237bd81b19f682e17d26382407181392';
UPDATE achievements SET title_en = $en$XP Treasury$en$, description_en = $en$Earn 1000 XP$en$ WHERE id = 10 AND md5(title_uz) = 'fcc9efdbfc7d389efd98438ed3eb5160';
UPDATE achievements SET title_en = $en$Knowledge Collector$en$, description_en = $en$Answer 50 questions in total$en$ WHERE id = 11 AND md5(title_uz) = 'a2a1dbf3a3eeaec4d238dce64db39355';
UPDATE achievements SET title_en = $en$Classmate$en$, description_en = $en$Join your class by entering the class code$en$ WHERE id = 13 AND md5(title_uz) = '82517f09848bd37d19bc18313b3909c9';
UPDATE achievements SET title_en = $en$Week's Winner$en$, description_en = $en$Earn the most XP in your class this week$en$ WHERE id = 14 AND md5(title_uz) = '39b02a5dde5c10b5eca8f3fe8d5f9196';
UPDATE achievements SET title_en = $en$Sharpshooter$en$, description_en = $en$Finish 3 tests in a row with no mistakes$en$ WHERE id = 15 AND md5(title_uz) = 'c77976b5e29767596b5fde66245d45a8';
UPDATE achievements SET title_en = $en$Traveler of Eras$en$, description_en = $en$Take tests on 4 different eras$en$ WHERE id = 16 AND md5(title_uz) = 'ce002030e356ac6821920cb71feb68a9';
UPDATE achievements SET title_en = $en$Film Buff$en$, description_en = $en$Watch 3 documentary films to the end$en$ WHERE id = 17 AND md5(title_uz) = 'c3310f84b2b0cec1a724175ec807885e';
UPDATE achievements SET title_en = $en$Brave One$en$, description_en = $en$Win your first victory in a duel$en$ WHERE id = 18 AND md5(title_uz) = 'f37a512556fb88f905cae3424a4cded2';
UPDATE achievements SET title_en = $en$Duel Champion$en$, description_en = $en$Win 10 duels$en$ WHERE id = 19 AND md5(title_uz) = '7d12d52a2283a4cefd918a2bf12f051f';
UPDATE achievements SET title_en = $en$Weekend Warrior$en$, description_en = $en$Take a test on both Saturday and Sunday$en$ WHERE id = 20 AND md5(title_uz) = '0e728691f551de85cbc881bea2f53267';
UPDATE achievements SET title_en = $en$Early Bird$en$, description_en = $en$Take 3 tests before 8 a.m.$en$ WHERE id = 21 AND md5(title_uz) = '03fd0953f74eac2d7e9fb4780d52f925';
UPDATE achievements SET title_en = $en$A Month on Fire$en$, description_en = $en$Reach a 30-day streak$en$ WHERE id = 22 AND md5(title_uz) = '6d907d5614491b74b394a7ba90145086';
UPDATE achievements SET title_en = $en$Treasurer$en$, description_en = $en$Earn 5000 XP$en$ WHERE id = 23 AND md5(title_uz) = '06b714e0a8769a5c0e89b7cf3d6b2758';
UPDATE achievements SET title_en = $en$River of Knowledge$en$, description_en = $en$Answer 500 questions in total$en$ WHERE id = 24 AND md5(title_uz) = '2b5bae385781e66fdfc8071e99a695fe';
UPDATE achievements SET title_en = $en$Perfect Ten$en$, description_en = $en$Answer 10 questions in a row correctly in a single test$en$ WHERE id = 25 AND md5(title_uz) = '32491a01f2c35388af3e6bae334a78d2';
