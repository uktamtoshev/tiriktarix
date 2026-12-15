-- Fakt kartochkalarining inglizcha matni — 11-partiya.
--
-- OVOZ SAQLANADI: kartochkalar birinchi shaxsda («Men ...»), tarjimada ham shunday.
-- FAKT O'ZGARMAYDI: sana, ism, asar va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator md5(fact_uz) bo'yicha ham tekshiriladi — id boshqa
-- kartochkaga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Ustunni paneldan tahrirlash mumkin;
-- bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE fact_cards SET topic_en = $en$My Divan$en$, question_en = $en$How many poems are collected in Nodira's divan?$en$, fact_en = $en$My divan collects 180 poems written under the pen name "Nodira": 136 in Uzbek and 44 in Tajik.$en$, detail_en = $en$Altogether, my poems make up nearly ten thousand lines - that is counting everything written under all my pen names.

The ones written under the pen name "Nodira" are gathered in a divan: 136 in Uzbek and 44 in Persian-Tajik. Under the pen name "Maknuna" there are 333 ghazals.

Compiling a divan is a serious step for a poet: scattered poems are lost, while those included in a divan are copied and preserved. Thanks to this very practice, my poems have reached us.$en$ WHERE id = 390 AND md5(fact_uz) = '62ac4dd9375bbd7c8d892bc068ba8901';
UPDATE fact_cards SET topic_en = $en$Patronage of Women Poets$en$, question_en = $en$How did Nodira treat women poets at her court?$en$, fact_en = $en$At my court I encouraged women poets to write new works.$en$, detail_en = $en$Among the circle of women poets at my court were creators such as Uvaysi and Mahzuna.

What did patronage mean in practice? A woman poet was given a place at court, support and time; her poems are copied by calligraphers; poetry gatherings were organized, where the women poets wrote ghazals in reply to one another.

Without such conditions, a woman writer's poems would have stayed inside the home. The Kokand school of women poets took shape precisely thanks to this support.$en$ WHERE id = 391 AND md5(fact_uz) = '6473042818784d3b46df5851908be0c9';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$In what circumstances did Nodira die?$en$, fact_en = $en$In 1842, when the Emir of Bukhara, Nasrullo, invaded Kokand, I died together with my children.$en$, detail_en = $en$When the Emir of Bukhara, Nasrullo, seized Kokand, I was executed together with my son and my close ones.

This attack was one of the hardest events in the history of the Kokand Khanate: the city was plundered and the circle of the court was scattered. My teacher Uvaysi also left Kokand that same year and returned to her native city, Margilan.

But my poems survived - because the manuscripts had been copied and spread, they could not be destroyed in a single blow. Today my ghazals are taught in textbooks.$en$ WHERE id = 392 AND md5(fact_uz) = 'be96cffb64451ebb9992b65b8a8ef2c8';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$What is Uvaysi's real name and where was she born?$en$, fact_en = $en$I was born in Margilan in 1779. My real name is Jahon.$en$, detail_en = $en$I was born in Margilan, in a craftsman's family; my real name is Jahon, which is why I am also called Jahon Otin.

Margilan is one of the oldest cities of the Fergana Valley, a center of silk-making and crafts. I spent both the beginning and the end of my life in this city.

My year of birth is sometimes given as 1779 and sometimes as 1781 in the sources. This was usual for that time: births were not officially recorded, and the date was later restored indirectly.$en$ WHERE id = 393 AND md5(fact_uz) = '1f824a4a563db111eda3bbd29472d180';
UPDATE fact_cards SET topic_en = $en$My Teacher$en$, question_en = $en$From whom did Uvaysi learn the art of poetry?$en$, fact_en = $en$I learned the art of poetry from my brother, Oxunjon Hafiz.$en$, detail_en = $en$My brother Oxunjon was a hafiz - that is, a person who knew the Quran by heart and recited it melodically; he also knew poetry thoroughly.

He taught me the aruz meter, the rules of rhyme and the works of the classical poets. At that time, it was possible for a girl to gain such knowledge only within the family - there were no formal schools for girls.

