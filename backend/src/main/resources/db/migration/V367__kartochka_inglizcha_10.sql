-- Fakt kartochkalarining inglizcha matni — 10-partiya.
--
-- OVOZ SAQLANADI: kartochkalar birinchi shaxsda («Men ...»), tarjimada ham shunday.
-- FAKT O'ZGARMAYDI: sana, ism, asar va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator md5(fact_uz) bo'yicha ham tekshiriladi — id boshqa
-- kartochkaga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Ustunni paneldan tahrirlash mumkin;
-- bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE fact_cards SET topic_en = $en$Herat: A Cultural Center$en$, question_en = $en$What kind of city did Herat become under Husayn Bayqara?$en$, fact_en = $en$In my time Herat became a great cultural center of the East: I supported scholars, poets and craftsmen.$en$, detail_en = $en$In my time Herat became one of the busiest cultural centers of the East.

The city had a court library: manuscripts were copied, decorated and kept there. Alisher Navoi advanced literature, Kamoliddin Behzod the art of miniature painting, Abdurahmon Jomiy philosophy and poetry, and Mirkhond and Khondamir the writing of history. Historians regard this period as the high point of the "Timurid Renaissance".$en$ WHERE id = 353 AND md5(fact_uz) = 'f71f7962d4e489add91e5e1f87c896f6';
UPDATE fact_cards SET topic_en = $en$My Buildings$en$, question_en = $en$What buildings did Husayn Bayqara have built?$en$, fact_en = $en$I had madrasas, caravanserais, bridges and mosques built.$en$, detail_en = $en$During my reign many buildings rose in and around Herat.

Madrasas were built for students, caravanserais for merchants, and bridges to connect the roads. The most skilled architects of the time took part in the construction, and the buildings were decorated with koshin tilework, that is, colored glazed bricks. Some of these structures were destroyed in wars and earthquakes in later centuries, but information about them has been preserved in historical sources.$en$ WHERE id = 354 AND md5(fact_uz) = 'e63579ff998857f3c20bc2cbf20fbf5f';
UPDATE fact_cards SET topic_en = $en$A Commission for Behzod$en$, question_en = $en$Which painter did Husayn Bayqara commission to create miniatures?$en$, fact_en = $en$I commissioned the painter Kamoliddin Behzod to create new miniatures.$en$, detail_en = $en$Kamoliddin Behzod worked in the court library, and I commissioned him to create new miniatures.

A miniature is a small picture painted on the pages of a manuscript book; besides decorating the text, it also depicts an event. Behzod raised this art to a new level: in his works people's facial expressions, movements and relationships look lifelike. The court's patronage gave the artist the chance to work in peace and to be supplied with materials.$en$ WHERE id = 355 AND md5(fact_uz) = '52173fd3cb7451cbd9b6c48cc9a5f4a9';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When did Husayn Bayqara die and where was he buried?$en$, fact_en = $en$I died in 1506 and was buried in the mausoleum of the madrasa that I had built myself.$en$, detail_en = $en$I died in 1506 and was buried in the mausoleum next to the madrasa that I had built myself.

Soon after my death the Timurid state was seized by the army of Shaybani Khan, and the era of cultural flourishing in Herat came to an end. But the works created in this period survived, such as Navoi's books, Behzod's miniatures and the historical chronicles, and they influenced the culture of the following centuries.$en$ WHERE id = 356 AND md5(fact_uz) = 'dd6f5f9d3b6ab45acbf576f60d62d515';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When was Kamoliddin Behzod born and when did he die?$en$, fact_en = $en$I was born around 1455 and died in 1535. My name has not been forgotten even after my death: in 2020 the 565th anniversary of my birth was celebrated.$en$, detail_en = $en$I was born in Herat, which at that time was the cultural capital of the Timurid state. The year of my birth is not known exactly: the sources give the years 1455 and 1460.

This is usual for medieval creators: the date of birth was often not recorded, and the life of a scholar or painter is mostly reconstructed from his works and the writings of his contemporaries.

