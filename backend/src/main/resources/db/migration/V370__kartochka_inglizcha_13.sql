-- Fakt kartochkalarining inglizcha matni — 13-partiya.
--
-- OVOZ SAQLANADI: kartochkalar birinchi shaxsda («Men ...»), tarjimada ham shunday.
-- FAKT O'ZGARMAYDI: sana, ism, asar va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator md5(fact_uz) bo'yicha ham tekshiriladi — id boshqa
-- kartochkaga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Ustunni paneldan tahrirlash mumkin;
-- bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE fact_cards SET topic_en = $en$The Spread of the Movement$en$, question_en = $en$In which regions did the Muqanna uprising flare up the most?$en$, fact_en = $en$Our uprising flared up especially in Sogd, and it also reached the Eloq (Angren) valley and Shash. People from many different social classes took part in it.$en$, detail_en = $en$Sogd means the valleys of the Zarafshan and Kashkadarya; Eloq is the Angren valley, which was a center of mining and metallurgy.

Silver and copper were mined in Eloq, and Shash (today's Tashkent) was a city of crafts and trade. In other words, the economically most important regions of the land joined the movement.

People of different classes joining one movement shows both its strength and its weakness: when the cause that unites them disappears, such an alliance falls apart.$en$ WHERE id = 459 AND md5(fact_uz) = 'edaf47db7b07b4cdcdcf037b639a8aef';
UPDATE fact_cards SET topic_en = $en$My Teaching$en$, question_en = $en$What teaching did Muqanna preach?$en$, fact_en = $en$I preached a teaching based on the ideas of Mazdak, calling for social equality and a free life.$en$, detail_en = $en$Mazdak was a religious figure who lived in Iran in the 6th century and preached social equality; his movement was harshly suppressed by the Sasanians.

My teaching also relied on these ideas: the view that land and wealth should be shared equally and that there should be no oppression. This very idea gathered poor peasants and craftsmen around me.

In the writings of my opponents, I am shown as having claimed to be a prophet. Because these sources were written by the opposing side, they must be read with caution.$en$ WHERE id = 460 AND md5(fact_uz) = '775cd34921b054325b57c727ec120722';
UPDATE fact_cards SET topic_en = $en$Against the Caliph's Armies$en$, question_en = $en$What happened with Caliph Mansur's army in 775?$en$, fact_en = $en$In 775, Caliph Mansur sent a large military force against us. In the first clashes, the Arab armies suffered heavy losses and retreated to Samarkand.$en$, detail_en = $en$The year 775 was a year of change of power in the caliphate: Caliph Mansur died and his son Mahdi took the throne. The main struggle against the uprising fell precisely in Mahdi's time.

In the first clashes, the Arab armies suffered heavy losses and retreated to Samarkand. The reason is familiar: in a mountainous and unfamiliar land, a large army loses its advantage.

After that the caliphate changed its tactics, attacking from several directions at once and breaking the movement into pieces.$en$ WHERE id = 461 AND md5(fact_uz) = 'd77ddf848f56b46e4576101bc5ff4354';
UPDATE fact_cards SET topic_en = $en$The End of the Uprising and My Memory$en$, question_en = $en$Which writers wrote works about Muqanna?$en$, fact_en = $en$In 783, my headquarters in the fortress of Som was besieged for a long time, and I died that same year. My memory lives on in literature: Hamid Olimjon wrote the drama "Muqanna", and Sadriddin Ayni wrote the historical-literary essay "The Muqanna Uprising".$en$, detail_en = $en$The siege lasted a long time, and in the end the fortress ran out of food.

According to the sources, I refused to surrender and drank poison so as not to fall into the enemy's hands alive. Narshakhi recorded this event in detail.

My memory lives on in literature: Sadriddin Ayni wrote the historical-literary essay "The Muqanna Uprising", and Hamid Olimjon wrote the drama "Muqanna" in the 1940s of the 20th century.$en$ WHERE id = 462 AND md5(fact_uz) = 'fd0eee8c143f5e81e71242dafd781dff';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$From which village's name does Abu Bakr Narshakhi's nisba come?$en$, fact_en = $en$I was born in 899 in the village of Narshakh near Bukhara. My nisba "Narshakhi" comes from the name of that very village.$en$, detail_en = $en$My nisba "Narshakhi" comes from the name of my village. In those days scholars were called by the name of their birthplace; for example, a scholar from Kashan was written as "Kashi".

Narshakh was a village near Bukhara. This detail is not accidental: in my book I even described a battle that took place near my own village.

The year of my birth matters to me: I came of age during the heyday of the Samanid state and became the historian of that state.$en$ WHERE id = 463 AND md5(fact_uz) = '6ff2341048a34b3bfeb9ec70dfa589a8';
UPDATE fact_cards SET topic_en = $en$My Full Name$en$, question_en = $en$In which work has Narshakhi's full name been preserved?$en$, fact_en = $en$My full name is Abu Bakr Muhammad ibn Jafar ibn Zakariya ibn Khattab ibn Sharik, and it has been preserved in Sam'ani's work "Kitab al-ansab". That same work also records that I was born in 899 and died in 959.$en$, detail_en = $en$In those days a full name also indicated a person's lineage: it listed the father, the grandfather, and the ancestors before them in order.

My name records five generations. This is valuable for today's historian: a single name preserves the history of an entire family.

Interestingly, this information is known not from my own book but from the work of another author, Sam'ani. An author writes little about himself; he is usually written about by others.$en$ WHERE id = 464 AND md5(fact_uz) = 'da0121d4e5cb3add0f01c3a9fc4ab9ae';
UPDATE fact_cards SET topic_en = $en$My Book "History of Bukhara"$en$, question_en = $en$When and in what language did Narshakhi write the book "History of Bukhara"?$en$, fact_en = $en$In 943-944 I wrote the book "History of Bukhara" in Arabic. It is the oldest historical work in Central Asia that was written by a local author and has come down to us in full.$en$, detail_en = $en$When I wrote the book I was around forty-five years old, so it is a work of my mature years.

Its importance lies here: it is the oldest historical work in Central Asia written by a local author that has come down to us in full. About the earlier period we rely mostly on what foreign authors wrote.

The difference is great: a foreign author sees the land from the outside, while a local author sees it from the inside, knowing the names of neighborhoods, the order of the canals, and the everyday life of the people.$en$ WHERE id = 465 AND md5(fact_uz) = 'a1bb63a4067046d101bd075246e0d359';
UPDATE fact_cards SET topic_en = $en$To Whom My Book Is Dedicated$en$, question_en = $en$To which ruler did Narshakhi dedicate his book?$en$, fact_en = $en$I dedicated my book to the Samanid ruler Amir Nuh ibn Nasr.$en$, detail_en = $en$Dedicating a work to a ruler was a custom of that time: it gave the author support, and gave the book attention and the chance to be copied.

Amir Nuh ibn Nasr was from the Samanid dynasty, so I was the historian of the state founded by Ismail Samani.

A dedication also affects the content of a book: in a work presented to a ruler, the history of the dynasty is covered with special attention. A reader today should take this into account.$en$ WHERE id = 466 AND md5(fact_uz) = '6360f0f57d7835a04e25e5d7be680936';
UPDATE fact_cards SET topic_en = $en$The Contents of My Book$en$, question_en = $en$What does Narshakhi's "History of Bukhara" tell about?$en$, fact_en = $en$In my work I told about the city of Bukhara and its villages, canals, rulers, judges, and the life of the people. It also covers the period of the Arab conquest and the history of the Samanids.$en$, detail_en = $en$An ordinary chronicle writes about rulers and battles. My book is arranged differently: in it the city and its surroundings are described as a whole living organism.

Canals, neighborhoods, markets, villages, judges, taxes, and the everyday life of people all have their place in the work.

That is why this book is often called the biography of a city. Historians, archaeologists, and linguists all make use of it.$en$ WHERE id = 467 AND md5(fact_uz) = '12df199620f0bace347b061473f60385';
UPDATE fact_cards SET topic_en = $en$What I Wrote About Muqanna$en$, question_en = $en$Which uprising did Narshakhi write about in detail in his book?$en$, fact_en = $en$In my book I also gave detailed information about the uprising of the "White-Robed" led by Muqanna, including a description of the battle in 776 near my own village of Narshakh.$en$, detail_en = $en$The most detailed account of the Muqanna uprising is in my book; historians today study this event mainly relying on this very chapter.

I had a special reason: the battle took place near my village of Narshakh. The event happened a century before me, but its memory was kept alive in the village.

It must also be said that I was an author on the caliphate's side and was not sympathetic to the rebels. So it is right to take the facts I give, not my assessment.$en$ WHERE id = 468 AND md5(fact_uz) = '562e412614d690759c0f5ab9bc6fb3fa';
UPDATE fact_cards SET topic_en = $en$Translation into Persian$en$, question_en = $en$Who translated Narshakhi's book into Persian?$en$, fact_en = $en$I died in 959, but my book went on living. Its original Arabic text has not come down to us. After my death, in 1128, Abu Nasr Ahmad al-Qubavi, originally from the city of Kuva, translated it into Persian and abridged it.$en$, detail_en = $en$The translation was made nearly two centuries after my book was written.

Al-Qubavi not only translated it but also abridged it: some chapters were left out, and in some places information from his own time was added.

So the text read today is not exactly what I wrote. The work of textual scholars is just this: to tell which part is original and which was added later.$en$ WHERE id = 469 AND md5(fact_uz) = '4388432dd188eebd933c8f6ff7b25e81';
UPDATE fact_cards SET topic_en = $en$The Later Revision$en$, question_en = $en$Who abridged Narshakhi's Persian translation once again?$en$, fact_en = $en$I died in 959. Long after my death, in 1178-1179, Muhammad ibn Zufar abridged the Persian translation once more. In this way my book was copied again and again over the centuries and passed from generation to generation.$en$, detail_en = $en$The second abridgment was made about fifty years after the first, so the text was reworked at least twice.

Each reworking adds its own layer to the text: one thing is removed, another is added, a third is said differently.

But it is precisely thanks to this repeated copying that the book has survived. A work that is not copied is lost; this is the main law of the manuscript age.$en$ WHERE id = 470 AND md5(fact_uz) = '768aff2662d11dfcbcda2bd24f86dca9';
UPDATE fact_cards SET topic_en = $en$The Names of My Book$en$, question_en = $en$By what other names has Narshakhi's book been known?$en$, fact_en = $en$My book has been known by various names: "Tarikh-i Narshakhi", "Tarikh-i Bukhara", "Tahqiq al-vilayat", and "Akhbar-i Bukhara". In present-day scholarship the name "History of Bukhara" has become firmly established.$en$, detail_en = $en$Four different names show one thing: in the manuscript age the book had no fixed title. Every copyist could give it a name of his own.

The meanings of the names also differ: "Tarikh-i Bukhara" means History of Bukhara, "Akhbar-i Bukhara" means News About Bukhara, and "Tahqiq al-vilayat" means Investigation of the Province.

In today's scholarship one name has become firmly established. Such an agreement is necessary in science: if a work is not called by one name, it becomes hard to refer to it.$en$ WHERE id = 471 AND md5(fact_uz) = '99f6d7bc7678d99e57b1ab0bf502720f';
UPDATE fact_cards SET topic_en = $en$Worldwide Recognition$en$, question_en = $en$In which cities has Narshakhi's book been published?$en$, fact_en = $en$I died in 959, but after me my book traveled around the world. It was published in Paris in 1892, in Russian in Tashkent in 1897, in English in Cambridge in 1954, and in 1966 it was printed in Uzbek in A. Rasulev's translation.$en$, detail_en = $en$The list of editions shows the path of the book: Paris, Tashkent, Cambridge, and Tashkent again, four cities and four languages.

Each edition opened it to its own readers: the French and English editions brought the work to European Oriental studies, the Russian one to Russian scholars, and the Uzbek one to readers in my own homeland.

That a single book was printed in four languages a thousand years later shows its value. Few works are like this.$en$ WHERE id = 472 AND md5(fact_uz) = 'aac29e81e7ccf9f609db39ff9b3d9869';
UPDATE fact_cards SET topic_en = $en$Who Am I?$en$, question_en = $en$Of which people was Tomyris queen?$en$, fact_en = $en$I am Tomyris, queen of the ancient Massagetae people, who lived in the land of Turan in the 6th century BC.$en$, detail_en = $en$The Massagetae were an ancient nomadic people; they were related to the Saka and lived in the western part of the land of Turan.

Almost all the information about me comes from a single source, the work of the Greek historian Herodotus. No writing of that time has survived among our own people.

For this reason the story about me is a mixture of evidence and legend. This must be said openly: even Herodotus himself wrote "they say" in some places.$en$ WHERE id = 473 AND md5(fact_uz) = '5a12dd93600bd3245238c244e055e820';
UPDATE fact_cards SET topic_en = $en$My People$en$, question_en = $en$Where did the Massagetae live?$en$, fact_en = $en$My people, the Massagetae, were a free nomadic people who lived along the Amu Darya and in the deserts of the Kyzylkum.$en$, detail_en = $en$The banks of the Amu Darya and the Kyzylkum are two different environments: by the river there are meadows and water, while in the desert there are only wells.

For a nomadic people such a structure was convenient: they could spend part of the year in one place and the other part in another. Livestock follow grass and water, and people follow their livestock.

Free nomads does not mean there was no government. We had a union of tribes and a single ruler, which was necessary to stand together against an invader.$en$ WHERE id = 474 AND md5(fact_uz) = 'cb0a61b0998a776750f5ba2dafdfd71e';
UPDATE fact_cards SET topic_en = $en$Becoming Queen$en$, question_en = $en$Under what circumstances did Tomyris begin to lead her people?$en$, fact_en = $en$According to legend, after the death of my husband I began to lead my people myself.$en$, detail_en = $en$A woman becoming a ruler was not unusual among our people: Massagetae women also knew how to ride horses and bear arms.

That is why my people supported me. Among many other peoples in such a situation, power would pass to a male relative.

Because it is a legend, the details are not certain. But the outcome is known: when the invasion began, I led the army and I also conducted the negotiations.$en$ WHERE id = 475 AND md5(fact_uz) = '73946f447e0781cf2e9997862f0d6edc';
UPDATE fact_cards SET topic_en = $en$Cyrus II's Invasion$en$, question_en = $en$When did Cyrus II march against the Massagetae?$en$, fact_en = $en$In 530 BC, the Persian king Cyrus II marched against the Massagetae with a huge army.$en$, detail_en = $en$Cyrus II was the most powerful ruler of his time: he subdued Media, Lydia, and Babylon and built a vast empire.

Our land was to be the next country on his list. The northern border is an uneasy place for any empire: the steppe peoples do not submit, and they may attack.

But war in the steppe goes differently. For a large army, the main enemy here is not the warrior but the distance, the lack of water, and the length of the supply route.$en$ WHERE id = 476 AND md5(fact_uz) = '7c9c40b2be709e93ac787da77669fcb3';
UPDATE fact_cards SET topic_en = $en$My Offer of Peace$en$, question_en = $en$What offer did Tomyris make to Cyrus II?$en$, fact_en = $en$According to legend, I offered Cyrus II to turn back in peace and safety without war, but the king rejected this offer.$en$, detail_en = $en$The offer was simple: take your army and go back, and we will not touch you.

Such an offer is not a sign of weakness. On the contrary, it was based on calculation: I knew that the price of war would be heavy for both sides.

Cyrus II gave a refusal. For a ruler with many victories this is usual: long years of success give a person excessive confidence in his own strength.$en$ WHERE id = 477 AND md5(fact_uz) = 'b89876d4b5b9fc05264aafae6b288351';
UPDATE fact_cards SET topic_en = $en$Herodotus's Testimony$en$, question_en = $en$Who recorded the events about Tomyris?$en$, fact_en = $en$The events about me were recorded by the ancient Greek historian Herodotus, who was called the "father of history".$en$, detail_en = $en$Herodotus was a Greek historian of the generation after mine; he is called the "father of history" because he was one of the first authors to write down events in an organized way.

He did not see us with his own eyes: what he wrote relies on stories he heard on his travels and information he received from others.

So his text must be read with care. But there is no other source: without Herodotus, neither my name nor the name of my people would have been preserved.$en$ WHERE id = 478 AND md5(fact_uz) = 'bbb65f5bdad37386c0eaf72e628cb761';
UPDATE fact_cards SET topic_en = $en$The Great Battle$en$, question_en = $en$How did Herodotus describe the battle with the Massagetae?$en$, fact_en = $en$Herodotus described this battle as "more terrible than all other battles"; in this long battle, my people had the upper hand.$en$, detail_en = $en$Herodotus singled this battle out in his work as the most terrible of all the battles he wrote about.

According to his description, the battle lasted a long time and did not proceed in the usual order: first arrows were shot from a distance, and then the close fight began.

The result was unexpected for the invader: a steppe people had been able to defeat the army of a huge empire. This event spread widely in the ancient world and was remembered for a long time.$en$ WHERE id = 479 AND md5(fact_uz) = '5559b083d60f2754a58bbddfc3aa2b7a';
UPDATE fact_cards SET topic_en = $en$The End of the Invasion$en$, question_en = $en$How did the fate of Cyrus II end?$en$, fact_en = $en$The invading king Cyrus II was killed on that very battlefield.$en$, detail_en = $en$A ruler dying on the battlefield was rare in the ancient world: a king usually stood behind his army.

For Cyrus II this campaign was the last. He had subdued many countries, but the northern steppe stopped him.

After him the empire grew strong again, and later kings marched in this direction once more. The legend of the shepherd Shirak belongs to just such a later campaign, from the time of Darius I.$en$ WHERE id = 480 AND md5(fact_uz) = '243d683207eb2c8bbca7eac33879c0b7';
UPDATE fact_cards SET topic_en = $en$My Memory$en$, question_en = $en$Of what is Tomyris's name a symbol today?$en$, fact_en = $en$Today my name has become a symbol of defending the homeland and of courage.$en$, detail_en = $en$My name lives on in two ways: through the ancient Greek text and through today's literature.

Among our modern poets, Halima Khudoyberdiyeva wrote the book "Tomyris's Words", dedicated to brave women. In other words, my image works in today's poetry as well.

In addition, my name appears in school textbooks, in works of art, and in the names of streets.$en$ WHERE id = 481 AND md5(fact_uz) = 'f177cefb0181b5b17b297f73fa56f863';
UPDATE fact_cards SET topic_en = $en$Who Am I?$en$, question_en = $en$From which tribe did Shirak come, and who was he?$en$, fact_en = $en$I am Shirak, an ordinary shepherd from the Saka tribe.$en$, detail_en = $en$I am neither a ruler nor a commander, just an ordinary shepherd. This is the main meaning of my legend: a title is not needed to defend the homeland.

A shepherd knows the steppe differently: which path leads where, where there is a well, and in which places there is no water at all. This knowledge was my only weapon.

This very knowledge became the basis of my plan. I defeated the enemy not in battle but in the desert.$en$ WHERE id = 482 AND md5(fact_uz) = 'f57a64311475835bcf130a057767cebf';
UPDATE fact_cards SET topic_en = $en$My People, the Saka$en$, question_en = $en$How were the Saka described in the Behistun inscriptions?$en$, fact_en = $en$My people were brave herders; in the Behistun rock inscriptions, the Saka are described as a people "who wear pointed caps".$en$, detail_en = $en$The Behistun rock inscriptions are a text carved into the rock by order of the Achaemenid king; it lists the peoples subject to the empire.

We are described there as a people "who wear pointed caps". The headgear was so distinctive that it became a mark of the people.

These inscriptions are valuable for our history: although they were written by order of the opposing side, they are a primary document compiled in that period.$en$ WHERE id = 483 AND md5(fact_uz) = '63c5d5065bd5ee59ba66b2ddc5189b32';
UPDATE fact_cards SET topic_en = $en$Darius I's Campaign$en$, question_en = $en$Which Persian king led an army to the land of the Saka?$en$, fact_en = $en$The Persian king Darius I led an army to the land of the Saka in the third year of his reign.$en$, detail_en = $en$Darius I was a king of the generation after Cyrus II, so the Persians marched against our land not once but again and again.

Before him, Cyrus II had marched against the Massagetae and died in that campaign. Darius I, for his part, went against the Saka.

This repetition shows one thing: the steppe border remained an unresolved question for the empire. Each new king tried to settle it anew.$en$ WHERE id = 484 AND md5(fact_uz) = 'c9d537cbaf66012d2f9edd6a38fcd9a0';
UPDATE fact_cards SET topic_en = $en$My Plan$en$, question_en = $en$In what guise did Shirak go to the Persians?$en$, fact_en = $en$According to legend, I went to the Persians in the guise of a guide and promised to lead them to the rear of the Saka.$en$, detail_en = $en$The plan was simple and ruthless: I had to pretend to have gone over to the enemy's side and gain their trust.

Such a plan needs two things: the enemy must trust you, and you must leave without explaining to your own people. Both are hard.

The legend says that I went to the Persians myself, so it was not coercion but a voluntary step. The whole plan began with that very step.$en$ WHERE id = 485 AND md5(fact_uz) = '4e7a23a14403b25ba1edee047e66458e';
UPDATE fact_cards SET topic_en = $en$The Road to the Desert$en$, question_en = $en$Where did Shirak lead the enemy army?$en$, fact_en = $en$According to legend, I led the enemy army along a path that only I knew into a waterless desert wasteland.$en$, detail_en = $en$Only I knew the path, which was a condition for the plan to work. If the enemy had had a local guide, the deception would have been exposed on the very first day.

For a large army, a waterless desert is the most dangerous place: people and horses need a lot of water each day, and the supply carried along runs out quickly.

In an open battle I could have done nothing against this army. In the desert, though, the forces were evened out: there, water decides, not weapons.$en$ WHERE id = 486 AND md5(fact_uz) = 'ec57c2a181d600f443e3366334c1165d';
UPDATE fact_cards SET topic_en = $en$The Seven-Day Journey$en$, question_en = $en$How many days did the Persians travel in the desert?$en$, fact_en = $en$According to legend, we traveled for seven days across the waterless desert, and only then did the Persians realize they had been deceived.$en$, detail_en = $en$Seven days is the span after which an army loses the chance to turn back. In the first days it was possible to go back, but then it was not: behind them too lay a waterless road.

For an enemy who realized he had been deceived, the hardest question was this: go forward or turn back? Both ways were dangerous.

And I walked with them every day, which was the hardest part of the plan. Keeping up a lie for seven days is harder than a battle.$en$ WHERE id = 487 AND md5(fact_uz) = '4d59db14a2874003e31d8932a552ef9b';
UPDATE fact_cards SET topic_en = $en$Self-Sacrifice$en$, question_en = $en$What did Shirak do for his homeland?$en$, fact_en = $en$I gave my life for the freedom of my homeland.$en$, detail_en = $en$My plan never assumed that I would survive: once the deception was exposed, it was clear the enemy would not leave me alive.

In other words, I went not to a battle but consciously to my death. This is the most important aspect of my legend.

Such a choice is not found only in war. Its meaning is broader: a person can sacrifice himself for something greater than himself.$en$ WHERE id = 488 AND md5(fact_uz) = '36c727cf83ccd77ef4700f8372771a57';
UPDATE fact_cards SET topic_en = $en$The Outcome$en$, question_en = $en$What result did Shirak's courage bring about?$en$, fact_en = $en$Thanks to my courage, Darius I's campaign against the Saka ended in failure.$en$, detail_en = $en$The outcome is this: an entire campaign was ruined because of one man.

This is rare in ancient wars. Usually the size of the army, the weapons, and the skill of the commander decided the fate of a campaign. This time, knowledge of the land decided it.

That is why the legend has been preserved for centuries: it shows the way for the weak to defeat the strong.$en$ WHERE id = 489 AND md5(fact_uz) = '0a10c12d2f3fcedcd2c77ef4534d15f7';
UPDATE fact_cards SET topic_en = $en$The Source of the Legend$en$, question_en = $en$Who recorded the legend about Shirak?$en$, fact_en = $en$The legend about me was recorded by the historian Polyaenus, who lived in the 2nd century AD, based on Saka legends.$en$, detail_en = $en$Polyaenus was an author who lived about seven centuries after me; he compiled a collection of military stratagems and included my legend in that book.

In other words, he never saw me and took the story from Saka legends preserved orally. For seven centuries the tale passed from mouth to mouth.

So this is a legend, not a historical document. But the preservation of a legend is also evidence: an event a people remembered was important to them.$en$ WHERE id = 490 AND md5(fact_uz) = 'f890a2c003c682c0682b336c073a2a01';
UPDATE fact_cards SET topic_en = $en$Who Am I?$en$, question_en = $en$Of which religion is Zoroaster the founder?$en$, fact_en = $en$I am Zardusht, the founder of the Zoroastrian religion; my name is also pronounced in various languages as Zarathustra and Zoroaster.$en$, detail_en = $en$One person having three names is a natural feature of language: each language adapts a foreign name to its own sound system.

"Zarathustra" is the variant closest to the original form; "Zoroaster" is the Greek form; and "Zardusht" is the name established in our language.

The three forms of one name show how widely my teaching spread: people wrote about it both in the East and in Greece.$en$ WHERE id = 491 AND md5(fact_uz) = '578d1259e563c05ac847fcdd3ed7f5f2';
UPDATE fact_cards SET topic_en = $en$The Time I Lived$en$, question_en = $en$In which era did Zoroaster live?$en$, fact_en = $en$I am a historical figure who lived in the first half of the 1st millennium BC.$en$, detail_en = $en$The exact date is not known, and this is natural: I lived before writing became widespread.

Scholars fix the period indirectly, by analyzing language. The oldest part of the "Avesta" is written in a very archaic language, and the period is estimated according to when that language was in use.

That is why books give a wide range. The further back we go in history, the vaguer the dates become; this is not a flaw but a sign of honesty.$en$ WHERE id = 492 AND md5(fact_uz) = '3aacedff9a42b717cfec7fd93bf484fd';
UPDATE fact_cards SET topic_en = $en$The Link with Khorezm$en$, question_en = $en$Where do scholars believe the oldest parts of the "Avesta" came into being?$en$, fact_en = $en$Many scholars believe that the oldest parts of the "Avesta" came into being in the Khorezm oasis.$en$, detail_en = $en$This question is disputed among scholars, and its solution rests not on a single piece of evidence but on several signs.

The main evidence is the description of nature: the rivers, plants, and climate mentioned in the "Avesta" fit this very region, not the southern lands.

That is why many scholars believe the oldest parts came into being in the Khorezm oasis. But there are other views too; this is a scholarly debate that has not yet been closed.$en$ WHERE id = 493 AND md5(fact_uz) = 'e6889d9577d7a100e9db6e92fd0f98ff';
UPDATE fact_cards SET topic_en = $en$Prophethood$en$, question_en = $en$According to legend, at what age did Zoroaster become a prophet?$en$, fact_en = $en$According to legend, at the age of 30 I became the prophet of a new religious teaching; the word "prophet" means "one who brings news of good deeds".$en$, detail_en = $en$In many traditions, thirty is considered the age of maturity: by this time a person has both knowledge and life experience.

This information rests on legend and cannot be confirmed by documents; the card also says so.

The meaning of the word "prophet" reveals the essence of my teaching: a bearer of news, that is, someone who tells people about good deeds.$en$ WHERE id = 494 AND md5(fact_uz) = 'db3e198bb82fd5594fba7b27db3b09a8';