The whole atmosphere of our family was like this: my father, Siddiq, was passionate about poetry, and my mother, Chinnibibi, was an otin who taught girls.$en$ WHERE id = 394 AND md5(fact_uz) = 'ab766a96ad8b5542c81b091d49c6c8b6';
UPDATE fact_cards SET topic_en = $en$My Work as a Schoolteacher$en$, question_en = $en$What did Uvaysi do in the field of education?$en$, fact_en = $en$After learning to read and write in the family, I worked first as a khalfa and then as a schoolteacher alongside my mother.$en$, detail_en = $en$A khalfa is an otin's assistant, that is, someone who conducts exercises with a small group. I first carried out this duty, and then moved on to full-fledged teaching alongside my mother.

My mother Chinnibibi was an otin, and the school was held in our house. The girls were taught literacy, reading and writing, classical poetry and rules of ethics.

At that time in Turkestan there was no state school for girls. Knowledge was given only through such home schools, and it passed from mother to daughter, from otin to pupil.$en$ WHERE id = 395 AND md5(fact_uz) = '1d87771b63c11f808c5f8a3e8d614254';
UPDATE fact_cards SET topic_en = $en$My Teaching at Court$en$, question_en = $en$Whom did Uvaysi teach at the Kokand court?$en$, fact_en = $en$At the Kokand court I taught poetry to Nodira and other women.$en$, detail_en = $en$I was invited to the court by Nodira (1792-1842) - she was the wife of Umarkhan, the khan of Kokand, and a poet herself. She was thirteen years younger than me.

At court I taught her and other women poetry: the aruz meter, rhyme, the works of the classical poets. At the same time I kept writing myself.

For a woman from an ordinary craftsman's family to become a teacher at court was a case where knowledge prevailed over birth. Nodira invited me not for my rank, but for my poetry.$en$ WHERE id = 396 AND md5(fact_uz) = 'ccabafedf180150cb7126fd0b7676800';
UPDATE fact_cards SET topic_en = $en$My Chistons$en$, question_en = $en$What kind of poetic riddles did Uvaysi write?$en$, fact_en = $en$I wrote poetic riddles - chistons. My famous chiston is: "What dome is it: no sign of a door or a window."$en$, detail_en = $en$A chiston is a riddle in the form of a poem: the name of the thing is not given, only its features are described, and the reader finds the answer on their own.

This genre demands careful observation from the poet: a thing must be described so that the answer both stays hidden and can be found. My chistons were included in my divan - this is a distinctive feature of my work.

Today my chistons are included in school textbooks. They show children that a poem and a riddle can exist in one place.$en$ WHERE id = 397 AND md5(fact_uz) = '43ff765aada4ed8aec81d0fa7eec5248';
UPDATE fact_cards SET topic_en = $en$My Work$en$, question_en = $en$How many ghazals did Uvaysi write?$en$, fact_en = $en$I wrote 269 ghazals, 29 muxammases, 55 musaddases and three dastans.$en$, detail_en = $en$These numbers show the scale of my work. The ghazal is the main genre of classical poetry; the muxammas is written with a five-line stanza, and the musaddas with a six-line one.

Such a volume is the result of a lifetime of steady labor. I taught at court and at the same time kept writing.

For comparison: my pupil Nodira wrote nearly ten thousand lines under all her pen names. That is, the women poets of Kokand were not writers who wrote little.$en$ WHERE id = 398 AND md5(fact_uz) = '1546a901dfe471ffd9aa2f337f9ca00f';
UPDATE fact_cards SET topic_en = $en$My Dastans$en$, question_en = $en$What are Uvaysi's dastans called?$en$, fact_en = $en$I created the dastans "Shahzoda Hasan" and "Shahzoda Husan", as well as a historical dastan.$en$, detail_en = $en$"Shahzoda Hasan" and "Shahzoda Husan" are my dastans on religious-historical themes; the third is devoted to events of my own time.

A dastan is a large-scale poetic work, with a developing plot and heroes. Writing it demands a skill entirely different from the ghazal: you must carry a long text in one tone and develop the story consistently.

