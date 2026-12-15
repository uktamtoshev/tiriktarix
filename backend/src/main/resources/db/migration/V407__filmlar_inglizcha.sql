-- films — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator title_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE films SET title_en = $en$Pages of the "Avesta"$en$, synopsis_en = $en$Ancient Khorezm and the book "Avesta": when it was written, what it is about, and why it is called one of the oldest written monuments in the world.$en$ WHERE id = 1 AND md5(title_uz) = '7323ddced66124416bc961ebf0ae233b';
UPDATE films SET title_en = $en$Traces in Selungur Cave$en$, synopsis_en = $en$Selungur Cave in the Fergana Valley: how the earliest people lived and what archaeologists found there.$en$ WHERE id = 2 AND md5(title_uz) = '5c9f9b7b3a1826b0b3f5cae8fc1c9cce';
UPDATE films SET title_en = $en$The Silk Road: The Journey of One Caravan$en$, synopsis_en = $en$The Great Silk Road through the eyes of one caravan: what goods were carried, what cities lay along the way, and why this trade was not just trade.$en$ WHERE id = 3 AND md5(title_uz) = 'd00eabdd5a7ecebdb8f0634b2a1078b1';
UPDATE films SET title_en = $en$Alexander on the Syr Darya$en$, synopsis_en = $en$329 BC: the campaign of Alexander Zulqarnayn reaches Transoxiana, and why he cannot stay here for long.$en$ WHERE id = 4 AND md5(title_uz) = '15c71a7880854b2a79f83f3974344de3';
UPDATE films SET title_en = $en$Bukhara: City of Scholars$en$, synopsis_en = $en$How Bukhara became a center of learning under the Samanids: libraries, scholars and the books they wrote.$en$ WHERE id = 5 AND md5(title_uz) = '7edd6b05be3f61fa0fb43e17a0015076';
UPDATE films SET title_en = $en$Al-Khwarizmi and the Algorithm$en$, synopsis_en = $en$Why the whole world uses the word "algorithm" and where this word comes from.$en$ WHERE id = 6 AND md5(title_uz) = 'ef41cf2804bf2a62a588b82cfd78afff';
UPDATE films SET title_en = $en$How the Registan Was Built$en$, synopsis_en = $en$The ensemble in the heart of Samarkand: three madrasas, who had them built and when, and what the patterns mean.$en$ WHERE id = 7 AND md5(title_uz) = '8e48fedff6dbe3f0f6d4abc166f5a5c0';
UPDATE films SET title_en = $en$One Day in Samarkand, 1400$en$, synopsis_en = $en$An ordinary day in the Timurid capital: the bazaar, workshops, the madrasa and the city walls.$en$ WHERE id = 8 AND md5(title_uz) = '0e12b4620bc32ef566b2e6dc3742d4a4';
UPDATE films SET title_en = $en$Three Khanates: One Land, Three States$en$, synopsis_en = $en$Bukhara, Khiva and Kokand: why a single land was split into three and what this led to.$en$ WHERE id = 9 AND md5(title_uz) = '1a85f1e3ac81b78e2d314831d8358a13';
UPDATE films SET title_en = $en$New-Method Schools$en$, synopsis_en = $en$Why the Jadids opened new schools and how they differed from the old school.$en$ WHERE id = 10 AND md5(title_uz) = 'fb119ffe937241b213e348cab2b61b25';
UPDATE films SET title_en = $en$The First Uzbek Press$en$, synopsis_en = $en$How the newspaper and the theater became tools of enlightenment.$en$ WHERE id = 11 AND md5(title_uz) = 'bd7d313a7ac0d3768982e2c3d2dd165c';
UPDATE films SET title_en = $en$The Turkestan Autonomy$en$, synopsis_en = $en$1917–1918: how the autonomy was proclaimed and why it did not last long.$en$ WHERE id = 12 AND md5(title_uz) = 'd5b74aeb97971547fde05cdab00c1036';
UPDATE films SET title_en = $en$Symbols of Independence$en$, synopsis_en = $en$The flag, the coat of arms and the anthem: what the color and symbol in each one mean.$en$ WHERE id = 13 AND md5(title_uz) = 'eba4315193d157b67ad4ec13aefe57a3';
UPDATE films SET title_en = $en$Sahibqiran: From Shakhrisabz to Samarkand$en$, synopsis_en = $en$The path of Amir Timur: from his birth in Kesh to making Samarkand his capital.$en$ WHERE id = 14 AND md5(title_uz) = 'd76c9b7a94fc6f740dcc0a95c06e6be9';
UPDATE films SET title_en = $en$Ulugbek's Observatory: 1018 Stars$en$, synopsis_en = $en$How the observatory worked, what a sextant is, and how the table of stars was compiled.$en$ WHERE id = 15 AND md5(title_uz) = '13626ad11559d644d9f1d3f4fb1bbe51';
UPDATE films SET title_en = $en$Navoi: The Power of the Turkic Word$en$, synopsis_en = $en$How the "Khamsa" was written and why Navoi is called the founder of Uzbek literature.$en$ WHERE id = 16 AND md5(title_uz) = '8e150833ed0a781235f07fd2df72260e';
UPDATE films SET title_en = $en$The Newspaper "Sadoi Turkiston"$en$, synopsis_en = $en$1914, Tashkent: how one newspaper became the voice of the whole region and who wrote on its pages.$en$ WHERE id = 17 AND md5(title_uz) = '73c3b16bca76419f80242b93f6a9e2d3';