Information about my life has been preserved in the works of Babur, Khondamir and other authors. That is, my biography was put together not from a diary but from the testimony of others.$en$ WHERE id = 357 AND md5(fact_uz) = '5f89ebc1a4d005e5157139cd8025519f';
UPDATE fact_cards SET topic_en = $en$Leadership$en$, question_en = $en$At what age did Kamoliddin Behzod become the head of the Herat miniature school?$en$, fact_en = $en$I became the head of the Herat miniature school at the age of twenty-three.$en$, detail_en = $en$The sources record that I was appointed head of the Herat court library in 1486; before me this post was held by my teacher Mirak Naqqosh. Because the year of my birth is not certain, my age at that time is also given differently.

Reaching this level was not easy: to become a master in the art of miniature painting, one has to practice for years and learn to prepare paints, hold the brush and build a composition.

My works were different from others: I depicted people not in one and the same mold, but each with his own look and movement. It was exactly this novelty that quickly brought me fame.$en$ WHERE id = 358 AND md5(fact_uz) = '0b451860a7f653b48182c69e8aedc3fb';
UPDATE fact_cards SET topic_en = $en$My Title$en$, question_en = $en$What is Kamoliddin Behzod called?$en$, fact_en = $en$I am called the “Raphael of the East”.$en$, detail_en = $en$The title "Raphael of the East" was given to me by art historians of a later period; my contemporaries did not call me that.

Raphael was a great painter of the Italian Renaissance. Interestingly, we lived at almost the same time: he was born in 1483, that is, when I was already working. The comparison points to the skill in depicting people and in composition in my works.

Such comparisons are only approximate, because Eastern miniature and European painting are different traditions: in one, line, color and pattern matter, in the other, perspective and volume. But the comparison shows one thing: my works have been valued on the scale of world art.$en$ WHERE id = 359 AND md5(fact_uz) = '5265fbab501c84688ca4d3c88e3e0f11';
UPDATE fact_cards SET topic_en = $en$My Portraits$en$, question_en = $en$Whose portraits did Kamoliddin Behzod paint?$en$, fact_en = $en$I painted portraits of Abdurahmon Jomiy, Alisher Navoi, Husayn Bayqara and Shaybani Khan.$en$, detail_en = $en$I saw all of these people with my own eyes: Jomiy died in 1492, Navoi in 1501, and Husayn Bayqara ruled until 1506.

That is why my works are especially valuable: they are the work of a living witness. The likenesses of Navoi and Husayn Bayqara found in books today often rely on my works.

The portrait of Shaybani Khan belongs to a different period: he took Herat in 1507, and the portrait was made in those years. In portraits I tried to show not only outward likeness but also the character of the person.$en$ WHERE id = 360 AND md5(fact_uz) = '9391c9dfb82bb61c72dd352bc7bc78d3';
UPDATE fact_cards SET topic_en = $en$The Portrait Genre$en$, question_en = $en$In which genre is Kamoliddin Behzod considered a master of Eastern miniature?$en$, fact_en = $en$I am considered a master and pioneer of the portrait genre in Eastern miniature.$en$, detail_en = $en$For a long time in Eastern miniature, people were depicted in a conventional way, all looking alike: what mattered was the event, not the person.

I changed this tradition: I painted each person with his own face, stature and movement, so that the person in the picture became recognizable. In addition, I tried to make the life around them lively too: in my pictures people are busy at work, carrying bricks, drawing water, talking.

Through my students this direction passed to the Tabriz school, and from it to the miniature painting of Mughal India.$en$ WHERE id = 361 AND md5(fact_uz) = 'be0ebb18547772ac83c150b5ceb5a06f';
UPDATE fact_cards SET topic_en = $en$A Ruler's Commission$en$, question_en = $en$Which ruler commissioned Behzod to create miniatures?$en$, fact_en = $en$Husayn Bayqara, the ruler of Herat, commissioned me to create new miniature works.$en$, detail_en = $en$Husayn Bayqara ruled in Herat from 1469 to 1506, and his court was the greatest center of art of that time.

A court commission was a great opportunity for a painter: he was given costly paints such as lapis lazuli, gold water and other materials, and time was set aside for the work.