For a woman poet to write a dastan was a rare thing in that period - this genre was usually considered the work of male poets.$en$ WHERE id = 399 AND md5(fact_uz) = '8816d1d518ab881b69801c577e8127f4';
UPDATE fact_cards SET topic_en = $en$My Travels$en$, question_en = $en$According to Dilshod Otin, in which cities was Uvaysi?$en$, fact_en = $en$According to Dilshod Otin, I visited Konibodom, Khujand and other cities.$en$, detail_en = $en$This information comes from the writings of Dilshod Otin - a poet and teacher from Kokand who left written accounts about her contemporaries.

Dilshod Otin's writings are an important source for historians today: some information about me is known only from her. One of her pupils later became the poet Anbar Otin.

Konibodom and Khujand are cities in the west of the Fergana Valley. For a woman at that time, such a journey was not easy: the road was long and dangerous.$en$ WHERE id = 400 AND md5(fact_uz) = '249c3d88ced2397c431f744f4a9c223a';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$Where did Uvaysi spend the end of her life?$en$, fact_en = $en$After Kokand was seized in 1842, I returned to Margilan and lived there until the end of my life. I died in 1845.$en$, detail_en = $en$In 1842 the Emir of Bukhara, Nasrullo, seized Kokand, and my pupil Nodira was executed together with her sons. The circle of the court was scattered.

After that I returned to my native city of Margilan and lived there until the end of my life. Although the court's patronage was gone, I did not stop writing.

I left behind a divan, three dastans and pupils. My poems were preserved through manuscript copies and reached later generations.$en$ WHERE id = 401 AND md5(fact_uz) = '7faa5aa1f4a786d1da971751abc42c0a';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$Who was Abulghazi Bahadurkhan's father?$en$, fact_en = $en$I am one of the seven sons of Arab Muhammadkhan, the khan of Khiva. In the textbook my year of birth is given as 1603.$en$, detail_en = $en$I was born in Urgench on August 25, 1603. My mother's name was Mehribonu Khanim.

My father Arab Muhammadkhan was the khan of Khiva, and our family was large. Among seven sons, a struggle for the throne was inevitable - this is the weakest point of dynastic states.

In my childhood I was given a good education: the Turkic, Persian and Arabic languages, history and religious sciences. Later this knowledge brought me more benefit than the throne.$en$ WHERE id = 402 AND md5(fact_uz) = '59616d43cfa0636fbf1c64233b2013cb';
UPDATE fact_cards SET topic_en = $en$My Coming to the Throne$en$, question_en = $en$From which year did Abulghazi Bahadurkhan rule the Khanate of Khiva?$en$, fact_en = $en$I ruled the Khanate of Khiva from 1645.$en$, detail_en = $en$When I took the throne I was over forty, a man who had lived through long exile and captivity.

My path was not easy: in 1623 I fled to Bukhara, then, because of a disagreement with my brother Asfandiyarkhan, I went to the Kazakh khan Esimkhan, and then I stayed for two years with Tursunkhan, the governor of Tashkent.

In 1630 I was taken captive and held for ten years in the fortress of Taborak near Isfahan. In 1639 I escaped, and only after that did I return to Khorezm.$en$ WHERE id = 403 AND md5(fact_uz) = 'f00ef03ecdbc0199aa6b4331f3eb6c7b';
UPDATE fact_cards SET topic_en = $en$My Reign$en$, question_en = $en$How many years did Abulghazi Bahadurkhan rule Khiva?$en$, fact_en = $en$I ruled Khiva from 1645 to 1663, and then handed the throne to my son.$en$, detail_en = $en$My reign lasted twenty years, and at its end I voluntarily handed the throne to my son Anushakhan.

This is not usual: in dynastic states power often changed hands through death or struggle. I, however, gave up the throne while alive and devoted the rest of my time to writing.

