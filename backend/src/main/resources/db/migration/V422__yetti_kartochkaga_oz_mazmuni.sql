-- 7 ta prod kartochkasida mavzu va qahramon o'ziniki, lekin fakt matni (va unga ergashgan tarjimalar) boshqa kartochkaniki edi:
-- eski migratsiya fact_uz ni lokal id bo'yicha yozgan. Bu yerda har biriga o'z mazmuni qaytariladi.
-- Faqat prod id si, mavzu va hozirgi fakt matni md5 i mos kelsa yangilanadi.

UPDATE fact_cards SET fact_uz = $t$«Adib us-soniy» (1907), «Yer yuzi» (1916–1917) va «O'zbekcha til saboqligi» (1925–1926) darsliklarini yaratganman.$t$, detail_uz = $t$«Adibi avval»dan keyin men yana bir necha darslik yozganman.

«Adib us-soniy» — o'qish kitobi, «Yer yuzi» — geografiya darsligi, «O'zbekcha til saboqligi» esa til qoidalari bo'yicha qo'llanma. Geografiya darsligi ayniqsa muhim edi: bolalar dunyo qanday tuzilganini, boshqa mamlakatlar va xalqlar borligini bilib olardi. Darsliklarni yozishda men ularni sinfda sinab ko'rar va kamchiliklarni tuzatardim — chunki o'zim ham dars berardim.$t$, question_uz = $t$Munavvarqori Abdurashidxonov yana qanday darsliklar yaratgan?$t$, topic_en = $t$My Other Textbooks$t$, question_en = $t$What other textbooks did Munavvar Qori Abdurashidkhonov create?$t$, fact_en = $t$I created the textbooks "Adib us-soniy" (1907), "Yer yuzi" (1916–1917) and "O'zbekcha til saboqligi" (1925–1926).$t$, detail_en = $t$After "Adibi avval" I wrote several more textbooks.

"Adib us-soniy" is a reading book, "Yer yuzi" is a geography textbook, and "O'zbekcha til saboqligi" is a guide to the rules of language. The geography textbook was especially important: children learned how the world is built and that other countries and peoples exist. When writing textbooks, I tried them out in the classroom and fixed their shortcomings, because I taught lessons myself too.$t$, topic_ru = $t$Мои другие учебники$t$, question_ru = $t$Какие ещё учебники создал Мунавваркари Абдурашидханов?$t$, fact_ru = $t$Я создал учебники «Адиб ус-сани» (1907), «Лик Земли» (1916–1917) и «Уроки узбекского языка» (1925–1926).$t$, detail_ru = $t$После «Адиби аввал» я написал ещё несколько учебников.

«Адиб ус-соний» — книга для чтения, «Ер юзи» («Лик земли») — учебник географии, а «Узбекча тил сабоклиги» — пособие по правилам языка. Учебник географии был особенно важен: дети узнавали, как устроен мир и что есть другие страны и народы. Составляя учебники, я испытывал их в классе и исправлял недостатки — ведь я и сам преподавал.$t$, source = $t$Ziyouz.com — «O'zbek ziyolilari»: Munavvar qori Abdurashidxonov (1878–1931)$t$, keywords = $t$["adib us-soniy", "yer yuzi", "til saboqligi", "darslik"]$t$::jsonb WHERE id = 190 AND md5(topic_uz) = '979848e391ee7e56174ff09522917a61' AND md5(fact_uz) = '47f86a0e14204916f4b5033f52c8579a';
UPDATE fact_cards SET fact_uz = $t$1804-yilda xattotlik va savod o'rgatishga oid «Savodi ta'lim» she'riy risolamni yozganman.$t$, detail_uz = $t$«Savodi ta'lim»ni 1804-yilda yozganman — bu ilk devonim bilan bir yilda yaratilgan asar.

Unda husnixat qoidalari bayon etilgan: qalamni qanday yo'nish va tutish, harflarning o'lchovi, siyoh va qog'oz tanlash. Asar she'riy shaklda yozilgan, chunki nazm yodlashni osonlashtiradi — o'quvchi qoidani vazn bilan birga eslab qoladi.

