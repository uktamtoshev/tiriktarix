-- Fakt kartochkalarining inglizcha matni — 27-partiya.
--
-- OVOZ SAQLANADI: kartochkalar birinchi shaxsda («Men ...»), tarjimada ham shunday.
-- FAKT O'ZGARMAYDI: sana, ism, asar va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator md5(fact_uz) bo'yicha ham tekshiriladi — id boshqa
-- kartochkaga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Ustunni paneldan tahrirlash mumkin;
-- bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE fact_cards SET topic_en = $en$My Translation Work$en$, question_en = $en$Which famous works did Ogahiy translate from Persian into Uzbek?$en$, fact_en = $en$I translated nearly twenty works from Persian into Uzbek. Among them are Sa'di's “Gulistan” and Kaykavus's “Qabusnama.”$en$, detail_en = $en$Among my translations are Sa'di's “Gulistan,” Kaykavus's “Qabusnama,” Jami's “Yusuf and Zulaykha,” and Nizami's “Haft Paykar.”

If you look at the list, the choice is not random: it includes books on ethics, great epic poems, and historical works. I tried to open not just one direction to the reader, but a whole library.

Translation takes no less effort than writing an original work: you must find the right word for every term, keep the meter, and not distort the meaning. These works were later printed by lithograph in the time of my pupil Feruz and became widely spread.$en$ WHERE id = 1752 AND md5(fact_uz) = 'e237fa7fb1b9455a5c485ae60dc4c04c';
UPDATE fact_cards SET topic_en = $en$The Meaning of My Pen Name$en$, question_en = $en$What does the pen name Ogahiy mean?$en$, fact_en = $en$My pen name “Ogahiy” comes from the word “ogoh,” which means “aware, a clever person.”$en$, detail_en = $en$Khorezm poets had a strong habit of choosing meaningful pen names: my uncle took “Munis,” meaning a close friend; my pupil took “Feruz,” meaning fortunate; my contemporaries took “Komil,” meaning accomplished, and “Tabibiy,” meaning healer.

“Ogahiy” comes from the word “ogoh” and means aware, perceptive, and awake. This is a fitting description for a poet: his work is to notice and record what is around him.

In classical poetry the pen name was placed in the last couplet of a ghazal, so the poet signed his poem in this way.$en$ WHERE id = 1753 AND md5(fact_uz) = 'ba9862a5125ee0e6ca772434ecd59d89';
UPDATE fact_cards SET topic_en = $en$My Poems in Two Languages$en$, question_en = $en$In which languages did Ogahiy write poems?$en$, fact_en = $en$My divan contains poems in Uzbek and also poems I wrote in Persian. I composed freely in both languages.$en$, detail_en = $en$My divan contains my Uzbek poems together with my Persian poems, as I composed freely in both languages.

This was the custom of the Khorezm literary school: Persian was regarded as the language of learning and classical poetry, while Turkic was the language of the people and of the tradition of Navoi.

But I did my main work, translation, in one direction only: from Persian into Turkic. This is because the aim was to open books to those who did not know Persian, not to those who did.$en$ WHERE id = 1754 AND md5(fact_uz) = 'ba64d0cf7a8e884f8edca87db913dae5';
UPDATE fact_cards SET topic_en = $en$My Pupil Feruz$en$, question_en = $en$Which Khiva khan considered Ogahiy his teacher?$en$, fact_en = $en$The Khan of Khiva, Muhammad Rahimkhan II, regarded me as his teacher. He was a khan and poet who wrote poems under the pen name “Feruz.”$en$, detail_en = $en$Muhammad Rahimkhan II (1845–1910) ascended the throne of Khiva in 1864. That is, he became khan ten years before my death, and I taught him in his youth.

I taught him poetry, the aruz meter, and the history of literature. He wrote under the pen name “Feruz” and compiled a divan.

