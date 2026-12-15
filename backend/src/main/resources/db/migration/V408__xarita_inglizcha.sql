-- map_features — inglizcha matn (1/1).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator name_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE map_features SET name_en = $en$Samarkand$en$, description_en = $en$Capital of Sogdiana, later the capital of Amir Timur's empire.$en$ WHERE id = 1 AND md5(name_uz) = '78cf3dde09f7582fa44e9f7a76a5cdbd';
UPDATE map_features SET name_en = $en$Bukhara$en$, description_en = $en$Capital of the Samanid state, later the center of the Emirate of Bukhara.$en$ WHERE id = 2 AND md5(name_uz) = 'cdbfa92a5ae09c8524b9b432c78901ed';
UPDATE map_features SET name_en = $en$Khiva$en$, description_en = $en$Historic city of the Khorezm oasis, capital of the Khanate of Khiva.$en$ WHERE id = 3 AND md5(name_uz) = '7370092016ea46d2298f4a2446ed36e1';
UPDATE map_features SET name_en = $en$Tashkent$en$, description_en = $en$Center of the Chach oasis, today the capital of Uzbekistan.$en$ WHERE id = 4 AND md5(name_uz) = '15a1c64ac45e1edd2d37b48373005588';
UPDATE map_features SET name_en = $en$Termez$en$, description_en = $en$Ancient city on the Amu Darya, one of the centers of Bactria and the Kushans.$en$ WHERE id = 5 AND md5(name_uz) = 'bc53ffd9d7dca547560bea4bde6985fc';
UPDATE map_features SET name_en = $en$Shakhrisabz$en$, description_en = $en$Kesh, the homeland of Amir Timur, where the Oqsaroy Palace was built.$en$ WHERE id = 6 AND md5(name_uz) = '0dd8912899a6974d7ff5c59a5970aa60';
UPDATE map_features SET name_en = $en$Khujand$en$, description_en = $en$City on the Syr Darya, the western gateway of the Fergana Valley.$en$ WHERE id = 7 AND md5(name_uz) = 'adf67437ffcb0c28ba56394119079dee';
UPDATE map_features SET name_en = $en$Andijan$en$, description_en = $en$Major city of the Fergana Valley, the birthplace of Babur.$en$ WHERE id = 8 AND md5(name_uz) = '8ca7c72c64d1d48d164805020d7e38f3';
UPDATE map_features SET name_en = $en$Qarshi$en$, description_en = $en$Nasaf, an ancient center of the Kashkadarya oasis.$en$ WHERE id = 9 AND md5(name_uz) = '4746a5616acf8bb2494ec7c8300e7624';
UPDATE map_features SET name_en = $en$Balkh$en$, description_en = $en$Capital of Bactria, called the "mother of cities."$en$ WHERE id = 10 AND md5(name_uz) = '012b6d1450be4ffb19ce40d6c03dce39';
UPDATE map_features SET name_en = $en$Merv$en$, description_en = $en$One of the largest cities on the Silk Road; destroyed in 1221.$en$ WHERE id = 11 AND md5(name_uz) = '4554755dc6a9e1f1ff09c6b9bd768f85';
UPDATE map_features SET name_en = $en$Kunya-Urgench$en$, description_en = $en$Capital of the Khwarazmshah state.$en$ WHERE id = 12 AND md5(name_uz) = '0d199ac1f64e870e1189f240a3c579f8';
UPDATE map_features SET name_en = $en$Kokand$en$, description_en = $en$Capital of the Khanate of Kokand (from 1709).$en$ WHERE id = 13 AND md5(name_uz) = '15b1e1cb74d1899c5389b7794e47120c';
UPDATE map_features SET name_en = $en$Nukus$en$, description_en = $en$Capital of the Republic of Karakalpakstan.$en$ WHERE id = 14 AND md5(name_uz) = '3b6f62909fac13c9ff0718c8f2ee5b30';
UPDATE map_features SET name_en = $en$Greater Khorezm$en$, description_en = $en$Ancient state in the lower Amu Darya; a region linked with the "Avesta."$en$ WHERE id = 15 AND md5(name_uz) = '060207a961367e5abdc053ef1a5baf75';
UPDATE map_features SET name_en = $en$Sogdiana$en$, description_en = $en$Union of city-states in the Zarafshan Valley, around Samarkand and Bukhara.$en$ WHERE id = 16 AND md5(name_uz) = 'a6f53e588d9de2ce9eb481c0c70a34dd';
UPDATE map_features SET name_en = $en$Bactria$en$, description_en = $en$Ancient region in the upper Amu Darya, with Balkh as its center.$en$ WHERE id = 17 AND md5(name_uz) = '3643bdca5fb70be03053021dce31e39c';
UPDATE map_features SET name_en = $en$Kushan Empire$en$, description_en = $en$Empire that united Central Asia and northern India in the 1st-3rd centuries AD.$en$ WHERE id = 18 AND md5(name_uz) = 'e17c353a7ff352f6386f827475685ffc';
UPDATE map_features SET name_en = $en$Campaign of Alexander the Great$en$, description_en = $en$In 329 BC, through Bactria to Marakanda (Samarkand) and the Syr Darya.$en$ WHERE id = 19 AND md5(name_uz) = 'f2c1ad04ba3933de987d7a8a2c0343c7';
UPDATE map_features SET name_en = $en$Samanid State$en$, description_en = $en$819-999: a state with Bukhara as its capital, the golden age of science in Transoxiana.$en$ WHERE id = 20 AND md5(name_uz) = 'aa1db66c5fda77498de4d69dd7e2c9aa';
UPDATE map_features SET name_en = $en$Great Silk Road$en$, description_en = $en$A trade route from Khorezm through Bukhara and Samarkand toward the Fergana Valley and China.$en$ WHERE id = 21 AND md5(name_uz) = '76a4d9876a58f3b3befb0fedbbf661a2';
UPDATE map_features SET name_en = $en$Amir Timur's Empire$en$, description_en = $en$Empire of the late 14th century; its capital was Samarkand.$en$ WHERE id = 22 AND md5(name_uz) = 'f69cf68b58166d37498b3ca411b26e3c';
UPDATE map_features SET name_en = $en$Southern Campaign (toward India)$en$, description_en = $en$From Samarkand south through Shakhrisabz and Termez: the route of the campaign of 1398-1399.$en$ WHERE id = 23 AND md5(name_uz) = '9cbc375af0fb4877b4a3413379f7ecf4';
UPDATE map_features SET name_en = $en$Western Campaign$en$, description_en = $en$From Samarkand west through Bukhara and Merv: the route toward the Battle of Ankara in 1402.$en$ WHERE id = 24 AND md5(name_uz) = 'd8c732b0b9a60c64f6969c4aa1a9e4f8';
UPDATE map_features SET name_en = $en$Emirate of Bukhara$en$, description_en = $en$A state covering the Zarafshan and Kashkadarya oases, with Bukhara as its capital.$en$ WHERE id = 25 AND md5(name_uz) = '9d2d25dbe8292c0964fdfbea0eca3725';
UPDATE map_features SET name_en = $en$Khanate of Khiva$en$, description_en = $en$A state in the Khorezm oasis, with Khiva as its capital.$en$ WHERE id = 26 AND md5(name_uz) = '37eadec1505d078141398b7172d49912';
UPDATE map_features SET name_en = $en$Khanate of Kokand$en$, description_en = $en$A state in the Fergana Valley, with Kokand as its capital.$en$ WHERE id = 27 AND md5(name_uz) = '7a5e4e6c9098b17eb159562af6d92989';
UPDATE map_features SET name_en = $en$Governor-Generalship of Turkestan$en$, description_en = $en$A colonial administrative region founded in 1867; Bukhara and Khiva remained vassal states.$en$ WHERE id = 28 AND md5(name_uz) = '12d59ef113d51a7b02f7460b74ec0d96';
UPDATE map_features SET name_en = $en$Uzbek SSR$en$, description_en = $en$A republic formed after the national-territorial delimitation of 1924.$en$ WHERE id = 29 AND md5(name_uz) = 'd480ffc13ad702f2a5b65aa377fd2dde';
UPDATE map_features SET name_en = $en$Republic of Uzbekistan$en$, description_en = $en$Independence was declared on August 31, 1991; 12 regions, the Republic of Karakalpakstan and Tashkent city.$en$ WHERE id = 30 AND md5(name_uz) = '2a1d1bbf9d89c234c419805485b750b0';