O'sha davrda bosmaxona yo'q edi va har bir kitob qo'lda ko'chirilardi. Shuning uchun chiroyli va aniq yozish oddiy ko'nikma emas, balki kasb hisoblangan. Men o'zim ham xattot bo'lganman va bu asarni amaliyotdan bilib yozganman.$t$, question_uz = $t$Munis Xorazmiyning savod o'rgatishga oid risolasi qanday nomlanadi?$t$, topic_en = $t$"Savodi Ta'lim"$t$, question_en = $t$What is Munis Khorezmi's treatise on teaching literacy called?$t$, fact_en = $t$In 1804 I wrote my poetic treatise on calligraphy and teaching literacy, "Savodi Ta'lim".$t$, detail_en = $t$I wrote "Savodi Ta'lim" in 1804 - a work created in the same year as my first divan.

It sets out the rules of fine handwriting: how to cut and hold the pen, the proportions of letters, the choice of ink and paper. The work is written in verse because poetry makes memorizing easier - the reader remembers the rule together with the meter.

At that time there was no printing press, and every book was copied by hand. So writing beautifully and precisely was not an ordinary skill but a profession. I was a calligrapher myself, and I wrote this work knowing it from practice.$t$, topic_ru = $t$«Саводи таълим»$t$, question_ru = $t$Как называется трактат Муниса Хорезми об обучении грамоте?$t$, fact_ru = $t$В 1804 году я написал стихотворный трактат «Саводи таълим» о каллиграфии и обучении грамоте.$t$, detail_ru = $t$«Саводи таълим» я написал в 1804 году — в один год с первым моим диваном.

В нём изложены правила чистописания: как чинить и держать калам, каковы соразмерности букв, как выбирать чернила и бумагу. Сочинение написано стихами, потому что стих облегчает заучивание — учащийся запоминает правило вместе с размером.

В ту пору типографий не было, и каждая книга переписывалась от руки. Потому писать красиво и точно было не простым навыком, а ремеслом. Я и сам был каллиграфом и написал это сочинение из своего опыта.$t$, source = $t$Ziyouz.com — «O'zbek mumtoz adabiyoti»: Shermuhammad Munis (1778–1829)$t$, keywords = $t$["savodi ta'lim", "xattotlik", "risola"]$t$::jsonb WHERE id = 357 AND md5(topic_uz) = '33957f3307189601df1e95c45bf81369' AND md5(fact_uz) = '5f89ebc1a4d005e5157139cd8025519f';
UPDATE fact_cards SET fact_uz = $t$Men 959-yilda vafot etganman, lekin kitobim yashashda davom etgan. Uning arab tilidagi asl nusxasi bizgacha yetib kelmagan. Vafotimdan keyin, 1128-yilda asli Quva shahridan bo'lgan Abu Nasr Ahmad al-Quboviy uni fors tiliga tarjima qilgan va qisqartirgan.$t$, detail_uz = $t$Tarjima kitobim yozilganidan qariyb ikki asr keyin qilingan.

Al-Quboviy uni nafaqat tarjima qilgan, balki qisqartirgan ham: ba'zi boblar tashlab ketilgan, ba'zi joylarga esa o'z davrining ma'lumotlari qo'shilgan.

Shuning uchun bugun o'qilayotgan matn mening yozganimning aynan o'zi emas. Matnshunoslarning ishi ham shundan iborat: qaysi qism asl, qaysi biri keyin qo'shilganini ajratish.$t$, question_uz = $t$Narshaxiyning kitobini kim fors tiliga tarjima qilgan?$t$, topic_en = $t$Translation into Persian$t$, question_en = $t$Who translated Narshakhi's book into Persian?$t$, fact_en = $t$I died in 959, but my book went on living. Its original Arabic text has not come down to us. After my death, in 1128, Abu Nasr Ahmad al-Qubavi, originally from the city of Kuva, translated it into Persian and abridged it.$t$, detail_en = $t$The translation was made nearly two centuries after my book was written.

Al-Qubavi not only translated it but also abridged it: some chapters were left out, and in some places information from his own time was added.