Thanks to his patronage, a lithograph press was opened in Khiva in 1874, and our works began to be printed, both Munis's divan and my translations. In this way the pupil continued his teachers' work.$en$ WHERE id = 1755 AND md5(fact_uz) = '9deac308bd4b87f520dac84ca2bed40e';
UPDATE fact_cards SET topic_en = $en$My Ghazals in Songs$en$, question_en = $en$How are Ogahiy's ghazals performed today?$en$, fact_en = $en$Melodies have been set to my ghazals: singers have been performing them in the Khorezm maqom modes.$en$, detail_en = $en$The Khorezm maqoms are a local cycle of classical music; their texts are often taken from the ghazals of Navoi, Munis, Ogahiy, and Feruz.

This is no coincidence: because a ghazal is written in the aruz meter, its syllables are measured and it fits a melody easily. A poet hears the tune while he writes.

In the time of my pupil Feruz, the Khorezm maqoms were written down in musical notation for the first time. Thanks to this, those melodies, and with them my ghazals, have survived to this day.$en$ WHERE id = 1756 AND md5(fact_uz) = '0cdcfe0051cd488d230da83d4ff8fcfa';
UPDATE fact_cards SET topic_en = $en$The Theme of Justice$en$, question_en = $en$What ideas did Ogahiy promote in his poems?$en$, fact_en = $en$In my poems I praised justice and fairness, and I felt for the troubles of the ordinary working people.$en$, detail_en = $en$This theme came to me not from books but from work. As a mirab, I settled disputes over water distribution every day and saw with my own eyes whose rights were being taken away.

In my poems I wrote about the condition of the poor, the value of labor, and the responsibility of the ruler. In my historical works too, the years of famine and the burden of taxes are openly recorded.

Writing like this was not easy for a court historian. But I knew that if I hid the truth about events, the book would lose its value.$en$ WHERE id = 1757 AND md5(fact_uz) = '09b6c02f158e3983506b88f69ddb9b15';
UPDATE fact_cards SET topic_en = $en$The Schools I Attended$en$, question_en = $en$In which city besides Tashkent did Oybek study?$en$, fact_en = $en$I studied economics in Tashkent and in Leningrad. Later I also taught students at a university.$en$, detail_en = $en$Economics is an unusual choice for a writer. But it gave me something else: a systematic view of how society is built and why people live as they do.

Studying in Leningrad changed my surroundings: studying in another city and another school always broadens one's horizons.

Later I myself taught at a university. Being a writer and a teacher complement each other: to explain something to a student, you must form your thoughts clearly.$en$ WHERE id = 1758 AND md5(fact_uz) = '8592fd69bf53e2f22d45ff766b69e0eb';
UPDATE fact_cards SET topic_en = $en$My Wife$en$, question_en = $en$What is the title of the book that Oybek's wife, Zarifa Saidnosirova, wrote about him?$en$, fact_en = $en$My wife, Zarifa Saidnosirova, was a chemist and scientist. She wrote a memoir about me called “My Oybek.”$en$, detail_en = $en$In our family, literature and exact science stood side by side: my wife was a chemist and scientist.

Her memoir “My Oybek” is the closest source written about me: it contains details of daily life, work routine, and family. Only someone who was by my side could write such a book.

A writer's biography is put together from two sources: official documents and the memories of his loved ones. Without the second, a person turns into a dry list of dates.$en$ WHERE id = 1759 AND md5(fact_uz) = '351ac196de021b00f7a860acb7b324a2';
UPDATE fact_cards SET topic_en = $en$My State Prize$en$, question_en = $en$For which work did Oybek receive the State Prize in 1946?$en$, fact_en = $en$I received the State Prize in 1946 for my novel “Navoi.”$en$, detail_en = $en$The prize was awarded two years after the novel came out. This is normal: a work must first reach readers and be evaluated.

Such a prize is given not for general service but for a specific work. That is, this was the judgment of the novel “Navoi.”