It was thanks to this very decision that the "Shajarai Turk" came into being: I wrote it after leaving the throne.$en$ WHERE id = 404 AND md5(fact_uz) = 'd6d86cece73e4489d08cfb9b2fbf01de';
UPDATE fact_cards SET topic_en = $en$"Shajarai Turk"$en$, question_en = $en$What is Abulghazi Bahadurkhan's work "Shajarai Turk" about?$en$, fact_en = $en$I wrote my work "Shajarai Turk" - it tells the history of the Turkic peoples.$en$, detail_en = $en$The work consists of nine chapters, and it describes the genealogy of the Turkic peoples from the most ancient times up to my own time.

I wrote it in the last years of my life, after leaving the throne. In the book, the Mongol and Turkic dynasties, the descendants of Genghis Khan, the Shaybanids and the history of Khorezm are brought into one system.

The value of the work is that it contains not only bookish information - there are also oral legends and events I personally witnessed.$en$ WHERE id = 405 AND md5(fact_uz) = '86b076fdd9dbf944476a1da672ce73d7';
UPDATE fact_cards SET topic_en = $en$My Work as a Source$en$, question_en = $en$For what purpose do scholars use "Shajarai Turk"?$en$, fact_en = $en$Scholars use the "Shajarai Turk" as a historical source.$en$, detail_en = $en$My work entered European Oriental studies in the 18th century, and since then it has been used as a scholarly source.

Why? Because it contains information not preserved anywhere else: the names of Turkic clans, legends about their origins, and an eyewitness account of events in 17th-century Khorezm.

For a historian such a source is valuable - it was written by a person who stood close to the events. At the same time it must be read critically: I too was a member of my own dynasty.$en$ WHERE id = 406 AND md5(fact_uz) = '628dd1baa2d952f89b338887027b5d26';
UPDATE fact_cards SET topic_en = $en$Khan and Scholar$en$, question_en = $en$Besides being a statesman, what else was Abulghazi Bahadurkhan known as?$en$, fact_en = $en$I was known not only as a statesman but also as a scholar.$en$, detail_en = $en$I did three things at the same time: I ruled a state, wrote history and practiced medicine.

Such a combination is not rare in our history: Ulugbek was an astronomer, Babur a writer and memoirist, Husayn Bayqara a poet. But most of them wrote poetry, while I wrote scholarly prose.

For me the deciding factor was different - long exile. During the ten years spent in Isfahan I read through history books in Persian; my knowledge was gathered precisely in those years.$en$ WHERE id = 407 AND md5(fact_uz) = 'f0c062a3276fbf9ae8cd8822d810a9e2';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When did Abulghazi Bahadurkhan die?$en$, fact_en = $en$I died in 1664.$en$, detail_en = $en$My death took place in April, a year after I handed the throne to my son.

At that time the "Shajarai Turk" was unfinished. In 1665 a scholar named Mahmud ibn Muhammad Zaman Urganji completed it.

Three works remained after me: the genealogy of the Turkic peoples, the genealogy of the Turkmens, and a book on medicine. To be remembered as an author rather than as a khan was not an unexpected result for me.$en$ WHERE id = 408 AND md5(fact_uz) = 'ae28caae97b9a027f814340b45e661fb';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When and where was Munis Khorezmi born?$en$, fact_en = $en$I was born in 1778 in the village of Qiyot near Khiva. My father was Amir Avazbiy.$en$, detail_en = $en$I was born in March 1778 in the village of Qiyot near Khiva. My full name is Shermuhammad, son of Amir Avazbiy; my mother was from the Nayman clan.

My father Amir Avazbiy held the title of mirab. A mirab is an official who manages irrigation networks; in Khorezm this was a very responsible duty, because all farming depends on water from the canals.

This work passed from generation to generation in our family: later both I and my nephew Ogahi carried out this duty. Because Qiyot was close to Khiva, the life of the capital and the people of the court were not strangers to us.$en$ WHERE id = 409 AND md5(fact_uz) = 'a074ae4b92ba7b87a59c3245bb5d9c90';
UPDATE fact_cards SET topic_en = $en$My Service at Court$en$, question_en = $en$What position did Munis Khorezmi hold at court?$en$, fact_en = $en$In 1800, after my father's death, I was appointed a decree-writing scribe at court.$en$, detail_en = $en$After my father died, around 1800, Avaz Muhammad Inaq appointed me a decree-writing scribe at court.

