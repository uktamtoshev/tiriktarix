-- eras — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator name_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE eras SET name_en = $en$Ancient period$en$, description_en = $en$From the earliest people to the first states: the "Avesta", Greater Khorezm, Bactria and Sogdiana.$en$, biography_en = NULL WHERE id = 9 AND md5(name_uz) = '24560dd054b845723b600be080a32b36';
UPDATE eras SET name_en = $en$Antiquity$en$, description_en = $en$Alexander's campaign, the Kushan Empire and the flourishing of the Great Silk Road.$en$, biography_en = NULL WHERE id = 10 AND md5(name_uz) = '015c746aee034f87cf02aa73bdd8e624';
UPDATE eras SET name_en = $en$Arab period$en$, description_en = $en$The arrival of Islam and the golden age of the scholars of Transoxiana.$en$, biography_en = NULL WHERE id = 11 AND md5(name_uz) = '5c7f829ca25a90cadeeb18c76db4c5f4';
UPDATE eras SET name_en = $en$Timurid era$en$, description_en = $en$The empire of Amir Timur and the Timurid Renaissance: science, architecture, literature.$en$, biography_en = NULL WHERE id = 12 AND md5(name_uz) = '569a9f3268da7d2d228413cc8396eed9';
UPDATE eras SET name_en = $en$Era of the khanates$en$, description_en = $en$The era of the states of Bukhara, Khiva and Kokand.$en$, biography_en = NULL WHERE id = 13 AND md5(name_uz) = 'ed9b25472a4433c8c22d305dfeccc508';
UPDATE eras SET name_en = $en$Jadid era$en$, description_en = $en$The enlightenment movement against colonial oppression: new-method schools, theater, the press.$en$, biography_en = NULL WHERE id = 14 AND md5(name_uz) = 'e966321ba9f2e335ddf36a56c8f74ceb';
UPDATE eras SET name_en = $en$20th century$en$, description_en = $en$A complex period from the Turkestan Autonomy to the eve of independence.$en$, biography_en = NULL WHERE id = 15 AND md5(name_uz) = 'dd94e49b0d4a09964c5bf7ced1df9667';
UPDATE eras SET name_en = $en$Independence era$en$, description_en = $en$A new history that began on August 31, 1991.$en$, biography_en = NULL WHERE id = 16 AND md5(name_uz) = '435aa3430176612b44ba8ff58de10889';
UPDATE eras SET name_en = $en$Khwarazmshah era$en$, description_en = $en$The states of the Karakhanids, the Seljuks and the Khwarazmshahs, the Yasawi and Kubra Sufi schools, the Mongol invasion and the resistance of Jalaluddin Manguberdi.$en$, biography_en = NULL WHERE id = 36 AND md5(name_uz) = '71fb44dca4fc6539bda0d669f1207aa8';