In those years I was already an academician and worked in the Writers' Union. But for a writer the main result is not a title, but that the book stays in readers' hands.$en$ WHERE id = 1760 AND md5(fact_uz) = 'a8759f7a52fa3105e376f4f412d12a4a';
UPDATE fact_cards SET topic_en = $en$My Poem About Navoi$en$, question_en = $en$Besides the novel “Navoi,” what other work did Oybek write about Alisher Navoi?$en$, fact_en = $en$Before my novel “Navoi,” I also wrote a poem titled “Navoi” about the great poet. The figure of Alisher Navoi was one of the main themes of my work.$en$, detail_en = $en$A dostan is a large-scale poetic work. That is, I worked on one subject first in verse and then in prose.

This is rare, and it shows how important the subject was to me: the poem was not enough, and the material demanded a novel.

Navoi's attitude to his native language, his patronage of artists, and his place in affairs of state were the themes closest to me. That is why his figure became one of the main themes of my work.$en$ WHERE id = 1761 AND md5(fact_uz) = 'cfa5850eaf35494c7469d7b57dc9159f';
UPDATE fact_cards SET topic_en = $en$My Work in the Writers' Union$en$, question_en = $en$Which creative organization did Oybek head?$en$, fact_en = $en$In the years after the war, I headed the Writers' Union of Uzbekistan.$en$, detail_en = $en$The Union brings writers together, organizes publishing, and supports young authors.

The years after the war were the hardest time for this work: many writers had not returned from the front, and publishing had to be set up again from scratch.

Leadership leaves no time for creative work, which is a familiar situation in our literature. It was the same in the next generation: both Abdulla Oripov and Erkin Vohidov led literary organizations.$en$ WHERE id = 1762 AND md5(fact_uz) = 'cb26bfb22978fa7224b4ec7464baf0ac';
UPDATE fact_cards SET topic_en = $en$My House Museum$en$, question_en = $en$In which city is the Oybek House Museum located?$en$, fact_en = $en$In Tashkent, the house where I lived now houses the Oybek House Museum. My manuscripts and personal belongings are kept there.$en$, detail_en = $en$My manuscripts, library, desk, and personal belongings are kept in the house museum.

A manuscript has special value for a writer: it shows deleted sentences, changed titles, and notes in the margins. That is, it shows not a finished book but how a book was created.

Such a museum is not just an exhibition but also a research center: textual scholars work on the manuscripts there.$en$ WHERE id = 1763 AND md5(fact_uz) = '9df127ddceacab1e0f0c0913b9d97ba6';
UPDATE fact_cards SET topic_en = $en$Places Named After Me$en$, question_en = $en$Which Tashkent metro station is named after Oybek?$en$, fact_en = $en$One of the stations of the Tashkent metro and several streets are named after me.$en$, detail_en = $en$Naming a metro station is a special honor: such a name is repeated by thousands of people every day.

In addition, streets, libraries, and schools bear my name, and my house in Tashkent works as a museum.

My works are studied in school and university programs. For a writer, this is the most reliable kind of continuity: the book stays in readers' hands.$en$ WHERE id = 1764 AND md5(fact_uz) = 'd466d2271a0f2d42be2746cde7538cb0';
UPDATE fact_cards SET topic_en = $en$My Profession as a Critic$en$, question_en = $en$What was Ozod Sharafiddinov's main profession?$en$, fact_en = $en$My profession is literary critic, a munaqqid. I studied the works of writers and poets and wrote articles and books about them.$en$, detail_en = $en$A critic's job is not to praise or to criticize, but to explain a work and determine its place.

This requires two things: broad knowledge and objectivity. A critic must show the true quality of a work, not his own taste.

This profession stands between the writer and the reader. A good article opens a work to the reader, who then begins to read the book differently.$en$ WHERE id = 1765 AND md5(fact_uz) = 'a14e8fdc9265fec22c04e2cf1111c600';
UPDATE fact_cards SET topic_en = $en$Poetry, My Main Subject$en$, question_en = $en$What did Ozod Sharafiddinov study most in his scholarly work?$en$, fact_en = $en$In my scholarly work I mostly studied modern Uzbek poetry. I wrote many articles about what a good poem should be like.$en$, detail_en = $en$There is a reason I chose poetry: a poem is the most delicate genre in literature, and every word in it counts.