A farmonnavis is a scribe who writes the ruler's decrees. This work demanded beautiful handwriting, precise language and knowledge of the rules of drafting documents. At court I served under three rulers - Avaz Muhammad Inaq, Eltuzarkhan and Muhammad Rahimkhan I.

Working at court gave me the chance to see state affairs from the inside and to use archival documents. Later, when I wrote a historical chronicle, these very documents were the main source: I described events not from hearsay but on the basis of written evidence.$en$ WHERE id = 410 AND md5(fact_uz) = '6e9752096cdace2ca6e5366fcb11d813';
UPDATE fact_cards SET topic_en = $en$My First Divan$en$, question_en = $en$When did Munis Khorezmi compile his first poetic divan?$en$, fact_en = $en$In 1804 I compiled my first poetic divan.$en$, detail_en = $en$I compiled my first divan in 1804-1805, and then expanded it in 1815-1820. That is, the divan was not written once and set aside - I returned to it throughout my life.

The poems in a divan are arranged by the rhyme letter: there is a separate section for each letter. My divan includes ghazals, muxammases, qasidas, ruba'is and qit'as.

Compiling a divan is a serious step for a poet: scattered poems are lost, while those included in a divan are copied and preserved. Thanks to this very practice, my poems are still read two centuries later.$en$ WHERE id = 411 AND md5(fact_uz) = 'a6b4c985d3997815fbaef067b23a3a58';
UPDATE fact_cards SET topic_en = $en$"Savodi Ta'lim"$en$, question_en = $en$What is Munis Khorezmi's treatise on teaching literacy called?$en$, fact_en = $en$In 1804 I wrote my poetic treatise on calligraphy and teaching literacy, "Savodi Ta'lim".$en$, detail_en = $en$I wrote "Savodi Ta'lim" in 1804 - a work created in the same year as my first divan.

It sets out the rules of fine handwriting: how to cut and hold the pen, the proportions of letters, the choice of ink and paper. The work is written in verse because poetry makes memorizing easier - the reader remembers the rule together with the meter.

At that time there was no printing press, and every book was copied by hand. So writing beautifully and precisely was not an ordinary skill but a profession. I was a calligrapher myself, and I wrote this work knowing it from practice.$en$ WHERE id = 412 AND md5(fact_uz) = '2d91a61a8d2cba3687b1f6f088efde4b';
UPDATE fact_cards SET topic_en = $en$"Firdavs ul-Iqbol"$en$, question_en = $en$At whose commission did Munis Khorezmi write "Firdavs ul-Iqbol"?$en$, fact_en = $en$In 1806, at the commission of Eltuzarkhan, I began writing "Firdavs ul-Iqbol", a work on the history of the Khanate of Khiva.$en$, detail_en = $en$The work consists of five chapters and describes events from the most ancient times up to 1813. That is, it is not merely a chronicle of the khanate, but a book that moves from general history to the history of Khorezm.

Eltuzarkhan entrusted me with this task in 1806. The work covers the origin of the Qongirot dynasty, the ancient history of Khorezm and events I saw with my own eyes. Because I was a court scribe, I used documents directly.

I did not manage to finish the work - my nephew and pupil Ogahi continued it. Today "Firdavs ul-Iqbol" is considered one of the main primary sources for studying the history of the Khanate of Khiva.$en$ WHERE id = 413 AND md5(fact_uz) = 'd4939c406bd8551f4b35b06e1674b590';
UPDATE fact_cards SET topic_en = $en$My Great Divan$en$, question_en = $en$How many lines of poetry are collected in the divan "Munis ul-Ushshoq"?$en$, fact_en = $en$I died in 1829. In my divan "Munis ul-Ushshoq" I collected more than twenty thousand lines of poetry - after my death, in 1880, it was printed in Khiva.$en$, detail_en = $en$"Munis ul-Ushshoq" means "The Friend of Lovers"; my pen name is also hidden in this title.

The divan collects more than twenty thousand lines of poetry - such a volume is the result of more than twenty years of steady labor. It contains ghazals, muxammases, musaddases, qasidas, ruba'is and qit'as.