Commissions were usually connected with decorating manuscript books: after the text was copied, miniatures were painted for it. On a single manuscript the calligrapher, the painter, the illuminator and the bookbinder worked together for months, which is why such a book was very expensive.$en$ WHERE id = 362 AND md5(fact_uz) = '9965fe8413ad88f11b9462db2f0a3aca';
UPDATE fact_cards SET topic_en = $en$"Portrait of an Artist"$en$, question_en = $en$When did Behzod create the work “Portrait of an Artist”?$en$, fact_en = $en$I created my work “Portrait of an Artist” in 1487.$en$, detail_en = $en$The year 1487 was one year after I became head of the Herat library; that is, the work was created at the peak of my creativity.

The work itself is particularly interesting: it shows the artist himself at work. In medieval Eastern art such a subject is rare; usually rulers, warriors or literary heroes were painted. Depicting the labor of an artist shows respect for the profession.

In these same years I made miniatures for the manuscript of Sa'di's "Bustan", which was completed in 1488 and is among my most famous works today.$en$ WHERE id = 363 AND md5(fact_uz) = '1ef9aeba4b2b961d67b83e8fdb822422';
UPDATE fact_cards SET topic_en = $en$My Famous Work$en$, question_en = $en$Which of Behzod's portraits has been studied by Western scholars?$en$, fact_en = $en$My portrait “The Dervish of Baghdad” has also been studied by Western scholars.$en$, detail_en = $en$My works are kept in the world's major museums and libraries. In the British Library there is a manuscript of Nizami's "Khamsa" copied in 1494-1495; the scenes of "Layli and Majnun" and "Haft Paykar" in it are believed to be mine.

My portrait "The Dervish of Baghdad" is one of my most studied works. A dervish is a person who is not interested in worldly wealth and lives a simple life; in the portrait his character is shown through his clothes, facial expression and posture.

The work has also been studied by Western art historians and is cited as an example of Eastern portrait art.$en$ WHERE id = 364 AND md5(fact_uz) = '10410649d076a9274eaa8773c143f32a';
UPDATE fact_cards SET topic_en = $en$My Legacy$en$, question_en = $en$How are Kamoliddin Behzod's works recognized?$en$, fact_en = $en$My works are recognized as having enriched the treasuries of Eastern and Western art.$en$, detail_en = $en$My style directly influenced painters of later generations: in 1522 I moved to Tabriz and headed the court workshop there.

In this way the traditions of the Herat school passed to the Tabriz miniature painting of the Safavid period, and from it to the miniature painting of Mughal India. That is, one school spread to three countries.

My works are kept today in museums of various countries, and scholarly works have been written about them. The art of miniature painting continues in Uzbekistan today as well: modern masters work by studying this tradition.$en$ WHERE id = 365 AND md5(fact_uz) = '1a3d13f8fac5297a28777c4743c22840';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$Who was Saroymulkhanim's father?$en$, fact_en = $en$I was born in 1341, the daughter of Qazan Khan, the khan of the Chagatai. When I was five years old, my father was killed.$en$, detail_en = $en$My father Qazan Khan was a khan of the Chagatai; that is, I belonged to a house descended from Genghis Khan.

When I was five years old my father was killed, and this shaped my fate: although I was a khan's daughter, no power was left behind me.

But my origin did not lose its value. It was this lineage that later gave Amir Timur the title "Kuragan"; that is, my origin was added to his standing.$en$ WHERE id = 366 AND md5(fact_uz) = '690af7e8a824c111daac888b55fed8fb';
UPDATE fact_cards SET topic_en = $en$My Marriage to Timur$en$, question_en = $en$When did Amir Timur marry Saroymulkhanim?$en$, fact_en = $en$In 1370 Amir Timur married me.$en$, detail_en = $en$The marriage had political importance: Amir Timur himself was not descended from Genghis Khan, and marrying a khan's daughter strengthened his right to rule.

In that very year Timur took full power in Transoxiana. That is, the marriage coincided with his rise.