That is why analyzing a poem is hard: it has no plot, and it cannot be retold. A critic must be able to see meter, image, tone, and word choice.

The question “what should a good poem be like” was my main subject. It cannot be answered once and for all, as every generation looks for its own answer to it.$en$ WHERE id = 1766 AND md5(fact_uz) = '3f1e5f7315468e3b85e724dcdf130abc';
UPDATE fact_cards SET topic_en = $en$My Support for Young Poets$en$, question_en = $en$Which young poets did Ozod Sharafiddinov support?$en$, fact_en = $en$I wrote warm articles about the work of young poets such as Erkin Vohidov and Abdulla Oripov, and helped them become known to the people.$en$, detail_en = $en$For a young poet, the first serious article matters no less than a book: it brings the poet into the literary process.

Both Erkin Vohidov and Abdulla Oripov later received the title “Hero of Uzbekistan” and became poets of the people. But at the beginning of each poet's career stands the person who noticed him first.

For a critic this is the hardest task: you must see the future of a young author in his first poems. It is easy to make a mistake here.$en$ WHERE id = 1767 AND md5(fact_uz) = 'f357520102551db21ab4f746e5a509d9';
UPDATE fact_cards SET topic_en = $en$My Collections of Articles$en$, question_en = $en$In which books of Ozod Sharafiddinov are his literary-critical articles collected?$en$, fact_en = $en$My articles about literature are collected in books such as “Literary Sketches” and “Talent Is the People's Treasure.”$en$, detail_en = $en$Collecting articles into a book is necessary work for a critic: an article printed in a magazine is forgotten within a season, while one in a book remains.

The titles of the books show my outlook: “Talent Is the People's Treasure” means that talent is not personal but belongs to the whole people.

Such collections have another benefit: they show how a critic's views changed over the years. This is also part of the history of the literary process.$en$ WHERE id = 1768 AND md5(fact_uz) = 'bb693c29db2a540944826511d7785f21';
UPDATE fact_cards SET topic_en = $en$“The Hardship of Understanding Creative Work”$en$, question_en = $en$What was the title of the book Ozod Sharafiddinov published in the last years of his life?$en$, fact_en = $en$In the last years of my life, I published a large book called “The Hardship of Understanding Creative Work.” It includes my best articles and essays.$en$, detail_en = $en$The title of the book expresses the essence of my profession: understanding creative work is not easy, and it is hard labor.

Along with articles, it also includes essays. An essay is a work in free form, in which the author states his thoughts openly, without a strict scholarly mold.

Such a final book is like the end of a life: you choose the works you consider best yourself. This choice itself also says a lot about the author.$en$ WHERE id = 1769 AND md5(fact_uz) = '8063a98f57ec1121480697db1194f974';
UPDATE fact_cards SET topic_en = $en$My Translation of “The Alchemist”$en$, question_en = $en$Which famous work of world literature did Ozod Sharafiddinov translate into Uzbek?$en$, fact_en = $en$I translated the famous work “The Alchemist” by the Brazilian writer Paulo Coelho into Uzbek.$en$, detail_en = $en$“The Alchemist” is one of the most widely read books in modern world literature; it is a philosophical tale written in simple language.

Translating such a work is deceptively hard: the text looks simple, but the tone and the layers of meaning must be preserved.

My choice also has meaning: I translated both a classic (Tolstoy) and modern literature. For a critic this is natural, as he sees literature as a whole.$en$ WHERE id = 1770 AND md5(fact_uz) = 'a792f29af350ce77e12752eb12b818fa';
UPDATE fact_cards SET topic_en = $en$My Fortitude$en$, question_en = $en$Did Ozod Sharafiddinov continue working when he fell seriously ill?$en$, fact_en = $en$At the end of my life I fell seriously ill, but I did not stop my work. Even sitting in a wheelchair, I ran a magazine and worked on translations and articles.$en$, detail_en = $en$In the last years of my life a serious illness limited my movement, but it did not limit my work.