My divan was printed in 1880 in Khiva by lithography - this was half a century after my death. The lithographic press in Khiva worked under the patronage of Muhammad Rahimkhan Feruz and was one of the first lithographic presses in Central Asia.$en$ WHERE id = 414 AND md5(fact_uz) = '6a49418f0d4ac39db06acc318b591611';
UPDATE fact_cards SET topic_en = $en$My Translation$en$, question_en = $en$Whose work did Munis Khorezmi translate into Turkic?$en$, fact_en = $en$In 1819 I began translating Mirkhond's "Rawzat us-Safa" into Turkic and finished its first volume.$en$, detail_en = $en$Mirkhond's "Rawzat us-Safa" is a multi-volume general history written in Persian; it describes world history from the most ancient times.

I began translating it into the Turkic language in 1819 and managed to finish only its first volume. Translation takes no less labor than writing the original: one must find a fitting word for every term and change the structure of sentences.

My nephew Ogahi continued the work and brought the translation to completion. In this way a great history written in Persian was opened to the Uzbek reader: the original could be read only by someone who knew Persian.$en$ WHERE id = 415 AND md5(fact_uz) = '0151608254cc328d99261542459ebc54';
UPDATE fact_cards SET topic_en = $en$My Successor$en$, question_en = $en$Who completed Munis Khorezmi's unfinished works?$en$, fact_en = $en$My unfinished works - the chronicle and the translation - were completed by my pupil and nephew Ogahi.$en$, detail_en = $en$Ogahi (1809-1874) was my nephew and pupil; he grew up under my upbringing.

After I died, he took over both the duty of mirab and the scholarly work: he completed "Firdavs ul-Iqbol" and finished the translation of "Rawzat us-Safa". In addition, he wrote six historical works of his own and translated nearly twenty books from Persian.

Such continuity is rare in history: usually when an author dies, the unfinished work stays as it is. In our case, the pupil brought to the end the work the teacher had begun - that is why the legacy was not lost.$en$ WHERE id = 416 AND md5(fact_uz) = '4bc49a3d69851711aca4303066d4c95b';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When did Munis Khorezmi die?$en$, fact_en = $en$I died in 1829.$en$, detail_en = $en$I died in 1829 in my native village of Qiyot; according to the sources, the cause of death was the plague. I was fifty-one years old then.

That year two unfinished works remained in my hands: the chronicle "Firdavs ul-Iqbol" and the translation of "Rawzat us-Safa". Ogahi completed both.

The legacy I left behind is a divan of more than twenty thousand lines, a historical chronicle, a translation, and the instructional work "Savodi Ta'lim". All of these were done alongside my duties as court scribe and mirab.$en$ WHERE id = 417 AND md5(fact_uz) = '78e8b380223b1430edc1990b76c4c921';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When and where was Ogahi born?$en$, fact_en = $en$I was born on December 17, 1809, in the village of Qiyot near Khiva, in a family of mirabs. My full name is Muhammadrizo, son of Erniyozbek.$en$, detail_en = $en$My birthday is December 17. My father's name was Erniyozbek, and he was the elder brother of the poet Munis - that is, both families belonged to one household.

Qiyot is not far from Khiva and was considered a village of mirabs: in our family the work of water distribution passed from generation to generation.

My uncle Munis raised and educated me. He was a poet, a historian and a calligrapher; I gained both craft and learning from him. My fate was set from childhood.$en$ WHERE id = 418 AND md5(fact_uz) = 'a36d322beb531ba19cda62f41d30c428';
UPDATE fact_cards SET topic_en = $en$My Studies$en$, question_en = $en$Which languages did Ogahi learn?$en$, fact_en = $en$I studied in the madrasas of Khiva and learned the Arabic, Persian and Turkic languages; I especially loved and read the poetry of Navoi.$en$, detail_en = $en$I knew three languages: Arabic - the language of learning and religion, Persian - the language of history and classical poetry, and Turkic - my mother tongue.

In the madrasa, classical literature, the aruz meter, logic and religious sciences were taught. I especially loved reading the poetry of Navoi, and his influence can be felt throughout my work.