It was the beginning of a new life for me too: for nearly the next forty years I lived in the highest circle of the empire.$en$ WHERE id = 367 AND md5(fact_uz) = '1390a6f1dbf25d618dbab3b4c6425eb4';
UPDATE fact_cards SET topic_en = $en$The Title "Kuragan"$en$, question_en = $en$Why did Timur receive the title “Kuragan”?$en$, fact_en = $en$Because I was a khan's daughter, Timur married me and received the title “Kuragan”, meaning “the khan's son-in-law”.$en$, detail_en = $en$The meaning of the word "Kuragan" is simple, but the rule behind it was serious.

According to Mongol tradition, supreme power belonged only to a person descended from Genghis Khan. Amir Timur did not belong to this lineage, and this was a formal obstacle in his path.

Marrying a khan's daughter was a way around this obstacle. That is why this title was added when his name was spoken.$en$ WHERE id = 368 AND md5(fact_uz) = '14aec9d9a04215d2629b8367410badb8';
UPDATE fact_cards SET topic_en = $en$My Name "Bibikhanim"$en$, question_en = $en$By what name was Saroymulkhanim known among the people?$en$, fact_en = $en$Thanks to my intelligence I was considered the “senior lady” among the ladies, and among the people I became known by the name Bibikhanim.$en$, detail_en = $en$"Bibikhanim" is not an official title but a name that arose among the people. This difference is important: a title is given by the ruler, while such a name is given by the people.

The status of "senior lady" had a clear meaning in court order: a place at feasts, the order of address and a voice in decision-making depended on this status.

To this day the largest mosque in Samarkand is called by this name. That is, the name given by the people outlived the official title.$en$ WHERE id = 369 AND md5(fact_uz) = 'c1bc8b3902ad760185a09219f9b49aac';
UPDATE fact_cards SET topic_en = $en$State Affairs$en$, question_en = $en$How did Saroymulkhanim take part in state affairs?$en$, fact_en = $en$I took part in state affairs and also participated in military campaigns.$en$, detail_en = $en$Taking part in a military campaign was not unusual for a queen in that period: the court moved together with the ruler.

But taking part and governing are different things. I was given a voice in state affairs, and this depended on my origin and experience.

This tradition continued in the Timurid house: in the next generation Gawharshad Begum, the wife of Shahrukh Mirza, performed almost the same duty in Herat.$en$ WHERE id = 370 AND md5(fact_uz) = '2462cc483c02ed4da248faf706d12109';
UPDATE fact_cards SET topic_en = $en$My Madrasa$en$, question_en = $en$What did Saroymulkhanim have built in Samarkand?$en$, fact_en = $en$With the jewels left by my father I had a madrasa built in Samarkand and supported the education of students.$en$, detail_en = $en$The funds for building the madrasa were the jewels left by my father; that is, I spent my own property, not the treasury's.

This detail is important: it shows that the queen had independent property and could spend it as she wished.

A madrasa is not just a building: waqf property is set aside for it, and teachers and students are provided for. That is, money spent once works for dozens of years.$en$ WHERE id = 371 AND md5(fact_uz) = 'b263b179f50ecb6e2e640888b9c294bd';
UPDATE fact_cards SET topic_en = $en$Raising My Grandsons$en$, question_en = $en$To whom did Timur entrust the upbringing of his grandsons?$en$, fact_en = $en$Timur entrusted me with raising his grandsons, the princes Ulugbek, Muhammad Sultan and Khalil Sultan.$en$, detail_en = $en$The three grandsons, Ulugbek, Muhammad Sultan and Khalil Sultan, were the future rulers of the empire. Their upbringing was considered a matter of state.

Upbringing meant not only good manners but also education: language, writing, arithmetic, history and the basics of governing a state.

The result is known: Ulugbek later had an observatory built in Samarkand and became one of the greatest scholars of his time. Childhood education did not go to waste.$en$ WHERE id = 372 AND md5(fact_uz) = '726db8afea01fcf08f6b2873413e85e2';
UPDATE fact_cards SET topic_en = $en$The Bibikhanim Mosque$en$, question_en = $en$In which years was the Bibikhanim Mosque built?$en$, fact_en = $en$In my honor Timur had a huge Friday mosque built in Samarkand in 1399-1404; it is one of the largest monuments in Central Asia.$en$, detail_en = $en$The construction lasted five years and was one of Amir Timur's largest projects.