Even sitting in a wheelchair, I ran the magazine “World Literature,” translated, and wrote articles. It was in this period that my book “The Hardship of Understanding Creative Work” was published.

Mental work has one advantage: it depends less on the condition of the body. As long as you can hold a pen or dictate a thought, the work goes on.$en$ WHERE id = 1771 AND md5(fact_uz) = '45d85d57f5e62bc143b1ed99b2e44c98';
UPDATE fact_cards SET topic_en = $en$Clavijo's Testimony$en$, question_en = $en$Which Spanish ambassador saw Bibikhanym (Saray Mulk Khanum) at palace banquets in Samarkand in 1404 and recorded it in his diary?$en$, fact_en = $en$In 1404, the Spanish ambassador Ruy Gonzalez de Clavijo came to Samarkand. He saw me at the palace banquets and wrote about me with respect in his diary.$en$, detail_en = $en$Clavijo was an ambassador of the King of Spain; he made a long journey to Samarkand and stayed here for several months.

His diary is a unique document for our history: it describes the palace order, banquets, clothing, and the look of the city through the eyes of a foreigner.

The value of such a source is that the author was not used to the local customs. A detail that a local person pays no attention to amazes a foreigner, and he writes it down.$en$ WHERE id = 1772 AND md5(fact_uz) = '3ad7baf32bddec2324e2369f16b5e923';
UPDATE fact_cards SET topic_en = $en$Palace Banquets$en$, question_en = $en$What place did Bibikhanym (Saray Mulk Khanum) hold among the queens at palace banquets?$en$, fact_en = $en$At the great celebrations and banquets held in the gardens of Samarkand, the highest place among the queens belonged to me, because I was the senior lady of the palace.$en$, detail_en = $en$The seating order at a banquet was not a simple custom at the palace: it showed everyone what each person's rank was.

Ambassadors also took part in such ceremonies. That is, the banquet was also a political tool: the guest saw the wealth and order of the empire with his own eyes.

Clavijo's diary describes exactly such banquets in detail, and my place is noted there too.$en$ WHERE id = 1773 AND md5(fact_uz) = '92b37e04a6fe5bb2b734ceb0484d3c30';
UPDATE fact_cards SET topic_en = $en$The Capital Samarkand$en$, question_en = $en$In which city did Bibikhanym (Saray Mulk Khanum) spend most of her life?$en$, fact_en = $en$Amir Timur chose Samarkand as the capital of the empire. I spent most of my life in this beautiful city.$en$, detail_en = $en$Once Samarkand was chosen as the capital, the city changed completely: mosques, madrasas, markets, and gardens were built here.

Craftsmen were brought from different lands for the construction, and in this way a distinctive architectural style took shape in the city.

The history of the city is much older: in ancient times Samarkand was called Maracanda and was already a major city in the time of Alexander. That is, Amir Timur did not build on an empty place, but in an ancient center.$en$ WHERE id = 1774 AND md5(fact_uz) = '8bfd44423173920bb5dcbc4acce1f4f7';
UPDATE fact_cards SET topic_en = $en$My Mausoleum$en$, question_en = $en$Where is the mausoleum of Bibikhanym located?$en$, fact_en = $en$In Samarkand, a mausoleum was built for me opposite the Bibikhanym Mosque. It is still visited today under the name “Bibikhanym Mausoleum.”$en$, detail_en = $en$The mausoleum stands opposite the mosque, so both buildings form a single complex.

This arrangement was typical of the architecture of that time: a mosque, a madrasa, and a mausoleum were often built together and formed one square.