My knowledge of Persian later became my biggest undertaking: I translated nearly twenty works from this language into Uzbek. The language knowledge gained in the madrasa thus turned into a whole library.$en$ WHERE id = 419 AND md5(fact_uz) = '60766231bb0e0f812862ea3996fc459f';
UPDATE fact_cards SET topic_en = $en$The Post of Mirab$en$, question_en = $en$In whose place was Ogahi appointed mirab?$en$, fact_en = $en$In 1829, after the death of my uncle Munis, Allaqulikhan appointed me mirab in his place - I managed the work of water distribution.$en$, detail_en = $en$My uncle Munis died of the plague in 1829, and Allaqulikhan appointed me in his place. I was twenty years old then.

The mirab organized the cleaning of canals, distributed water among lands and settled disputes. In Khorezm, farming depended entirely on canals drawn from the Amu Darya.

I carried out this duty for twenty-eight years, until 1857. During that time I wrote historical works, composed poems and made translations. That is, my scholarly work went side by side with state service.$en$ WHERE id = 420 AND md5(fact_uz) = '9755a9be1fa7db27f395eb0b1661b15d';
UPDATE fact_cards SET topic_en = $en$My Injury$en$, question_en = $en$For what reason did Ogahi resign from the post of mirab?$en$, fact_en = $en$In 1845 I fell from a horse and was left with a crippled leg; in 1857 I resigned from the post of mirab.$en$, detail_en = $en$After falling from a horse, my leg was crippled, and this pain lasted until the end of my life.

The duty of mirab demanded a lot of walking: inspecting canals, going out to the fields, meeting people on the spot. After the injury, this work became harder and harder for me.

The seventeen years after my resignation were my most productive period: it was in these years that "Gulshani Davlat", "Shohidi Iqbol" and my divan were completed. When the ability to move about was lost, time was found for writing.$en$ WHERE id = 421 AND md5(fact_uz) = 'e0b3853781e9e68f9bf7b8bd0efe5278';
UPDATE fact_cards SET topic_en = $en$My Historical Works$en$, question_en = $en$What historical works did Ogahi write?$en$, fact_en = $en$I wrote "Riyoz ud-Davla" (1844), "Zubdat ut-Tavorix" (1845-1846), "Jome' ul-Voqeoti Sultoniy" (1857), "Gulshani Davlat" (1865) and "Shohidi Iqbol" (1872).$en$, detail_en = $en$My works continue one another and together form an unbroken chronicle. "Riyoz ud-Davla" covers the events of 1825-1842, "Zubdat ut-Tavorix" the next four years, "Jome' ul-Voqeoti Sultoniy" the years 1846-1855, "Gulshani Davlat" the years 1856-1865, and "Shohidi Iqbol" the years 1865-1872.

If "Firdavs ul-Iqbol", begun by my uncle, is added to these, the history of Khorezm was written down without a break - from several centuries ago to the end of the 19th century.

For this work I used court documents, decrees and events I saw with my own eyes. That is why my works are considered the main primary source on 19th-century Khorezm today.$en$ WHERE id = 422 AND md5(fact_uz) = '2c9a53098cbb52bb8ad76d3ce06be95c';
UPDATE fact_cards SET topic_en = $en$What I Wrote About$en$, question_en = $en$Whose history did Ogahi describe in his works?$en$, fact_en = $en$In my works I described the history and cultural life of the Uzbek, Turkmen, Karakalpak and Kazakh peoples in Khorezm.$en$, detail_en = $en$My works record not only khans and battles but also the everyday life of the land: canal-digging work, harvests, prices, years of famine, construction.

Khorezm was a multi-ethnic land, and I wrote openly about this: Uzbeks, Turkmens, Karakalpaks and Kazakhs lived in one region, and the relations among them did not always go smoothly.

It is precisely thanks to these details that my works are valuable to historians today. The date of a battle can also be found in another source, but a note about the life of an ordinary person can hardly be found anywhere else.$en$ WHERE id = 423 AND md5(fact_uz) = 'c2e55332ba7ec12aec498a5cb0d5b9e6';