So the text read today is not exactly what I wrote. The work of textual scholars is just this: to tell which part is original and which was added later.$t$, topic_ru = $t$Перевод на персидский$t$, question_ru = $t$Кто перевёл книгу Наршахи на персидский язык?$t$, fact_ru = $t$Я скончался в 959 году, но книга моя продолжала жить. Её арабский подлинник до нас не дошёл. После моей смерти, в 1128 году, Абу Наср Ахмад аль-Кубави, родом из города Кува, перевёл её на персидский и сократил.$t$, detail_ru = $t$Перевод был сделан почти через два века после написания моей книги.

Аль-Кубави не только перевёл её, но и сократил: некоторые главы опущены, а в иных местах добавлены сведения его собственного времени.

Потому читаемый сегодня текст — не в точности то, что написал я. В том и состоит работа текстологов: отделить, какая часть подлинная, а какая добавлена позже.$t$, source = $t$Abu Bakr Narshaxiy, «Buxoro tarixi» (A. Rasulev tarjimasi, muharrir so'zboshisi, 1966) — Ziyouz.com kutubxonasi$t$, keywords = $t$["fors tili", "tarjima", "1128", "quboviy", "quva", "asl nusxa"]$t$::jsonb WHERE id = 414 AND md5(topic_uz) = '56c2391b0b51cb3962866c3ddbf84059' AND md5(fact_uz) = '6a49418f0d4ac39db06acc318b591611';
UPDATE fact_cards SET fact_uz = $t$«Xoqon» so'zi buyuk hukmdor, podsho degan ma'noni anglatadi.$t$, detail_uz = $t$«Xoqon» — turkiy davlatlardagi eng oliy unvon; undan pastda «yabg'u», «shad» va «tegin» kabi darajalar turgan.

Unvonlar tizimi davlat tuzilishini ko'rsatadi: xoqon butun davlatni boshqaradi, yabg'u alohida qanotni idora qiladi, tegin esa xoqon urug'idan bo'lgan shahzoda. Ukam Istami g'arbiy qanotni yabg'u sifatida boshqargan.

Bu tizim keyingi turkiy davlatlarda ham saqlanib qolgan va «xoqon» so'zi asrlar davomida oliy hukmdor ma'nosida ishlatilgan.$t$, question_uz = $t$«Xoqon» so'zi qanday ma'noni anglatadi?$t$, topic_en = $t$The Title of Khagan$t$, question_en = $t$What does the word "khagan" mean?$t$, fact_en = $t$The word "khagan" means a great ruler, a king.$t$, detail_en = $t$"Khagan" was the highest title in the Turkic states; below it stood ranks such as "yabgu," "shad" and "tegin."

The system of titles shows the structure of the state: the khagan rules the whole state, the yabgu governs a separate wing, and the tegin is a prince from the khagan's clan. My brother Istami ruled the western wing as yabgu.

This system survived in later Turkic states too, and the word "khagan" was used for centuries in the sense of supreme ruler.$t$, topic_ru = $t$Титул кагана$t$, question_ru = $t$Что означает слово «каган»?$t$, fact_ru = $t$Слово «каган» означает великий правитель, государь.$t$, detail_ru = $t$«Каган» — высший титул в тюркских государствах; ниже него стояли степени «ябгу», «шад» и «тегин».

Система званий показывает устройство державы: каган правит всем государством, ябгу ведает отдельным крылом, а тегин — царевич из ханского рода. Мой брат Истами управлял западным крылом как ябгу.

Эта система сохранилась и в последующих тюркских государствах, а слово «каган» веками употреблялось в значении верховного правителя.$t$, source = $t$«O'zbekiston tarixi» 7-sinf darsligi (A. Muhammadjonov, 2017)$t$, keywords = $t$["xoqon", "unvon", "ma'no"]$t$::jsonb WHERE id = 469 AND md5(topic_uz) = '084ecbb20d8d119f286b1ef9173d93aa' AND md5(fact_uz) = '4388432dd188eebd933c8f6ff7b25e81';
UPDATE fact_cards SET fact_uz = $t$Oltoy o'lkasi xoqonligimizning markazi qilib belgilangan.$t$, detail_uz = $t$Markazimiz Oltoy va O'tukan o'lkasi bo'lgan. O'tukan turkiylar uchun oddiy joy emas — u muqaddas markaz hisoblangan va keyingi bitiktoshlarda ham shunday tilga olinadi.

Markazni to'g'ri tanlash davlat uchun muhim: u yaylovlarga, savdo yo'llariga va temir konlariga yaqin bo'lishi kerak. Oltoy tog'lari aynan shunday joy edi.

Davlat kengaygach, uni bir markazdan boshqarish qiyinlashgan. Shuning uchun xoqonlik ikki qanotga bo'lingan: sharqiy qanotni men va vorislarim, g'arbiy qanotni ukam Istami boshqargan.$t$, question_uz = $t$Turk xoqonligining markazi qayer bo'lgan?$t$, topic_en = $t$Center of the State$t$, question_en = $t$Where was the center of the Turkic Khaganate?$t$, fact_en = $t$The Altai region was designated as the center of our khaganate.$t$, detail_en = $t$Our center was the Altai and Otuken region. For the Turks, Otuken was no ordinary place: it was regarded as a sacred center and is mentioned as such in later inscribed stones.

Choosing the center correctly is important for a state: it must be close to pastures, trade routes and iron mines. The Altai mountains were exactly such a place.

As the state expanded, it became hard to rule it from one center. For this reason the khaganate was divided into two wings: the eastern wing was ruled by me and my successors, and the western wing by my brother Istami.$t$, topic_ru = $t$Средоточие державы$t$, question_ru = $t$Где было средоточие Тюркского каганата?$t$, fact_ru = $t$Средоточием нашего каганата был определён Алтайский край.$t$, detail_ru = $t$Нашим средоточием были Алтай и край Отюкен. Отюкен для тюрок не простое место — он почитался священным средоточием, и в позднейших надписях на камнях о нём говорится так же.

Верно выбрать средоточие для государства важно: оно должно быть близко к пастбищам, торговым путям и железным рудникам. Алтайские горы были именно таким местом.

Когда держава расширилась, управлять ею из одного средоточия стало трудно. Потому каганат разделился на два крыла: восточным правили я и мои наследники, западным — мой брат Истами.$t$, source = $t$«O'zbekiston tarixi» 7-sinf darsligi (A. Muhammadjonov, 2017)$t$, keywords = $t$["oltoy", "markaz", "poytaxt"]$t$::jsonb WHERE id = 470 AND md5(topic_uz) = 'ff630fdf9379f3c318a46ef4b8ecb136' AND md5(fact_uz) = '768aff2662d11dfcbcda2bd24f86dca9';
UPDATE fact_cards SET fact_uz = $t$Turklarning g'arbga tomon yurishlariga Istami boshchilik qilgan; unga «Yabg'u xoqon» degan unvon berilgan.$t$, detail_uz = $t$Istami mening ukam edi. Bo'linish tasodifiy emas: davlat juda katta bo'lgani uchun uni bir joydan boshqarib bo'lmasdi.

Uning eng katta yutug'i — 563–567-yillarda eftallar davlatining tugatilishi. Shundan keyin Amudaryo Turk xoqonligi bilan Eron o'rtasidagi chegara bo'lib qolgan.

Istami mustaqil siyosat ham yuritgan: u Vizantiyaga elchilar yuborgan va ipak savdosi bo'yicha muzokara olib borgan. Ya'ni yabg'u shunchaki qo'mondon emas, o'z qanotining hukmdori edi.$t$, question_uz = $t$Turklarning g'arbga yurishlariga kim boshchilik qilgan?$t$, topic_en = $t$Istami and the Western Campaigns$t$, question_en = $t$Who led the Turks' campaigns to the west?$t$, fact_en = $t$Istami led the Turks' campaigns to the west; he was given the title "Yabgu Khagan."$t$, detail_en = $t$Istami was my brother. The division was no accident: the state was so large that it could not be ruled from one place.

His greatest achievement was the destruction of the Hephthalite state in 563-567. After that, the Amu Darya became the border between the Turkic Khaganate and Iran.

Istami also pursued an independent policy: he sent envoys to Byzantium and negotiated over the silk trade. In other words, the yabgu was not merely a commander but the ruler of his own wing.$t$, topic_ru = $t$Истеми и западные походы$t$, question_ru = $t$Кто возглавлял походы тюрок на запад?$t$, fact_ru = $t$Походы тюрок на запад возглавлял Истеми; ему был дан титул «ябгу-каган».$t$, detail_ru = $t$Истами был моим братом. Разделение не случайно: держава была так велика, что управлять ею из одного места было нельзя.

Его самое большое достижение — уничтожение державы эфталитов в 563–567 годах. После этого Амударья стала пределом между Тюркским каганатом и Ираном.

Истами вёл и самостоятельную политику: он посылал послов в Византию и вёл переговоры о шёлковой торговле. То есть ябгу был не просто военачальником, а правителем своего крыла.$t$, source = $t$«O'zbekiston tarixi» 7-sinf darsligi (A. Muhammadjonov, 2017)$t$, keywords = $t$["istami", "yabg'u xoqon", "g'arbiy yurishlar"]$t$::jsonb WHERE id = 472 AND md5(topic_uz) = 'e2d8054b2bd4287b9d9218958b977b69' AND md5(fact_uz) = 'aac29e81e7ccf9f609db39ff9b3d9869';
UPDATE fact_cards SET fact_uz = $t$1993-yilda «Cho'lponni anglash» asarimni yozdim — qatag'on yillarida taqiqlangan buyuk shoir Cho'lpon ijodini o'rganib, uni o'quvchilarga qaytadan tanitishga hissa qo'shganman.$t$, detail_uz = $t$Cho'lpon qatag'on yillarida yo'q qilingan va uning asarlari o'nlab yil davomida taqiqda turgan — ya'ni butun bir avlod uni o'qimasdan o'sgan.

Bunday shoirni qaytarish uchun ikki ish kerak bo'lgan: matnlarni topib nashrga tayyorlash va ularni tushuntirib berish. Ikkinchisi munaqqidning ishi.

Kitobning nomi ham ma'noli: «anglash» — ya'ni shunchaki o'qish emas, tushunish. Taqiqdan keyin qaytgan shoirni o'quvchi darhol tushunmaydi, unga yo'l ko'rsatish kerak.$t$, question_uz = $t$Ozod Sharafiddinov «Cho'lponni anglash» asarida nima qilgan?$t$, topic_en = $t$Understanding Cholpon$t$, question_en = $t$What did Ozod Sharafiddinov do in his work "Cholponni Anglash"?$t$, fact_en = $t$In 1993 I wrote my work "Cholponni Anglash" (Understanding Cholpon); by studying the work of the great poet Cholpon, who was banned in the years of repression, I contributed to reintroducing him to readers.$t$, detail_en = $t$Cholpon was destroyed in the years of repression and his works stayed banned for decades; in other words, an entire generation grew up without reading him.

Two tasks were needed to bring such a poet back: finding the texts and preparing them for publication, and explaining them. The second is the critic's work.

The book's title is meaningful too: "understanding" means not just reading but comprehending. A reader does not at once understand a poet who returns after a ban; he needs to be shown the way.$t$, topic_ru = $t$Постижение Чулпана$t$, question_ru = $t$Что сделал Озод Шарафиддинов в труде «Постижение Чулпана»?$t$, fact_ru = $t$В 1993 году я написал труд «Постижение Чулпана» — изучив творчество великого поэта Чулпана, запрещённого в годы репрессий, я внёс свой вклад в то, чтобы вновь представить его читателям.$t$, detail_ru = $t$Чулпан был уничтожен в годы репрессий, и его сочинения десятки лет были под запретом — то есть целое поколение выросло, не читая его.

Чтобы вернуть такого поэта, понадобились два дела: найти тексты и подготовить их к печати, а затем их растолковать. Второе — работа критика.

И название книги со смыслом: «постижение» — то есть не просто чтение, а понимание. Вернувшегося из-под запрета поэта читатель понимает не сразу, ему надо указать путь.$t$, source = $t$Ziyouz.com: «Ozod Sharafiddinov (1929-2005)» sahifasi (O'zbek ziyolilari bo'limi)$t$, keywords = $t$["cho'lpon", "1993", "qatag'on", "taqiq", "anglash"]$t$::jsonb WHERE id = 545 AND md5(topic_uz) = 'e746ecbc6873a9df12f61df235c9200d' AND md5(fact_uz) = 'f440c41a955a68ee8d0b5985833e9714';