Today this place is considered a site of pilgrimage. Although more than six centuries have passed, people keep coming here.$en$ WHERE id = 1775 AND md5(fact_uz) = '040d3e6cdf90dd0b5a897bf83661fe16';
UPDATE fact_cards SET topic_en = $en$On the World Heritage List$en$, question_en = $en$When was the city of Samarkand, where Bibikhanym's monuments are located, added to the UNESCO World Heritage List?$en$, fact_en = $en$I died in 1408. Many centuries after my death, in 2001, Samarkand, the city where I lived and had monuments built, was added to the UNESCO World Heritage List. The Bibikhanym monuments are also part of this heritage. Imagine how happy I would be to hear this!$en$, detail_en = $en$Being added to the UNESCO list also places an international obligation to preserve the monument: a building is not merely repaired, its original appearance must be preserved.

Samarkand was listed as a whole city. That is, not a single building but the historic center itself is protected.

The Bibikhanym complex is part of this heritage. A building constructed six centuries ago has today become a monument recognized by the whole world.$en$ WHERE id = 1776 AND md5(fact_uz) = '3e5e5d0445002f6cebee06817f7ef6e7';
UPDATE fact_cards SET topic_en = $en$My Grandson Ulugbek$en$, question_en = $en$Which of the grandchildren raised by Bibikhanym (Saray Mulk Khanum) grew up to be a great scholar?$en$, fact_en = $en$One of the grandchildren I raised was Mirzo Ulugbek. He later grew into a great scholar and had the famous observatory built in Samarkand.$en$, detail_en = $en$Ulugbek was not only a ruler but also a scholar: he had an observatory built in Samarkand and gathered around him the best scholars of his time.

In his circle worked Ghiyasuddin Kashi, Qadizada Rumi, and Ali Qushchi; together they compiled a table of the stars.

His childhood education set his path. Giving knowledge to a grandchild is the longest-term investment: the result shows only decades later.$en$ WHERE id = 1777 AND md5(fact_uz) = '9dcbf1192c50daede8e191de191bb137';
UPDATE fact_cards SET topic_en = $en$Legends About Me$en$, question_en = $en$What is widespread among the people in connection with Bibikhanym's name and mosque?$en$, fact_en = $en$Among the people, many legends have been told about me and the building of my mosque. Historians, however, remember me first of all as a wise and respected queen of the palace.$en$, detail_en = $en$Legend and history are two different things and must be told apart: a legend tells an event in an interesting way, while history is confirmed by evidence.

Most of the legends about me are connected with the construction of the mosque. They belong to folk oral tradition and are not considered historical documents.

Historians rely on other sources: Clavijo's diary, writings of that time, and the buildings that were erected. They show me as a wise and respected queen of the palace.$en$ WHERE id = 1778 AND md5(fact_uz) = 'd8abb72bcba066c64ccbca3c4123b92a';
UPDATE fact_cards SET topic_en = $en$The Achaemenid Empire$en$, question_en = $en$Of which empire was Darius I, against whom Shirak stood up, the ruler?$en$, fact_en = $en$Darius I, who marched an army into my land, was the king of the Achaemenid Empire. At that time this empire was a vast state stretching from Egypt to the Indus River.$en$, detail_en = $en$From Egypt to the Indus: for that time, this distance covered almost the entire known world.

Governing such an empire required roads, a courier service, and a system of provincial governors; the Achaemenids had all of these.

But the northern steppe did not fit into this system. A nomadic people is hard to subdue: it has no cities and no capital, so there is no center to seize.$en$ WHERE id = 1779 AND md5(fact_uz) = 'c3f3c79f02937e6cafe97d431064cf7c';
UPDATE fact_cards SET topic_en = $en$The Saka Tribes$en$, question_en = $en$What tribes of the Saka people, to which Shirak belonged, are known in history?$en$, fact_en = $en$My people were divided into several tribes: the Saka Tigraxauda, who wore pointed hats, the Saka Haumavarga, and the Saka who lived beyond the river are recorded in history.$en$, detail_en = $en$The three names refer to three groups, which differed from one another in location and clothing.

These names have reached us from Persian sources: the empire recorded the peoples neighboring it and gave each of them a separate name.