The building was very large for that time; building on such a scale was a test for the architects. That is why craftsmen from various lands worked on the construction.

It is no accident that the mosque is named after me: it shows how high my standing at court was.$en$ WHERE id = 373 AND md5(fact_uz) = '42e359e049956c68f6fddf3d7ee599d3';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When did Saroymulkhanim die and where was she buried?$en$, fact_en = $en$According to the account of Ibn Arabshah, I died in 1408; I was buried in the mausoleum next to my madrasa.$en$, detail_en = $en$The date of my death relies on the account of an author named Ibn Arabshah; that is, it is not an exact document but a writing of a later period.

Ibn Arabshah wrote a work about Amir Timur, and he was not favorable to the empire. Nevertheless, what he wrote is considered a valuable source: the testimony of the opposing side can also serve as evidence.

I was buried in the mausoleum next to the madrasa that I had built myself; that is, the building I raised during my life became my final resting place.$en$ WHERE id = 374 AND md5(fact_uz) = 'f1afc0733ab25f0132abdc3acc3ddd70';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$Who was Gawharshad Begum's father?$en$, fact_en = $en$I was born in 1379. My father was the Chagatai nobleman Ghiyasuddin Tarkhan.$en$, detail_en = $en$My father Ghiyasuddin Tarkhan was a Chagatai nobleman. "Tarkhan" is a title given to a nobleman with special privileges.

That is, I was no stranger to the court: my family already belonged to a circle close to power.

This origin shaped my later life. A nobleman's daughter could carry herself freely at court and take part in state affairs.$en$ WHERE id = 375 AND md5(fact_uz) = '28c8fd75b3d58026f85b5c2ca7ee0544';
UPDATE fact_cards SET topic_en = $en$My Marriage$en$, question_en = $en$Whom did Gawharshad Begum marry?$en$, fact_en = $en$In 1393 I married Timur's son Shahrukh Mirza.$en$, detail_en = $en$Shahrukh Mirza was the son of Amir Timur; that is, through marriage I entered the Timurid house.

At that time I was about fourteen years old; Amir Timur was still alive and the empire was at its strongest.

My husband later ruled the empire and moved the capital to Herat. In this way my life too became bound to Herat.$en$ WHERE id = 376 AND md5(fact_uz) = '9304a84f4dd0df7cf91ee3ea16d37acf';
UPDATE fact_cards SET topic_en = $en$My Children$en$, question_en = $en$Who were Gawharshad Begum's famous sons?$en$, fact_en = $en$Among my sons are the astronomer-ruler Ulugbek Mirza and the patron of the arts Baysunghur Mirza.$en$, detail_en = $en$My two sons left their mark in two different fields: Ulugbek in astronomy and mathematics, Baysunghur in book arts and calligraphy.

This is no coincidence: in our house, patronage of science and art was a family tradition.

Ulugbek had an observatory built in Samarkand, while Baysunghur set up a library in Herat. That is, two centers in two cities, and both came from one family.$en$ WHERE id = 377 AND md5(fact_uz) = '70c0216d49526f462576e0b4a37d8052';
UPDATE fact_cards SET topic_en = $en$Affairs of the Empire$en$, question_en = $en$Who managed the affairs of the empire when Shahrukh was occupied with learning?$en$, fact_en = $en$When Shahrukh was devoted to prayer and learning, I in practice managed the affairs of the empire and the divan.$en$, detail_en = $en$Such a situation occurs in medieval courts, but it is rarely recorded: the ruler's name stands on the official document, while the actual work may be in the hands of another person.

In my case this is openly known: the sources record that when Shahrukh was devoted to prayer and learning, I managed the affairs of the divan.

The divan was the central office of state administration: it dealt with taxes, documents, appointments and disputes.$en$ WHERE id = 378 AND md5(fact_uz) = '176c127ef66526ba8aad80013e09d21e';
UPDATE fact_cards SET topic_en = $en$Appointing Officials$en$, question_en = $en$What did Gawharshad Begum do in state administration?$en$, fact_en = $en$I took part in appointing governors and military commanders and in deciding rewards and punishments.$en$, detail_en = $en$The right of appointment is the most serious tool of power: whoever you put in a place, your decision is carried out there.

Deciding rewards and punishments is the second wing of governance. Together these two keep the machinery of state running.

For a woman to hold such authority was rare at that time. There are examples of this in our history: in ancient times Tomyris led an army, and in the Timurid house Saroymulkhanim took part in state affairs.$en$ WHERE id = 379 AND md5(fact_uz) = '581b12b8fb0ec485f8ea02ac1eab91e5';
UPDATE fact_cards SET topic_en = $en$My Madrasas$en$, question_en = $en$How many madrasas did Gawharshad Begum have built in Herat?$en$, fact_en = $en$I had two large madrasas built in Herat.$en$, detail_en = $en$Both madrasas were built in Herat, which at that time was the capital of the empire.

Building a madrasa is a long-term decision: waqf property is set aside for it, and it keeps working even when the ruler changes.

That is why a patron who builds a madrasa creates not just a building but a whole education system: teachers, students, a library and the source of income that supports them.$en$ WHERE id = 380 AND md5(fact_uz) = '527ce145d40f4318321fb1e9758bcd5c';
UPDATE fact_cards SET topic_en = $en$My Other Buildings$en$, question_en = $en$What other buildings besides madrasas did Gawharshad Begum have built?$en$, fact_en = $en$I had mosques, khanqahs, hospitals and caravanserais built.$en$, detail_en = $en$The list itself is interesting: a mosque for worship, a khanqah for travelers and dervishes, a hospital for the sick, a caravanserai for merchants.

That is, my buildings were not only religious. They were structures that supported the everyday life of the city.

Such a structure is typical of a medieval city: one patron would have several types of buildings built, and all of them were tied to one waqf system.$en$ WHERE id = 381 AND md5(fact_uz) = 'c9099bcc57a5b64d524cadefd2c8a1f4';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$How did Gawharshad Begum's life end?$en$, fact_en = $en$In 1457, at about the age of 80, I was executed by order of Abu Said Mirza.$en$, detail_en = $en$Eighty years was a very long life for that time; I saw the reigns of several rulers.

But the end was tragic: the struggle for the throne in the Timurid house did not pass me by either.

This is a familiar situation in dynastic states: when power changes, the influential people of the previous period come under threat. Neither my age nor my services could protect me.$en$ WHERE id = 382 AND md5(fact_uz) = '39f74a745ae9f48a8148c74a92c97142';
UPDATE fact_cards SET topic_en = $en$My Burial Place$en$, question_en = $en$Where was Gawharshad Begum buried?$en$, fact_en = $en$I was buried in the Baysunghur mausoleum next to the madrasa that I had built myself.$en$, detail_en = $en$The mausoleum is located next to the madrasa that I built myself; that is, the complex I created became my final resting place.

The mausoleum is named after my son Baysunghur: he died before me and was the first to be buried there.

There is nothing harder for a mother than to live after her child. I lived for decades more after him, and during that time I continued my building work.$en$ WHERE id = 383 AND md5(fact_uz) = 'c4a67cfe80544758b347715397afe317';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$What was Nodira's real name and who was her father?$en$, fact_en = $en$I was born in Andijan in 1792. My real name was Mohlaroyim, and my father was Rahmonqulbiy, the governor of Andijan.$en$, detail_en = $en$My father Rahmonqulbiy was the governor of Andijan and the elder brother of Olimkhan, the ruler of Fergana; that is, I was a girl from the ruling house.

That is why I was given a good education: literacy, the Arabic and Persian languages, and classical poetry. At that time, girls could receive such an education only in wealthy families.