That is, “the Sakas” are not a single tribe but a group of related tribes. When the danger of invasion appeared, they united; in peacetime, each lived its own life.$en$ WHERE id = 1780 AND md5(fact_uz) = 'bb813d829d41a91db689d734eaae2fd8';
UPDATE fact_cards SET topic_en = $en$The Lands We Lived In$en$, question_en = $en$In which regions did the Sakas, Shirak's people, live?$en$, fact_en = $en$The Sakas lived in the wide steppes along the Syr Darya, around the Aral Sea, and in the foothills.$en$, detail_en = $en$The banks of the Syr Darya, the area around the Aral, and the foothills are three different environments, and they complement one another.

Nomadic herding relies on exactly this: in summer people go up to mountain pastures, and in winter they come down to the riverbank. The herds find grass all year round.

These lands also protected us. For an invader, finding the enemy in such a vast and empty land was a problem in itself.$en$ WHERE id = 1781 AND md5(fact_uz) = '685d87c26fe6cdf45e1f4eb47d3610b9';
UPDATE fact_cards SET topic_en = $en$Horsemanship$en$, question_en = $en$As what kind of warriors were the Sakas, Shirak's people, famous?$en$, fact_en = $en$My people learned to ride horses from childhood. The Sakas became famous as skilled horsemen and sharp archers.$en$, detail_en = $en$For a nomad, the horse is not just a mount: without it one can neither herd livestock nor cover long distances.

That is why a child learned to ride from an early age. Shooting a bow while standing on a horse is a special skill, and it requires years of practice.

It was this skill that made the Saka and Massagetae armies strong: a mounted archer could strike from a distance and retreat without coming close.$en$ WHERE id = 1782 AND md5(fact_uz) = '32c8416b1284f0cf69bcf477d2df2005';
UPDATE fact_cards SET topic_en = $en$What Herodotus Wrote$en$, question_en = $en$Which ancient Greek historian also left information about the Sakas, Shirak's people?$en$, fact_en = $en$The ancient Greek historian Herodotus also wrote about the Sakas: he described my people as brave and warlike.$en$, detail_en = $en$Herodotus is also the author who wrote about Tomyris, queen of the Massagetae, so a single book contains information about two peoples of our land.

His description calls for caution: he did not see us with his own eyes and wrote for a Greek reader.

Even so, what he wrote is valuable. There is almost no other source: the ancient steppe peoples did not write their own history, and relied on oral memory.$en$ WHERE id = 1783 AND md5(fact_uz) = '4093ac57f13b38441ec344d8c398c630';
UPDATE fact_cards SET topic_en = $en$My Place in Textbooks$en$, question_en = $en$Where is the legend of Shirak's courage studied today?$en$, fact_en = $en$Today the legend about my courage is studied in the history textbooks of Uzbekistan's schools.$en$, detail_en = $en$My story is included in the textbook precisely as a legend; the text says this openly.

This is the right approach: a child should be told not only the event but also where the information comes from. In this way he learns to tell evidence from legend.

The legend has a place in the textbook for another reason: it is a story about a person's choice, and such a story is understandable in any era.$en$ WHERE id = 1784 AND md5(fact_uz) = '8fdb4a1f5a9d735658d386c246bc8db6';
UPDATE fact_cards SET topic_en = $en$My Memory$en$, question_en = $en$Shirak's name is remembered today as a symbol of what?$en$, fact_en = $en$Even after thousands of years, my name has not been forgotten. In our land the name Shirak has become a symbol of loyalty to the homeland and self-sacrifice.$en$, detail_en = $en$To survive for thousands of years, a legend must be simple and strong. Mine is like that: one shepherd, one lie, and a seven-day journey.

My name is used today as a symbol of loyalty and self-sacrifice: it appears in school textbooks and in literature.

The interesting thing is that there is no document about me at all, no grave, no inscription, no coin. Only the story remains. Sometimes the story itself turns out to be the most lasting monument.$en$ WHERE id = 1785 AND md5(fact_uz) = 'd4196eedd4c423e320e219367604e7f3';