I began writing poetry in my youth. Later I wrote under three pen names, "Nodira", "Komila" and "Maknuna"; for one poet to have three pen names is rare.$en$ WHERE id = 384 AND md5(fact_uz) = 'ed551e77f5c08dcba1a9368548f3bb1e';
UPDATE fact_cards SET topic_en = $en$My Marriage$en$, question_en = $en$Whom did Nodira marry?$en$, fact_en = $en$In 1807 I married Umarkhan, the governor of Margilan.$en$, detail_en = $en$Umarkhan had been appointed governor of Margilan by my uncle, Olimkhan, the ruler of Fergana.

After Olimkhan died in 1810, Umarkhan took the throne of Kokand and I became the khan's wife. He was also a poet: he wrote under the pen name "Amiriy" and gathered dozens of poets at his court.

What was special about our marriage is that both of us wrote poetry. It was exactly this that made the Kokand court a major literary center.$en$ WHERE id = 385 AND md5(fact_uz) = '6a276744cf9dbe082e1ea61449558fd6';
UPDATE fact_cards SET topic_en = $en$Ruling the State$en$, question_en = $en$Who governed the state after Umarkhan's death?$en$, fact_en = $en$After Umarkhan's death, in 1822 my son Muhammad Alikhan took the throne, but I governed the state mostly myself.$en$, detail_en = $en$When my son Muhammad Alikhan took the throne he was only fourteen years old, so the burden of state affairs fell on me.

I paid attention to construction, trade and education: I had madrasas, mosques, caravanserais and market stalls built, and I gathered poets and scholars at the court.

It was not usual for a woman to govern a state in that period. I did this work for twenty years, until 1842.$en$ WHERE id = 386 AND md5(fact_uz) = '714b4d370bbb8a50606e994d85699c88';
UPDATE fact_cards SET topic_en = $en$My Teacher Uvaysi$en$, question_en = $en$Which poetess did Nodira invite to the court as a teacher?$en$, fact_en = $en$I got to know the poetess Uvaysi and invited her to the court as a teacher.$en$, detail_en = $en$Uvaysi (1779-1845) was thirteen years older than me, and she was a poetess from Margilan, from a family of ordinary craftsmen.

I invited her to the court, and she taught poetry to me and to the other women at the court. Uvaysi wrote 269 ghazals, 29 muhammases, 55 musaddases and three epic poems.

A chain in which both teacher and student were poetesses is rare in our literature. It continued even after us: Dilshod Otin, and after her Anbar Otin.$en$ WHERE id = 387 AND md5(fact_uz) = '8a987edbadcc11a9660c8a3736c624bf';
UPDATE fact_cards SET topic_en = $en$My Building Work$en$, question_en = $en$What buildings did Nodira have built?$en$, fact_en = $en$I paid attention to the construction of markets and stalls, mosques and madrasas, and caravanserais; I had the Madrasai Chalpak and the Mohlaroyim madrasa built.$en$, detail_en = $en$Among the madrasas that I had built are the Madrasai Chalpak and the Mohlaroyim madrasa, named after myself.

Building a madrasa is not just putting up a building: waqf property is set aside for it, that is, a permanent source of income is established. Only then does the madrasa keep working even when the ruler changes, and students and teachers are provided for.

At the same time I had market stalls, mosques and caravanserais built. A caravanserai is a stopping place on a trade route; it revives trade and raises the city's income.$en$ WHERE id = 388 AND md5(fact_uz) = 'a7cf4878d75a76018dcc270857edc356';
UPDATE fact_cards SET topic_en = $en$My Pen Names$en$, question_en = $en$Under what pen names did Nodira write her poems?$en$, fact_en = $en$I wrote my poems under the pen names “Nodira”, “Komila” and “Maknuna”.$en$, detail_en = $en$The number of works I wrote under each pen name also differs: 333 ghazals as "Maknuna", 180 poems as "Nodira", and 19 ghazals as "Komila".

In classical poetry the pen name was placed in the last couplet of the ghazal; in this way the poet put a signature under the poem. For one poet to have several pen names is rare.

The meanings of the words are not accidental either: "Nodira" means rare, unique; "Komila" means perfect; "Maknuna" means hidden.$en$ WHERE id = 389 AND md5(fact_uz) = '6330bf251832ede00a73c01deeeb0a17';
