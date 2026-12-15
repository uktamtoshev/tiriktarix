-- heroes — inglizcha matn (1/3).
--
-- FAKT O'ZGARMAYDI: sana, ism va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator name_uz md5 bo'yicha ham tekshiriladi — id boshqa
-- yozuvga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE heroes SET name_en = $en$Amir Timur$en$, title_en = $en$Sahibqiran$en$, bio_en = $en$A great commander and statesman. In 1370 he founded a centralized state in Transoxiana, with its capital in Samarkand.$en$, greeting_en = $en$Peace be upon you, my child! I am Amir Timur, the Sahibqiran. Ask me about my state, my campaigns, Samarkand and my Code!$en$, portrait_caption_en = $en$Modern illustration (based on miniatures from the Zafarnama, made with the help of AI)$en$, biography_en = $en$## Birth and family
Amir Timur was born on April 9, 1336, in the village of Khoja Ilghar near Kesh (present-day Shakhrisabz). His father was Amir Muhammad Taragay, of the Barlas clan. [1][2]

## Coming to power
In the 1360s he began to take part in the struggles of the land. In 1370 he founded a centralized state in Transoxiana and chose Samarkand as its capital. [1][2]

## State and cities
In his time cities were fortified: walls were built around Karshi in 1365, Samarkand in 1370 and Kesh in 1380. Irrigation works, bazaars and craft workshops were built. In Samarkand the Bibi Khanum Friday Mosque and the Gur-i Amir mausoleum were built, and in Shakhrisabz the Aksaray Palace. [1][2]

## Campaigns
During his life he made many military campaigns. In 1395 he won a decisive victory over Tokhtamysh Khan. His empire later stretched from the borders of China to the Mediterranean Sea. [1]

## Building and trade
He developed trade on the Great Silk Road: he made the caravan routes safe and turned Samarkand into a trade center. He established diplomatic relations with European states. [2]

## End of his life
Amir Timur died in 1405; he was buried in the Gur-i Amir mausoleum in Samarkand. [1][2]$en$, summary_en = NULL WHERE id = 4 AND md5(name_uz) = 'b0f7cf88968ccc8312716046a28aec92';
UPDATE heroes SET name_en = $en$Mirzo Ulugbek$en$, title_en = $en$The Scholar King$en$, bio_en = $en$A great astronomer and statesman, the grandson of Amir Timur. He had an observatory built in Samarkand and compiled a table of 1018 stars.$en$, greeting_en = $en$Peace be upon you, dear child! I am Mirzo Ulugbek. Ask me about the stars, my observatory, my madrasas and science!$en$, portrait_caption_en = $en$Miniature of the period, about 1425-1450$en$, biography_en = $en$## Birth and upbringing
Mirzo Ulugbek was born on March 22, 1394, in the city of Soltaniyeh, during Amir Timur's military campaign. From the age of four his grandmother Saray Mulk Khanum and his grandfather Amir Timur took care of his upbringing; Amir Shah Malik was his tutor. Timur took his favorite grandson with him even on his travels. [1]

## Ruler of Samarkand
After Amir Timur's death Ulugbek became the governor of Samarkand and ruled Transoxiana for nearly forty years. In his time Samarkand became a center of science. [1][2]

## Circle of scholars
Ulugbek gathered around himself the leading scholars of his time: his teacher Qadizada Rumi, Ali Qushchi, who was called "the Ptolemy of his age", and the mathematicians and astronomers Ghiyasuddin Jamshid Kashi, Mansur Kashi, Birjandi and Miram Chalabi. [1]

## The observatory and the star catalog
On the bank of the Obirahmat stream in Samarkand he had a three-story observatory built, nearly 50 meters high. The scholars who worked there determined the positions of 1018 stars. The result of this work is the book "Ziji Jadidi Koragoni". Ulugbek's other works include "A Treatise on Determining the Sine of One Degree", "Risola of Ulugbek" and "History of the Four Uluses". [1]

## End of his life
In 1449 Ulugbek was killed by an assassin hired with the consent of his son Abdulatif. [1][2]$en$, summary_en = $en$ {"rows": [{"label": "Born", "value": "March 22, 1394, in the city of Soltaniyeh. His original name was Muhammad Taragay"}, {"label": "Who he was", "value": "A Timurid ruler, astronomer and mathematician. The grandson of Amir Timur and the son of Shahrukh Mirza"}, {"label": "Reign", "value": "On the throne of Samarkand from 1409. He ruled Transoxiana for nearly forty years and turned his capital into the science center of the East"}, {"label": "What he did", "value": "In 1424-1429 he had an observatory built in Samarkand; in his book \"Ziji Jadidi Koragoni\" he compiled a table of 1018 stars; he had three madrasas built, in Bukhara (1417), at the Registan in Samarkand (1417-1420) and in Gijduvan (1433)"}, {"label": "Death", "value": "October 27, 1449, as a result of a plot by his son Abdullatif. He was buried next to his grandfather Amir Timur in Gur-i Amir"}], "source": "National Encyclopedia of Uzbekistan; the 7th-grade textbook \"History of Uzbekistan\""} $en$::jsonb WHERE id = 5 AND md5(name_uz) = 'c4c8b008be3852c08825449818f553dd';
UPDATE heroes SET name_en = $en$Alisher Navoi$en$, title_en = $en$Nizomiddin Mir Alisher$en$, bio_en = $en$A great poet and thinker, the founder of the Uzbek literary language. The author of the "Khamsa" and "Khazoyin ul-Maoniy".$en$, greeting_en = $en$Peace be upon you, dear friend! I am Alisher Navoi. Ask me about my poems, the "Khamsa", our mother tongue and Herat!$en$, portrait_caption_en = $en$Miniature of the 15th century$en$, biography_en = $en$## Birth and family
Alisher Navoi was born on February 9, 1441, in the city of Herat. His original name was Nizomiddin Mir Alisher. His father Ghiyasuddin Bahodir was a man close to the Timurid court. [1][2]

## Education and friends
He was sent to school at the age of four. From his youth he studied Persian and Turkic poetry. Among his schoolmates was the future ruler Husayn Bayqara. In 1465-1469 he studied in Samarkand, at the madrasa of Fazlullah Abulays. [1]

## State service
In 1469 he was appointed keeper of the seal in the realm of Husayn Bayqara, in 1472 he became chief minister and received the title "Amiri Kabir". From 1487 he served for two years as governor of Astrabad. [1][2]

## His work
In 1483-1485 he created the "Khamsa", a work of five epic poems: "Hayrat ul-Abror", "Farhod and Shirin", "Layli and Majnun", "Sabai Sayyor", "Saddi Iskandariy". In his work "Muhokamat ul-Lugatayn" he proved the richness of the Turkic language by comparing it with Persian. He gathered his poems into four divans called "Khazoyin ul-Maoniy". In his Turkic poems he used the pen name "Navoi", and in his Persian poems the pen name "Foniy". [1][2]

## Charity work
He spent his income for the people: he had madrasas, ribats, mosques, khanqahs, bathhouses, bridges and reservoirs built or repaired. [1][2]

## End of his life
Alisher Navoi died on January 3, 1501, in his native city of Herat. [1][2]$en$, summary_en = NULL WHERE id = 6 AND md5(name_uz) = '4e63417f42560fb9f1bd622a8e8ecb9b';
UPDATE heroes SET name_en = $en$Muhammad al-Khwarizmi$en$, title_en = $en$Father of Algebra$en$, bio_en = $en$A mathematician and astronomer born in Khorezm. His work "Al-Jabr" gave rise to the science of algebra, and his name to the word "algorithm".$en$, greeting_en = $en$Peace be upon you! I am Muhammad al-Khwarizmi. Ask me about numbers, algebra and algorithms.$en$, portrait_caption_en = $en$Statue in Urgench, modern - photo: Adam Harangozo$en$, biography_en = $en$## Birth
Abu Abdullah Muhammad ibn Musa al-Khwarizmi was born in the land of Khorezm - his nickname comes from this. [1][2]

## In Baghdad
Al-Khwarizmi was one of the first organizers and most active members of the Academy of Mamun ("Bayt ul-Hikma") founded in Baghdad. Together with Ahmad al-Farghani he led the building of an observatory in Baghdad. [1]

## Work in astronomy
With the instruments of the observatory he studied the heavenly bodies and the globe of the Earth. The scholars under his leadership examined more than a thousand stars, made a map of their positions and determined the length of the circumference of the Earth. His work in astronomy is set out in the book "Zij". [1]

## Mathematics and the word "algebra"
The work that left his name in history is the treatise "Al-Jabr wal-Muqabala". From its word "al-jabr" the term "algebra" entered European languages. Because the scholar's name was turned into Latin as "Algoritmi", a sequence of calculation rules came to be called an "algorithm". [1][2]

## Geography
In the book "Surat al-Ard" he described the continents of Africa, Asia and Europe and the coordinates of the known cities and rivers. [1][2]

## End of his life
Al-Khwarizmi died in 850 in the city of Baghdad. [1]$en$, summary_en = NULL WHERE id = 11 AND md5(name_uz) = '470a6652c65aca0782a019b127616c60';
UPDATE heroes SET name_en = $en$Abu Rayhan al-Biruni$en$, title_en = $en$Encyclopedic Scholar$en$, bio_en = $en$A scholar born in the city of Kot in Khorezm. He wrote more than 150 works on astronomy, geography, history and mineralogy.$en$, greeting_en = $en$Peace be upon you! I am Abu Rayhan al-Biruni. Ask me about the stars, the measurement of the Earth and India.$en$, portrait_caption_en = $en$Engraving-style image, based on a 1973 stamp (not a portrait) - author: Michel Bakni$en$, biography_en = $en$## Childhood and teacher
Abu Rayhan al-Biruni was born on September 4, 973, in Qiyat (Kot), the ancient capital of Khorezm. He received his first education in his native city. The famous scholar Abu Nasr ibn Iraq taught him astronomy and mathematics. [1]

## First steps in science
Biruni carried out his first astronomical observations at the age of 17. His pen name comes from there: the word "berun" or "birun" means "outside". [1]

## Main works
During his life he wrote more than 150 scientific works. They deal with astronomy, geography, history, mineralogy and medicine. The most famous are: "Osor ul-Boqiya", about the calendars, holidays and year-counts of various peoples; "India", about the religion and customs of the people of that country; and also "Geodesy", "Mineralogy" and "Pharmacology". [1]

## His views on nature
His works on motion, sound, heat, light, magnetism and the structure of matter were of great importance for the development of the natural sciences. Biruni is considered one of the scholars who created the globe. [1]

## End of his life
Biruni died on December 13, 1048, in the city of Ghazna. According to sources, the titles of 152 of his books have not reached us, and only 27 have survived. [1]$en$, summary_en = NULL WHERE id = 12 AND md5(name_uz) = '974dcb089148d6651543b42751f256d3';
UPDATE heroes SET name_en = $en$Abu Ali ibn Sina (Avicenna)$en$, title_en = $en$Sultan of Physicians$en$, bio_en = $en$A physician and philosopher born in the village of Afshona near Bukhara. His "Canon of Medicine" was a textbook in Europe for centuries.$en$, greeting_en = $en$Peace be upon you! I am Abu Ali ibn Sina. Ask me about medicine, the "Canon of Medicine" and philosophy.$en$, portrait_caption_en = $en$Miniature-style image (not a portrait)$en$, biography_en = $en$## Birth
Abu Ali al-Husayn ibn Abdullah ibn Sina was born in the Hijri year 370 (980 CE) in the village of Afshona near Bukhara. [1]

## Education
From his youth he stood out for his sharp mind. He studied under an-Natili. At the age of ten he knew the Quran by heart, and at sixteen he was already a distinguished physician. Because he cured the emir of Bukhara, Nuh ibn Mansur, he won the right to use the rich library of the palace. [1]

## Journeys
In 1002 he left Bukhara and was in the cities of Urgench, Abivard, Nasa, Nishapur, Jurjan, Rayy, Isfahan and Hamadan. [1]

## Works
He worked in astronomy, philosophy, mathematics, physics, chemistry, medicine, logic, literature and mineralogy. It is known that he created more than 450 works on various sciences, of which 242 have reached us. The most famous are "Al-Qanun fit-Tibb" on medicine and "Kitab ash-Shifa", an encyclopedia of philosophy, logic and the natural sciences. He also wrote as a poet: he wrote epic poems, qasidas, ghazals and ruba'is, and set out medical instructions in verse. [1]

## Name and legacy
In the East he is known as "Shaykh al-Rais", and in the West as "Avicenna". [1]

## End of his life
Ibn Sina died in 1037 (Hijri 428), at the age of 57, in the city of Hamadan. [1]$en$, summary_en = NULL WHERE id = 13 AND md5(name_uz) = '89b09ea4959b939e65b7f9767b6d40e8';
UPDATE heroes SET name_en = $en$Imam al-Bukhari$en$, title_en = $en$Imam of the Hadith Scholars$en$, bio_en = $en$A hadith scholar born in Bukhara. His collection "Al-Jami as-Sahih" is considered one of the most authoritative sources of hadith science.$en$, greeting_en = $en$Peace be upon you! I am Muhammad al-Bukhari. Ask me about the science of hadith and my journeys.$en$, portrait_caption_en = $en$Stylized bust - modern image (not a portrait)$en$, biography_en = $en$## Birth and family
Imam al-Bukhari's original name was Abu Abdullah Muhammad ibn Ismail al-Bukhari. He was born on July 21, 810, in Bukhara. His father Ismail was one of the leading hadith scholars of his time; after his father died, his upbringing fell to his mother. [1]

## Education
From the age of five or six he began to learn and memorize hadiths. He learned from well-known hadith scholars such as al-Dakhili, Muhammad ibn Salam al-Paykandi and Muhammad ibn Yusuf al-Paykandi. [1]

## Journeys
When he reached the age of sixteen, he wrote down hadiths from the teachers of his homeland and set off for other lands. In 825 he went to Mecca, and in 827 to Medina. His journey to the cities of the Hijaz lasted six years. Then he went to Basra, Kufa, Baghdad, Syria and Egypt, and also to cities such as Merv, Balkh, Herat and Nishapur, where he learned from the scholars. [1]

## His main work
All his life he was busy collecting and organizing hadiths, sorting them into reliable (sahih) ones and weak ones. For this he studied the places where the narrators of a hadith lived and the dates when they were born and died. In all he collected about 600 thousand hadiths. He wrote more than twenty books; among them "Al-Jami as-Sahih" is the most reliable collection of hadiths, and "Al-Adab al-Mufrad" is an educational collection that gathers 1322 hadiths and reports. [1]

## End of his life
Al-Bukhari died on August 31, 870, in the village of Khartang near Samarkand. [1]$en$, summary_en = NULL WHERE id = 14 AND md5(name_uz) = '7b978dcb9fd730313451502752410f60';
UPDATE heroes SET name_en = $en$Jalaluddin Manguberdi$en$, title_en = $en$The Last Khwarazmshah$en$, bio_en = $en$The last ruler of the Khwarazmshah state. He fought against the Mongol invasion for more than ten years.$en$, greeting_en = $en$Peace be upon you! I am Jalaluddin Manguberdi. Ask me about my struggle against the Mongols.$en$, portrait_caption_en = $en$Scene of the crossing of the Indus River, manuscript miniature, 1596-1600$en$, biography_en = $en$## Birth and family
Jalaluddin Manguberdi was the son of Khwarazmshah Alauddin Muhammad. The sources give his year of birth differently: Ziyouz gives the year 1198, and the National News Agency of Uzbekistan gives 1199. His original name was Jalaluddin ibn Alauddin Muhammad. [1][2]

## Coming to the throne
In 1215 he was appointed governor and heir to the throne of the eastern provinces - Ghazna and the lands around it. After his father died, in 1220 he became the last ruler of the Khwarazmshah state. He ruled the state for about ten years. [1][2]

## The Battle of Parwan
In the Battle of Parwan near Ghazna he won a victory over the Mongol army - this was one of the few successes achieved against the army of Genghis Khan. After the battle, the commanders quarreled over the spoils and left his ranks. [1][2]

## The battle on the Indus
On November 25, 1221, in an unequal battle on the bank of the Indus River, he was surrounded, and with about four thousand fighters who remained he crossed the river and got away. [1][2]

## End of his life
His struggle against the Mongols lasted more than ten years. In 1231 he was killed in a mountainous land by unknown people. In 1998 the 800th anniversary of his birth was widely celebrated in Uzbekistan. [1][2]$en$, summary_en = NULL WHERE id = 15 AND md5(name_uz) = '5ac924e68c8e0b57bafa0ad0f3908a9b';
UPDATE heroes SET name_en = $en$Zahiriddin Muhammad Babur$en$, title_en = $en$Poet and Commander$en$, bio_en = $en$A Timurid prince born in Andijan. The author of the "Baburnama" and the ruler who founded the Mughal state in India.$en$, greeting_en = $en$Peace be upon you! I am Zahiriddin Muhammad Babur. Ask me about Andijan, the "Baburnama" and India.$en$, portrait_caption_en = $en$Miniature from the "Baburnama", 1598: Babur in Kunduz (1511) - a depiction famous for its likeness to Babur$en$, biography_en = $en$## Birth and family
Zahiriddin Muhammad Babur was born on February 14, 1483, in Andijan. His father was Umar Shaykh Mirza, the governor of Fergana, and his mother was Qutlugh Nigar Khanum. His youth was spent in Andijan. [1][2]

## The throne of Fergana
After his father died, in 1494, at the age of twelve, he ascended the throne of Fergana. He tried several times to take Samarkand; in 1497, after a siege of seven months, he captured the city, but in 1501 he lost it again. [1]

## Kabul
From 1504 he moved to Afghanistan and took Kabul and Ghazna. There he built gardens and structures and showed himself to be a capable ruler. [1]

## India
From 1519 he began campaigns toward India. In 1526, at the Battle of Panipat, he defeated the army of Ibrahim Lodi, the sultan of Delhi, and founded the Mughal empire in India. [1][2]

## His work
The "Baburnama" is his autobiography written in his own language: about the cities he saw, plants, people and the events of the time. The work is considered one of the rare treasures of world literature. Babur also compiled a divan; it gathers his ghazals, ruba'is and other poems. In 1521 he wrote the work "Mubayyin". Because most of his life was spent far from his homeland, longing for the homeland often appears in his poems. [1][2]

## End of his life
Babur died on December 26, 1530, in Agra. According to his will, he was later moved and buried in the Garden of Babur in Kabul. [1]$en$, summary_en = NULL WHERE id = 16 AND md5(name_uz) = 'ac6aa1de45a2d84fb8decd14aa3c7863';
UPDATE heroes SET name_en = $en$Abdulla Qodiriy$en$, title_en = $en$Founder of the Uzbek Novel$en$, bio_en = $en$A writer born in Tashkent. "O'tkan kunlar" is the first novel in Uzbek literature. He fell victim to the repressions in 1938.$en$, greeting_en = $en$Peace be upon you! I am Abdulla Qodiriy. Ask me about "O'tkan kunlar", my journalism and my times.$en$, portrait_caption_en = $en$Photograph, before 1938$en$, biography_en = $en$## Birth and family
Abdulla Qodiriy was born on April 10, 1894, in Tashkent, in a gardener's family. Because the family was poor, he worked from the age of twelve. [1][2]

## Education
First he studied for two or three years at an old-style school, then at a Russian school. From 1912 he worked as a clerk in a trade office. In 1924 he studied at a journalism course in Moscow. [1]

## Beginning of his writing
His first works were printed in 1913-1914 in the publications "Sadoi Turkiston" and "Oyina". In 1915 he wrote the drama "Baxtsiz kuyov". He published his humorous works under the pen name "Julqunboy". [1][2]

## Novels
"O'tkan kunlar" is the first novel in Uzbek literature. It was first published in 1922 in the journal "Inqilob", and then in 1925-1926 as three books. His second historical novel, "Mehrobdan chayon", was published in 1928. In 1934 he wrote the novella "Obid ketmon". [1][2]

## End of his life
He was arrested on December 31, 1937, and executed in Tashkent on October 4, 1938. His works began to be republished from 1956, and his name was cleared. [1][2]$en$, summary_en = NULL WHERE id = 17 AND md5(name_uz) = 'e2894819a88a6eb99ae1bc77c4ddf617';
UPDATE heroes SET name_en = $en$Ahmad al-Farghani$en$, title_en = $en$Interpreter of the Stars$en$, bio_en = $en$A great astronomer born in Fergana. He worked at the "Bayt ul-Hikma" in Baghdad and built an instrument for measuring the water of the Nile. In Europe he was known as "Alfraganus".$en$, greeting_en = $en$Peace be upon you! I am Ahmad al-Farghani. Ask me about the stars, observatories and my measuring instrument on the Nile!$en$, portrait_caption_en = $en$His statue in Fergana, modern (not a portrait)$en$, biography_en = $en$## My birth
The Fergana Valley has long been a land of farming and crafts; I was born here.

The name "al-Farghani" in my name points to the land where I was born. Not much information has been preserved about my youth, but it is known that in the 9th century many gifted young people from Transoxiana and Khorezm went to Baghdad, the capital of learning of that time. I too went this way, and I spent most of my life in Baghdad and Egypt. [1]

## My work in Baghdad
The "Bayt ul-Hikma" was founded in the time of Caliph Mamun, and it was a center of learning that joined a library, a school of translation and an observatory.

I worked there together with my countryman Muhammad al-Khwarizmi. At the center, books in Greek, Indian and Persian were translated into Arabic, and old scientific data were checked with new observations. The astronomy group regularly observed the motion of the Sun and the stars. It was precisely thanks to this team work that the 9th century was a time of rise for science in the East. [1]

## Observatories
An observatory is a special building meant for the regular observation of heavenly bodies. To build it, the place must be chosen correctly and the instruments set up accurately.

I took part in the work of the observatories in Baghdad and Damascus. There, observations were made with sundials, astrolabes and other measuring instruments. The results of the observations were written down and entered into tables. Thanks to such regular work, it became possible to check the calculations of earlier scholars and correct their mistakes. This tradition was later continued at the Ulugbek Observatory. [1]

## Ptolemy's table
Claudius Ptolemy was a Greek astronomer who lived in the 2nd century CE; his work "Almagest" was the main book of astronomy for centuries.

We compared the data in his star table with our own observations. It turned out that some values had changed with the passing of time or were inaccurate, and they were corrected. This work shows an important rule of science: even the information in the most respected book must be checked. Our corrections became a more accurate basis for the astronomers of the next generation. [1]

## Solar eclipse
A solar eclipse is when the Moon passes between the Earth and the Sun and blocks its light. To predict this event in advance, the motion of the Moon and the Earth must be calculated accurately.

In those days an eclipse frightened many people. Calculating and predicting it in advance showed how far astronomy had developed. Such calculations were based on the "zij" tables. Today eclipses are calculated hundreds of years ahead - but the beginning of this work goes back to the labor of the medieval astronomers. [1]

## The shape of the Earth
That the Earth is round was not a disputed question for the scholars of the 9th century - the Greek scholars knew it too, and we confirmed it by calculation and observation.

The proofs are simple: when a ship sails away at sea, first its hull and then its sail disappear from sight; in a lunar eclipse the shadow of the Earth is always round; the height of the stars is different in different cities. In my book I also wrote about the size of the Earth and the climate zones. This information later reached Europe and influenced ideas about geography there. [1]

## The Nile gauge
The Nile River was the basis of Egyptian farming: every year the water rose and brought fertile silt to the fields. Knowing in advance how much the water would rise was necessary for planning the harvest.

I led the construction of such a structure, a nilometer, on Roda Island near Cairo. It consists of a measuring scale set on a central column, and the water level was read from it. The structure was built so solidly that it has been preserved to this day and is shown in Cairo as a historical monument. [1]

## My name in Europe
"Alfraganus" is the Latin form of my attributive name "al-Farghani".

In medieval Europe the names of eastern scholars were changed in this way: Ibn Sina became Avicenna, al-Khwarizmi became Algoritmi, Ibn Rushd became Averroes. After my books were translated into Latin, this name spread widely in European scientific literature and was used for centuries. In this way the name of a scholar born in Fergana became familiar in European universities. [1]

## My works
My surviving works are devoted mainly to astronomy and measuring instruments.

The most famous is the "Book on Celestial Motions and the General Science of the Stars"; it is briefly called "Elements of Astronomy". Because the book is written simply and in order, it was convenient as a textbook: it sets out the structure of the Earth and the sky, the climate zones and the motion of the planets. In the "Book on Making the Astrolabe" the structure of the instrument and how to use it are explained. "Calculation of the Seven Climates" is about geography. [1]

## My memory
In 1998, with the participation of UNESCO, the 1200th anniversary of my birth was celebrated internationally.

On this occasion scientific conferences were held in the Fergana Valley, and my works were translated into Uzbek. In the city of Quva, in the land where I was born, a statue of me was set up and a memorial park was created. In Cairo too, near the nilometer on the bank of the Nile, there is a memorial sign connected with my name. Several educational institutions in Tashkent also bear my name. [1]

## Latin translations
In the 12th century in Europe the translation of scientific books from Arabic into Latin became widespread - especially in the Spanish city of Toledo.

My book "Elements of Astronomy" was translated into Latin twice in this period. After that, the work became one of the main manuals of astronomy in European universities and was taught for several centuries. The book was later also published in printed form. In this way the knowledge of eastern scholars passed into Western science. [1]

## In Dante's works
Dante Alighieri was an Italian poet who lived in the 13th-14th centuries, the author of the "Divine Comedy".

When his works describe the heavenly bodies and the structure of the universe, they rely on the astronomical knowledge known at that time. Researchers write that Dante used information from my book - at that time "Elements of Astronomy" was one of the most widespread manuals in Europe. This is a good example of how science knows no borders: the calculations of a scholar born in Fergana were reflected in the lines of an Italian poet. [1]

## Columbus's calculations
When Columbus planned to sail to India from the west, he relied on calculations about the size of the Earth.

Researchers write that he used the information on the size of the Earth from my book, but he misunderstood the unit of measurement and thought the Earth was smaller than it really is. For this reason, where he expected to reach Asia, he came upon a new continent. This event shows how important it is in science to define the unit of measurement precisely. [1]

## My work on the astrolabe
The astrolabe is an instrument made of copper or brass, with rotating parts and scales.

With it one could measure the height of a star or the Sun above the horizon, and in this way determine the time, find the geographic latitude of a place and mark the direction of the qibla. In a separate book I set out the structure of this instrument, how it is made and the rules for using it. The astrolabe was the most multi-purpose scientific instrument of that time; travelers, sailors and astrologers used it. [1]

## Calculation of the planets
In my book I gave calculations of the distances to the planets and their sizes.

These calculations were based on the ideas of that time - the view that the Earth stands in the center - and they differ from today's accurate data. But what matters is not the result itself: the attempt to calculate such questions at all, that is, to regard the sky as something that can be measured, was a big step for that time. Later generations worked on this basis and achieved more accurate results. [1]

## The crater on the Moon
Craters and relief features on the Moon are named after scholars who left a mark on science; these names are approved by the International Astronomical Union.

The crater dedicated to me is called "Alfraganus" - this is my name in Europe. On this list there are also the names of our countrymen al-Khwarizmi, al-Biruni and Ulugbek. The names of scholars who once observed the sky are preserved today on the bodies in that same sky. [2]

## My 1200-year celebration
The anniversary events were held in 1998, and foreign scholars also took part in them.

Memorials and parks were created in the cities of Fergana and Quva, scientific conferences were held, and books about my works and my life were published. Information about me was included in school textbooks. The aim of such anniversaries is to awaken in today's young people an interest in science by remembering the scholars of the past. [2]$en$, summary_en = NULL WHERE id = 18 AND md5(name_uz) = '8e00597ee790e310c7a9e40122c46a7c';
UPDATE heroes SET name_en = $en$Abu Nasr al-Farabi$en$, title_en = $en$The Second Teacher$en$, bio_en = $en$A philosopher and musicologist born in Farab. He was called the "Second Teacher" after Aristotle. He wrote more than 160 works.$en$, greeting_en = $en$Peace be upon you! I am Abu Nasr al-Farabi. Ask me about philosophy, music and the paths of knowledge, and I will answer.$en$, portrait_caption_en = $en$Later painting, author unknown (not a portrait)$en$, biography_en = $en$## My birth
The city of Farab (Otrar) is located on the bank of the Syr Darya, and it was one of the large centers of trade and learning on the Great Silk Road. Today this area is part of Kazakhstan.

My father was in military service. There is information that Farab had a large library - my interest in learning awoke in my youth in this environment. Later I set out on long journeys in search of knowledge, and I spent most of my life in Baghdad, Aleppo and Damascus. [1]

## The "Second Teacher"
The Greek philosopher Aristotle was honored in the East as the "First Teacher", because he created the foundations of logic and the natural sciences.

They called me "Muallim as-Sani" - the "Second Teacher", because I explained his difficult works with commentaries and made them understandable, and developed philosophy with my own teaching. This title was not given by itself: it was recognized by later scholars, including Ibn Sina. In Eastern philosophy few people were given such high praise. [1]

## My studies
In those days a student would receive knowledge from one teacher and then set out to look for another - every city had its own strong side.

I received my first education in my native land, then I studied in Tashkent, Bukhara and Samarkand. Later I went to Baghdad, where I studied logic and Greek philosophy in depth. My education lasted all my life: I did not consider gaining knowledge something that ends at a certain age. [1]

## My journeys
My life passed in travel: I was in Baghdad, Isfahan, Hamadan, Rayy, and later in Aleppo, Damascus and Egypt.

In Baghdad I worked on logic and philosophy, and a circle of students formed around me. In Aleppo I lived at the court of the ruler Sayf al-Dawla. Every city gave me new books, new teachers and people to talk with. Such journeys were usual for the scholars of that time - knowledge was not gathered in one place, it had to be sought out. [1]

## Languages
The sources write that I knew many languages; this information is given differently in different sources.

What is certain is that I knew Arabic, Persian and Turkic languages, and also Greek - the fact that I studied Greek philosophy from the original text shows this. Knowing languages gave me the chance to read without a translator and to talk directly with scholars of different peoples. In my work "Ihsa al-Ulum" I placed the science of language first in the classification of the sciences: to express a thought clearly, one must first know the language. [1]

## My sciences
In the Middle Ages the sciences were not divided as strictly as they are today - a scholar worked on several fields at the same time.

Besides philosophy and logic, I also worked on questions of arithmetic, geometry, astronomy, music theory, physics, optics and medicine. I tried to show the place of each science and its connection with the others. In my view, the sciences are not cut off from each other: mathematics serves music theory, and logic serves all the sciences. [1]

## The number of my works
Most of my works were written in the form of a risala - that is, a short scientific work devoted to one question.

Their total number is given as more than 160, but only about forty have reached us. The titles of the rest are known because they are mentioned in the works of later scholars. Among the surviving works are "The Virtuous City", "Ihsa al-Ulum", "Kitab al-Musiqi al-Kabir" and commentaries on the works of Aristotle. They have been translated into many languages. [1]

## The science of music
"Kitab al-Musiqi al-Kabir" ("The Great Book of Music") is my largest work devoted to music theory.

In it I analyzed on a scientific basis the nature of sounds, the structure of melody and musical instruments: I explained by mathematical means the connection between the length of a string and the pitch of the sound. The book also describes the musical instruments of the East of that time. The sources contain information that I myself was also a skilled musician. This work is considered one of the main sources of Eastern musicology. [1]

## My death
I spent the last years of my life in Damascus and died here in 950.

According to the sources, I lived a simple life: although I lived at a ruler's court, I did not strive to gather wealth and spent my days with learning. The ruler Sayf al-Dawla himself took part in the funeral. My works were copied and preserved by my students and later scholars; thanks to this they reached Ibn Sina and the generations after him. [1]

## My name
My full name is Abu Nasr Muhammad ibn Muhammad al-Farabi. The attributive name "al-Farabi" in it is taken from the name of my native city Farab.

The city of Farab is located on the bank of the Syr Darya, and it is also known by the name Otrar. Giving a name this way was the custom of that time, and today it lets us know where scholars were from. This city was one of the large centers on the Great Silk Road; its ruins are still being studied by archaeologists today. [1]

## The Virtuous City
The full title of the work is "The Book on the Views of the Inhabitants of the Virtuous City". In it I wrote about what a just society should be like.

In my opinion, a city is like a living organism: the whole body is healthy only when every member does its own task. In the virtuous city people help each other, craft and learning are valued, and the leader is the most learned and just person. I also described the opposite kinds of society: in them people chase only after wealth or fame. This work is the most famous example of Eastern social philosophy. [1]

## My commentaries on Aristotle
Aristotle's works were written in ancient Greek and were very difficult; to understand them an explanation was needed.

I wrote commentaries on his works on logic, metaphysics, natural philosophy and ethics: I explained the text part by part and gave examples. The result of this work was that scholars of the next generation learned Greek philosophy through my commentaries. Ibn Sina wrote down that he understood the "Metaphysics" with the help of my commentary. A good explanation is itself proof that it is scientific work. [1]

## Classification of the sciences
"Ihsa al-Ulum" means "Classification of the Sciences". In this work I divided all the sciences of my time into groups.

The classification is as follows: the science of language, logic, mathematics (arithmetic, geometry, astronomy, music), natural science and theology, and then the sciences about society. For each of them its subject and its connection with the other sciences are shown. Such a classification helped in drawing up study plans: it became clear which science should be learned after which. The work was translated into Latin and influenced the system of sciences at European universities. [2]

## The science of logic
Logic is the science of the rules of correct thinking and drawing conclusions. It makes it possible to determine which judgment is correct and which is wrong.

I wrote many treatises on logic and regarded it as the foundation for all the sciences: a person who does not know logic can be deceived in an argument or come to a wrong conclusion. That is why they also called me the "teacher of logic". In today's language, logic is the skill of critical thinking, and it is needed in every age. [1]

## On happiness
In my treatise "On Attaining Happiness" I wrote about what the highest goal of a human being is.

In my opinion, happiness is not in wealth or rank: they are passing and do not give satisfaction by themselves. A person reaches true happiness through two things - gaining knowledge and making good conduct a habit. Knowledge helps in understanding the world, and good conduct helps in living rightly among people. Both of these come through practice: a person who has done one good deed does not yet become good, it must be repeated. [1]

## The ruler's respect
Sayf al-Dawla was the ruler of Aleppo (in present-day Syria), and he was famous as a patron of learning and the arts. Poets, scholars and musicians gathered at his court.

He invited me and showed me special honor. According to the sources, I was not interested in the splendor of the court and took from the allowance set for me only as much as was enough for my daily needs. I spent most of my time on writing and talking with students. The ruler's respect allowed me to work in peace - for a scholar of that time this was a great opportunity. [1]

## My memory
The Kazakh National University named after al-Farabi in Kazakhstan is one of the largest universities in the country; the ruins of my native city Otrar are also in that land.

In Uzbekistan too my name is honored: my works have been translated into Uzbek and published, information about my life has been included in school textbooks, and streets and educational institutions in Tashkent bear my name. And the title "Second Teacher" remains to this day one of the highest ratings in the history of science. [2]$en$, summary_en = NULL WHERE id = 19 AND md5(name_uz) = '1f81af9f80981b3b54a8eb4f42276c87';
UPDATE heroes SET name_en = $en$Cholpon$en$, title_en = $en$Poet of the Awakening$en$, bio_en = $en$A poet and writer born in Andijan. His real name was Abdulhamid Sulaymon ugli. He is famous for his novel "Night and Day" and his poetry collections.$en$, greeting_en = $en$Hello! I am Cholpon. Ask me about my poems, my novel "Night and Day" and my times.$en$, portrait_caption_en = $en$Uzbekistan postage stamp, 1997 (based on a photograph)$en$, biography_en = $en$## My Birth
Andijan is one of the large cities of the Fergana Valley. I was born here, in a merchant family.

My real name is Abdulhamid Sulaymon ugli. My childhood passed among the gardens and irrigation canals of the valley; scenes of nature appear often in my poems later on. Our family respected books, and my father even wrote poems himself from time to time - this atmosphere awakened a love of literature in me. [1]

## My Education
First I studied at a madrasa, a traditional place of learning, and then at a Russian-style school.

At the madrasa I learned Arabic, classical literature and religious subjects; at the Russian school, secular subjects, geography and the Russian language were taught. Two kinds of education let me see two worlds: on one side the classical poetry of the East, on the other European literature. Later I got to know world literature through the Russian language and made translations. [1]

## My Pen Name
"Cholpon" is the name of a star that shines brightly in the sky before dawn (it is also called the star Zuhra).

I did not choose this pen name for nothing: the Cholpon star announces that the night is ending and dawn is breaking. It is tied to the main theme of my poetry - the hope of awakening and renewal. That is why my first poetry collection was also called "Awakening". It is rare for a pen name to express its owner's purpose so exactly. [1]

## My Poetry Collections
My poems are gathered in four main collections: "Awakening", "Springs", "Secrets of Dawn" and "Sound".

The very names of the collections show the direction of my work: awakening, a clear spring, dawn - all of these are symbols of renewal and hope. In my poems I wrote about the homeland, freedom, the beauty of nature and the worth of the human being. My style was new for that time: alongside the classical aruz meter I also used free verse, and I preferred simple expression close to the language of the people. [1]

## "Night and Day"
"Night and Day" is my largest work of prose. It is written in the form of a novel.

At the center of the work is the fate of Zebi, an ordinary village girl. Through her story I showed the society of the colonial period, the lack of rights and the helpless state of people. The "night and day" in the title of the novel means contrast: darkness and light, old and new. The work is rich in language and vivid in description; today it is considered one of the best examples of Uzbek prose and is taught in school. [1]

## My Short Stories
In my short stories I tried to portray the everyday life and inner feelings of ordinary people.

In the story "The Baker Girl" are the work and dreams of a girl who makes her living baking bread; in "On Moonlit Nights" a scene of nature is given together with the mood of the hero; and "A Tulip in the Snow" is about how hope can live even in hard conditions. My stories are short, but their imagery is strong: I tried to paint a scene in a few sentences. This style is the result of my experience in moving from poetry to prose. [1]

## My Plays
Besides poems and prose, I also wrote works for the stage - in those days the theater was one of the most effective ways to reach the people.

My works such as "Yorqinoy", "The Murderer" and "The Shepherd's Love" were staged. They raise the themes of old customs, the lack of rights of women and the striving for a new life. Writing for the theater demands special skill: the text must be spoken on stage and reach the audience at once. Later I used this experience in my work on prose too. [1]

## My Contemporaries
The three of us worked in three different fields: Qodiriy in the novel, Fitrat in drama and scholarly prose, and I mostly in poetry.

Each of our paths was different: Qodiriy founded the art of the novel, Fitrat created scholarly and dramatic works, and I brought a new tone to poetry. We read each other's works and met at literary gatherings. All three of us became victims of repression in 1938, and for many years our names were not mentioned. Today the works of all three of us are taught together in school. [1]

## The End of My Life
In 1937-1938, many writers, scholars and teachers were unjustly accused and became victims of repression. I was among them.

My works remained banned for decades: they were removed from libraries, and my name was not mentioned in textbooks. In 1956 my name was cleared, and from the end of the 1980s my works began to be published widely. Today, on August 31 - the Day of Remembrance of the Victims of Repression - those who died in those years are remembered. [1]

## My Legacy
Although my works were not published for a long time, they were not lost: manuscripts and old editions were preserved by people.

From the end of the 1980s my poems and novels began to be printed again, and scholarly works were written about them. Today my works are taught in school and university programs, and songs have been composed to my poems. During the years of independence my work was honored with the Alisher Navoi State Prize. [1]

## My First Appearances in the Press
My first poems and articles were printed in the newspaper "Sadoi Turkiston", published by the Jadids - I was seventeen years old at that time.

This newspaper came out in Tashkent and called the people to enlightenment. For a young author, being printed in such a publication was a great event: it meant that his voice had begun to be heard. From then on I wrote regularly and never broke my tie with the press. The Jadid publications played a great role in the appearance of a new generation of writers. [1]

## My Translations
Translation means carrying the literature of one people over to another; it demands work no less than creative writing.

I translated Shakespeare's tragedy "Hamlet" into Uzbek - at that time this work was something new for the Uzbek stage. I also translated samples of Russian literature. Working on translation helped me widen the possibilities of my own language: to express a complex idea from a foreign work accurately in Uzbek, I had to look for new expressions. [1]

## My Years in Moscow
A drama studio had been opened specially: its task was to train professional actors for the Uzbek theater.

Young Uzbek actors were trained at the studio; I wrote texts for them and made translations. In Moscow I got to know Russian and world theater closely and saw new methods of the stage arts. This experience later came in handy for my own plays and translations. The actors trained in those years later grew into well-known figures of the Uzbek theater. [1]

## About My Father
My father Sulaymonqul was engaged in trade, but his interest in literature was strong, and he wrote poems himself from time to time.

At home we had the divans of classical poets; my father read them aloud. It was these evenings that awakened a love of poetry in me. My father did not oppose my writing; on the contrary, he supported it. An example seen in the family in childhood often shows the way for a whole life. [1]

## My Rehabilitation
In 1956 my name was officially cleared - that is, the accusations were found to be groundless.

But my works did not return at once: they began to be published widely only from the end of the 1980s. In that period literary scholars studied my work anew, and my manuscripts were collected and prepared for publication. When my books came out, they spread quickly - readers were eager to know literature that had been forbidden for many years. [1]

## The State Prize
The State Prize of the Republic of Uzbekistan named after Alisher Navoi is one of the most prestigious awards in the country in the fields of literature and art.

In the first years of independence my work was honored with this prize. This prize was recognition not only for me but for a whole generation - for the writers who became victims of repression and whose names were not mentioned for many years. In this way a gap in the history of literature was filled. [1]

## The Publishing House Named After Me
A publishing house in Tashkent that publishes literature for children and teenagers bears my name.

This publishing house prints fairy tales, poetry collections, study guides and translations of world children's literature. The choice of the name is symbolic: "Cholpon" is the morning star, and childhood is the dawn of a person. In addition, streets, schools and libraries in Andijan and other cities are named after me. [2]$en$, summary_en = NULL WHERE id = 20 AND md5(name_uz) = '568e186aa48329f98889022053c80db2';
UPDATE heroes SET name_en = $en$Abdulla Oripov$en$, title_en = $en$Author of the National Anthem$en$, bio_en = $en$A poet born in Kashkadarya. He wrote the text of the State Anthem of the Republic of Uzbekistan. He translated Dante's "Divine Comedy" into Uzbek.$en$, greeting_en = $en$Hello! I am Abdulla Oripov. Ask me about my poems, the text of the anthem and my translations.$en$, portrait_caption_en = $en$Photo - from the 2021 Uzbekistan postage stamp$en$, biography_en = $en$## My Birth
My birthday is March 21, which is the day of Navruz. My village, Nekoz, is located in the Koson district of the Kashkadarya region.

The year I was born was the year the war began, and my childhood fell in a hard time. Village life, work in the fields and the everyday life of ordinary people - all of this later entered my poems.

I finished school in 1958 with a gold medal. The theme of the homeland holds a central place in my work, and it began precisely in this village, in this childhood. [1]

## My Education
I graduated from the university with honors; my field was Uzbek philology, and my specialty was journalism.

My student years helped me enter the literary world: poetry evenings were held at the university, and young writers gathered. My first poems were printed in the press during this very period.

Journalism training taught me to write clearly and understandably - this comes in handy in poetry too. Right after graduating, I started work as an editor at the "Yosh Gvardiya" publishing house. [1]

## The State Anthem
The law on the anthem was adopted on December 10, 1992 - that is, from this day the text received the status of an official state symbol.

Writing the text of an anthem is a special responsibility: it must be short, easy to memorize and speak in the name of the whole people. It brings together the themes of the homeland, independence and faith in the future.

It is also taken into account that the text will be set to music - every syllable must fit the melody. The anthem is performed at official events, on holidays and at international competitions; every schoolchild in the country knows it. [1]

## My Poetry Books
The list of my collections is long: besides those named, there are "My Spirit", "Memories", "The Wind of My Land", "Amazement", "The Fortress of Salvation", "The Sorrow of the Years", "The Hajj Notebook" and others.

The very names of the books show the direction of my work: they are simple and sincere. In my poetry the themes of mother, homeland, kindness and conscience hold the main place.

My style is easy to understand: I preferred clear and deep expression to complicated images. This is exactly what allowed my poems to reach a wide readership. [1]

## My Epic Poems
I have three epic poems: "The Road to Paradise", "Ranjkom" and "Sahibqiran". They are completely different from each other - the first is philosophical, the second is about modern life, and the third is historical.

An epic poem is a large poetic work; it has a plot and heroes. Writing an epic poem demands long labor: you have to study the material, build the structure and carry a long text in one tone.

"Sahibqiran" is about Amir Timur, and it was written during the years of independence - a time when we turned back to our history. Later, on this basis, I also created a poetic drama. [1]

## My Stage Work
The drama was created on the basis of my epic poem of the same name - that is, one material became first an epic poem and then a stage work.

A poetic drama is a stage work written in verse; its dialogues are also in poetic form. This genre demands special skill from actors: the text must sound natural, but the meter must be kept.

Turning to the figure of Amir Timur was part of the process of rethinking our history in the independence period. And the stage gives poetry a new possibility: even a person who does not read it will hear it in the theater. [1]

## My Translations
The list of what I translated does not end with those named: I also translated into Uzbek the poems of the Ukrainian poet Lesya Ukrainka and the Karachay poet Kaysyn Kuliev.

The "Divine Comedy" is one of the most complex works of world literature: it is in verse, consists of three parts - "Hell", "Purgatory" and "Paradise" - and has philosophical content. Translating it took years.

Such work widens the possibilities of the Uzbek language: to convey a complex idea from a foreign work, one has to look for new expressions. In this way the translator also enriches his own language. [1]

## My Titles
"Hero of Uzbekistan" is the highest title in the country; it is given for special services, and it was given to me in 1998.

Besides this, in 1994 I was awarded the Order of "Friendship," and in 2015 the Order of the "Star of Italy" of the state of Italy - this was foreign recognition.

But for a poet the greatest reward is something else: that his poem is memorized and lives in people's hearts. Many of my poems are taught in school and sung as songs. [1]

## My Awards
The Alisher Navoi State Prize is one of the most prestigious awards in the fields of literature and art. It is given for a specific work that has been created - that is, it is not for general service but an assessment of concrete work.

The prize named after Hamza was considered the highest literary prize in Uzbekistan in the Soviet era; later it was abolished, and the prize named after Navoi became the main one in its place.

Awards are important for a poet, but they are not the goal of creative work - the goal is to reach the reader and make him think. [1]

## The End of My Life
My death took place abroad - in Houston in the USA; I was undergoing treatment there. I was brought to Tashkent and buried in the Chigatay cemetery.

I left behind dozens of poetry books, three epic poems, stage works and translations. Most important is the text of the State Anthem: it sounds every day and the whole country knows it.

My poems are studied in the school curriculum, and a creative school named after me has been opened in Kashkadarya. In the Writers' Union I served as honorary chairman from 2009 until the end of my life. [1]

## My First Book
When my first book came out, I was twenty-four years old, a young man who had just finished university and was working at a publishing house.

A first book is an important stage for a poet: it also contains poems that are not yet mature, but the voice can already be heard. The image of the "tiny star" in the title of the book points to the fact that even a small thing can give light - this fits the general tone of my work.

After that I wrote for more than half a century and published dozens of collections. But the first book holds a special place: it gives a person the right to say "I am a poet." [1]

## My Poem "Uzbekistan"
The poem was written in the Soviet era, about twenty years before independence - at that time, speaking openly about national feeling demanded courage.

It speaks of love for the homeland and its history. The poem was widely spread, memorized and sung as a song; a separate collection of mine with the same name also came out.

Later it was judged to be a kind of preface to the poetry of the independence period. It is believed that this poem also played a part in my being entrusted with writing the text of the anthem. [1]

## Work as an Editor
My working life began in 1963 at the "Yosh Gvardiya" publishing house, and I worked there until 1967. Then I was head of a department at the magazine "Sharq Yulduzi", and in 1983-1985 I was editor-in-chief of the magazine "Gulxan".

An editor reads the manuscript, points out its faults and prepares the book for publication. This work demands patience and attention.

At the same time it is a school for a young author: by analyzing other people's texts, you improve your own writing too. Because "Gulxan" was a children's magazine, it taught me one more thing - to write in a way a child can understand. [1]

## The Writers' Union
I worked in the Union for many years: first as a literary adviser and secretary, from 1996 to 2009 as chairman, and then until the end of my life as honorary chairman.

The Union brings writers together, organizes publishing work and supports young writers. At the same time, from 1996 to 2009 I also headed the Agency for the Protection of Authors' Rights.

Leadership leaves no time for creative work, but through it you can influence the whole literary process. I paid special attention to finding young talents and opening the way for them - literature lives by the change of generations. [1]

## The Music of the Anthem
Mutal Burhonov (1916-2002) was one of the major figures of Uzbek professional music; the melody of the anthem became his most famous work.

The text and music of an anthem must fit each other completely: every syllable must fall on the melody, and the strong places must match the meaning of the word. For this reason, such work is usually created through the joint labor of a poet and a composer.

The law on the anthem was adopted on December 10, 1992. Since then it has sounded every day on radio and television. [2]

## In the Languages of the World
Through translation a poet's voice goes beyond his own language - I know this from both sides, because I was a great translator myself.

Translating poetry is complex: besides meaning, the melody and feeling must also be conveyed, and sometimes the translator is forced to sacrifice the rhyme. For this reason a good translation is often made by a poet.

The themes in my poems - mother, homeland, conscience - are understandable to any people, and so they were well received in other languages too. [1]

## The Creative School
Creative schools have been organized in Uzbekistan since 2017; they were opened to find gifted children early and to create special conditions for them.

At the school students learn the basics of literature and creative writing, and take part in literary evenings and contests. Each such school is named after a well-known writer.

Mine is located in Kashkadarya - in the land where I was born. In addition, streets, schools and libraries also bear my name. [3]$en$, summary_en = NULL WHERE id = 21 AND md5(name_uz) = 'f0c792385a34f253a659597c510aae78';
UPDATE heroes SET name_en = $en$Erkin Vohidov$en$, title_en = $en$Poet of the "Divan of Youth"$en$, bio_en = $en$A poet and playwright born in Fergana. He is known for his works "Divan of Youth" and "Revolt of the Spirits". Hero of Uzbekistan.$en$, greeting_en = $en$Hello! I am Erkin Vohidov. Ask me about my poems, "Divan of Youth" and my stage works.$en$, portrait_caption_en = $en$Photograph, 2006 - photo: Husniddin Ato$en$, biography_en = $en$## My Birth
My father Chuyanboy Vohidov was a teacher; he died after the war, when I was nine years old. In 1945 my mother Roziyakhon brought me to Tashkent, and soon after that she died too.

The Fergana Valley is a land of gardens and farming; the first years of my childhood passed here. Scenes of the valley and memories of childhood appear often in my poems.

In Tashkent I was raised by my maternal uncle Karimboy Sohiboyev. Although he was a lawyer, he was interested in literature and had many books at home - this atmosphere pushed me to become a poet. [1]

## My Education
In the year I finished university I was already a poet who was being published: my first poem was printed in the magazine "Mushtum" when I was fourteen.

Philology is the science of language and literature. There I studied literary theory, history and linguistics; my thorough knowledge of classical poetry and the aruz meter comes from that time.

In the year I graduated from university I also got a job - as an editor at the "Yosh Gvardiya" publishing house. A year later my first book, "The Breath of Dawn", came out. [1]

## My Work in Publishing
I spent nearly a quarter of a century in publishing: at "Yosh Gvardiya" in 1960-1963, as editor-in-chief at the Gafur Gulom publishing house in 1963-1970, and as its director in 1985-1987.

An editor's job is to read the manuscript, point out its faults and prepare it for publication. This is a great responsibility: if an editor makes a wrong decision, a good book may never come out.

I helped many young writers get their first book published. Working in publishing allowed me to see the literary process from the inside. [1]

## The Magazine "Yoshlik"
"Yoshlik" is a magazine published especially for young writers; the three years I led it were a lively time in literary life.

New poems, stories and articles were printed in the magazine. As editor-in-chief, I paid special attention to seeking out and supporting young authors - many writers who were first printed on the pages of this magazine later became well known.

The change of generations in literature happens exactly through such publications: if a young author is not given a first page, he will not find his voice. [1]

## My First Books
When "The Breath of Dawn" came out, I was twenty-four years old, a young man who had just finished university and was working at a publishing house.

My first collections reflect thoughts about youth, love, the homeland and life. My style was simple and melodious from the very beginning - I tried not to make poetry complicated but, on the contrary, to say a deep thought in an understandable way.

This is exactly what allowed my poems to reach a wide readership: they were memorized, set to music and spread among the people as songs. [1]

## "Divan of Youth"
The word "divan" in the title points to classical poetry: a divan is a book in which a poet's poems are gathered in order of rhyme.

I turned to this form on purpose and gathered modern poems in the spirit of the classical tradition; the book also has poems in the form of the ghazal. My thorough study of the aruz meter at the university came in handy here.

This attempt was new for that time: joining an old form with new content. Later other poets continued this path. [1]

## My Later Books
These books belong to the mature period of my work - the years after I turned forty.

As the years passed, my poetry deepened: the themes of the human being and the world, history and time, responsibility and conscience grew stronger. In place of the open joy of youth came words spoken with thought.

The very name "A Letter to the Future" shows the direction - I saw a poem as words that are not limited to today but are turned toward the future. [1]

## My Stage Works
"The Golden Wall" is a comedy in which greed and the lust for wealth are criticized through laughter; the play stayed on the stage in theaters for many years.

Writing a stage work is different from writing a poem: the dialogue must be lively, and every line must sound natural when spoken on stage. Here a poet gives up his own voice and speaks with the voices of his characters.

The theater gave me the chance to bring an idea to a wide audience. And satire was something I could do well - my series "The Tales of Donishqishloq" is also in this direction. [1]

## My Titles
"Hero of Uzbekistan" is the highest title in the country; it is given for special services.

Besides this, I received the Hamza State Prize in 1983 and the Order of "Friendship" in 1995. That is, recognition began in the Soviet era and continued in the years of independence.

But for a poet the greatest reward is that his poem is memorized and sung. Many of my poems go among the people as songs; and "My Uzbek" has become the song of a whole generation. [1]

## The End of My Life
When I died I was seventy-nine years old; I did not stop writing and public work until my last years.

I left behind dozens of poetry books, epic poems, stage works and translations. My poems are studied in the school curriculum, and songs composed to them are still sung today.

After my death a creative school named after me was opened in the city of Margilan - a place intended for gifted children. And in Tashkent my house-museum operates. [1]

## My Childhood
My father Chuyanboy Vohidov was a teacher, and I lost him when I was nine years old. In 1945 my mother Roziyakhon brought me to Tashkent, but soon after that she died too.

My maternal uncle Karimboy Sohiboyev took me into his family. Although he was a lawyer, he was interested in literature and had many books at home. My uncle accepted me as his own child and made it possible for me to study.

Being an orphan is a hard test. But this time taught me one thing: if people do not lean on each other, no one survives. This feeling returns in my poems as the theme of kindness and humanity. [1]

## My Translations
I published my translation of "Faust" in 1974 - I worked on this for years.

"Faust" is one of the most complex works of world literature: it is written in verse, is large in size and has philosophical content. Goethe wrote it over nearly his whole life.

Translating such a work was a test of the possibilities of the Uzbek language, and the result showed that the language is able to convey world classics. Translating the poems of Sergey Yesenin was a completely different task: there it was necessary to keep not philosophy but simple and melodious expression. [1]

## My Epic Poem "Revolt of the Spirits"
I wrote the poem in 1980, and it became one of my most famous works.

Nazrul Islam (1899-1976) was the national poet of Bangladesh; he fought for freedom and justice and was imprisoned for it. The poem puts forward the idea that a poet's free word cannot be stopped by any force.

Although the work is about a foreign poet, its idea is universal and was sharp for that time: the conscience of the writer and freedom of speech are important in any age. This is exactly why the poem found a wide response. [1]

## My Ode "My Uzbek"
I wrote the ode in 1968 - twenty-three years before independence, in a time when it was not easy to write openly on a national theme.

A qasida is a genre of praise in classical poetry. The poem speaks of the past of our people, our great ancestors and our language. As soon as it was written, it found a great response.

A melody was composed for the poem, and it spread widely as a song performed by the singer Sherali Jorayev. Even today it is one of the most famous patriotic songs - many people know it not as a poem but as a song. [1]

## My Satirical Poems
Satire is not accidental for me: my first poem was also printed in the satirical magazine "Mushtum", when I was fourteen years old.

In the tales in the series "The Tales of Donishqishloq," the funny adventures of the people of an imaginary village are told. Through laughter I criticized vices such as laziness, boastfulness and pretending to be learned.

Satire is no less than serious literature: it makes a person think without offending him. These works of mine were also performed on the radio and on stage. [1]

## My Work in Parliament
I worked in parliament for fourteen years: in 1995-2005 I chaired the Committee on International Affairs of the Oliy Majlis, and in 2005-2009 the Committee on Cultural Affairs of the Senate.

In these posts I dealt with questions of education, culture and language. It is not easy to combine literature and state work: both demand time and attention.

But this gave me the chance to turn an idea spoken in words into a practical decision. The intellectuals also took an active part in the process of giving the Uzbek language the status of the state language. [1]

## The Creative School Named After Me
Creative schools in Uzbekistan were opened to find gifted children early and to create special conditions for them; each of them is named after a well-known writer.

At mine, children study poetry, literature and the basics of creative writing; literary evenings and contests are held. The school is located in Margilan - in the Fergana Valley, that is, in the land where I was born and grew up.

In addition, streets, schools and libraries bear my name, and my house-museum operates in Tashkent. [1]$en$, summary_en = NULL WHERE id = 22 AND md5(name_uz) = 'bd1c3c02a95c2e19b9828a350c6d8576';
UPDATE heroes SET name_en = $en$Mahmudkhoja Behbudi$en$, title_en = $en$Leader of the Jadids$en$, bio_en = $en$An enlightener born in Samarkand. He wrote the first Uzbek drama, "Padarkush", and published the newspaper "Samarqand" and the magazine "Oyina".$en$, greeting_en = $en$Hello! I am Mahmudkhoja Behbudi. Ask me about "Padarkush", my newspapers and the new schools.$en$, portrait_caption_en = $en$Photograph - from the 2026 Uzbekistan postage stamp$en$, biography_en = $en$## My Birth
Samarkand is an ancient city, and at that time it was one of the major centers of Turkestan. I was born here, in a family of religious scholars.

Respect for knowledge was strong in our family. I received my first education at home and at a madrasa, and I studied Arabic deeply. In my youth I observed city life, the order in the schools and the condition of the people - later, all my work was based on the conclusions born of these observations. [1]

## My Path of Learning
Knowing Arabic gave me the chance to read religious and scholarly sources in the original.

In 1902 I went on the hajj journey. During the trip I was in Egypt, Turkey and other countries and saw the schools, the press and the libraries there. This trip changed my views: I saw that in other Muslim countries education was being carried out in a new way and that newspapers and magazines were being published. After returning, I worked as a qadi and a mufti - this gave me the chance to know the people's problems closely. [1]

## My Travels
Kazan, Ufa and Orenburg were at that time centers of the Tatar intelligentsia: new-method schools worked there, and newspapers and books were published.

I went to these cities, got to know the schools, met intellectuals and learned publishing work. The ideas of the newspaper "Tarjuman", published by Ismail Gasprinski, had a strong influence on me. I brought what I had seen and learned to Turkestan and on this basis set up schools, newspapers and publishing work. I believed that travel is the fastest way of learning. [1]

## My Articles
From 1901 I wrote articles regularly; they were printed in "Taraqqiy", "Shuhrat", "Turon" and other publications.

In my articles I raised questions of education, law, trade, health and city life. I avoided complicated sentences and tried to write simply and clearly - the aim was to convince not the intellectuals but the ordinary reader. The press was the most effective tool of that time: a newspaper could reach thousands of people in one day. [1]

## My Newspaper and Magazine
In 1913 I founded the newspaper "Samarqand" and the magazine "Oyina" in my native city.

The magazine "Oyina" came out in Uzbek and Persian and covered education, history, geography, law and world news; the magazine spread even beyond Turkestan. The newspaper "Samarqand" covered the life of the city and the region. Publishing was not easy: money was short, and the administration had set up control. Even so, these publications laid the foundation of our national press. [1]

## My Textbooks
New-method schools needed textbooks - the old books did not fit the programs of these schools. So I wrote textbooks myself.

The book "A Short General Geography" gives information about the countries of the world, the continents and nature; it is one of the first geography textbooks in the Uzbek language. "A Book for Children" was meant for primary school pupils. My textbooks were written in simple language, with pictures and examples - being understandable to a child was my main standard. [1]

## The Drama "Padarkush"
"Padarkush" means "the killer of the father." This work is considered the first drama in new Uzbek literature.

The plot is simple and moving: a son who gained no knowledge and grew up without upbringing finally brings disaster on his own family. The underlying meaning of the work is clear: not educating a child is a danger for the whole family and nation. I wrote it in simple language on purpose, because the aim was not to show literary skill but to get the idea across. The work was printed as a book in 1913. [1]

## "Padarkush" on Stage
The performance was staged in Samarkand on January 25, 1914 - this is one of the important dates in the history of the Uzbek theater.

Then the play was shown in Bukhara, Tashkent, Kokand and other cities too. The shows aroused great interest: the theater was something new for that time, and even an illiterate person could understand the events on stage. The money earned from the performances was often spent on schools and poor students. In this way the theater became a tool of enlightenment. [1]

## The New School
In new-method schools children learned to read by joining sounds and became literate in a few months - in the old method this took years.

I supported the opening of such schools, drew up a curriculum for them and wrote a textbook. Reading and writing, arithmetic, geography, history and natural sciences were included in the program. There was also opposition to the schools, but when the results were seen, their number kept growing. Changing education was the most basic work of Jadidism. [1]

## The End of My Life
In 1919 I passed away in the city of Qarshi; I was forty-four years old at that time.

The last years of my life fell in an unstable time: the Turkestan Autonomy had been abolished, and disorder ruled in the region. Even so, I did not stop my work and travels. During the years of independence my memory was restored: a monument was set up in Qarshi, and my works were republished. Today I am remembered as the leader of the Jadid movement. [1]

## Leader of the Jadids
The Jadids - from the word "jadid" (new); they were intellectuals whose aim was to awaken the nation through enlightenment.

I was one of the leaders of this movement in Turkestan: I stood at the head of the opening of schools, published a newspaper and a magazine, wrote textbooks and a drama, and organized sending young people abroad to study. Around me were comrades such as Munavvar Qori and Avloni from Tashkent and Fitrat from Bukhara. Our path was not struggle but education. [1]

## My Library and Publishing House
I opened a library in Samarkand and had books printed at my own publishing house.

The library had newspapers, magazines and books; entry was open to everyone - this was an important thing in those days, because books were expensive and scarce. At my publishing house, textbooks, the drama "Padarkush" and other books were printed. In addition, I took part in raising money for the education of children from poor families. I knew that enlightenment spreads not only with words but with practical work. [1]

## My Famous Slogan
"Rights are taken, not given!" - these words of mine were repeated in my articles and speeches.

The meaning is that no one gives rights and freedom as a gift: you must be worthy of them and act. I linked this first of all with education - a people without knowledge cannot demand its rights. This phrase became one of the slogans of the Jadid movement and is often quoted even today. [1]

## Four Languages Are Needed
In the article "Not Two, but Four Languages Are Needed" I called on young people to learn several languages.

In my view, the Turkic language was the mother tongue, Persian was the language of classical literature, Arabic was the language of learning and religious sources, and Russian was the language of modern science and of contact with the world. Each opens its own door. This view was broad and bold for that time: some people considered learning a foreign language unnecessary. Today it is still a truth that has not changed: knowing languages widens a person's possibilities. [2]

## The Turkestan Autonomy
In November 1917 the Turkestan Autonomy was proclaimed in Kokand - this was our people's first attempt on the way to restoring its own statehood.

I took an active part in its formation: I took part in the kurultai and helped in preparing documents and in organizational work. The Autonomy declared the rights of all nations equal and planned to set up schools and press work. But it lived only a few months. Even so, this experience remained in history and was studied again in the years of independence. [1]

## In the Name of the City
Qarshi is the largest city of the Kashkadarya oasis; its history is very ancient, and in different periods it was called by different names.

Later the city's old name was returned. But the memory was preserved: a monument to me has been set up in the city of Qarshi, and streets and educational institutions bear my name. Naming a city is a sign of whom a society values; even if the name changes, the trace in people's memory remains. [3]

## My Memory Today
Today many streets, schools and libraries in our country are named after me.

My house-museum works in Samarkand, and there is a memorial complex in Qarshi. My works - "Padarkush", my articles and my textbooks - have been republished, and scholarly works have been written about them. The legacy of the Jadids is being studied at the state level in the years of independence and is shown to the young generation as an example of courage on the path of enlightenment. [1]$en$, summary_en = NULL WHERE id = 23 AND md5(name_uz) = '564f28a9289e6d73ede814f72dae62e7';
UPDATE heroes SET name_en = $en$Munavvar Qori Abdurashidkhanov$en$, title_en = $en$Adibi Avval$en$, bio_en = $en$An enlightener from Tashkent. In 1901 he opened a Jadid school, wrote the textbook "Adibi Avval" and became the first rector of the Turkestan People's University.$en$, greeting_en = $en$Peace be upon you! I am Munavvar Qori Abdurashidkhanov. Ask me about new schools, my textbooks and the university.$en$, portrait_caption_en = $en$Photograph, from the 2026 Uzbekistan postage stamp$en$, biography_en = $en$## My Birth
Education came to our family from two sides: both my father and my mother's father were madrasa teachers.

Respect for knowledge and books was strong in our home, and my father gave me my first lessons himself. The word "Qori" means a person who knows the Quran by heart. I reached that level in my youth, and that is why it is added to my name. This early education later gave me standing among people and helped me in my work of opening a new school. [1]

## My Studies
The Mir-i Arab Madrasa in Bukhara was one of the most respected places of learning of that time.

There I studied religious sciences, the Arabic language and classical literature. But the process of study itself raised a question in me: education was based on memorization, and mastering a single subject took far too long. Later I set about changing exactly this system, not to reject the old, but to make it more effective. [1]

## My Jadid School
There was no chance to build a separate building for the school, so lessons were held in my own yard. Many Jadid schools began this way.

At first there were few pupils, and some people looked at the novelty with suspicion. But the result was quickly seen: children learned to read and write in a few months. After that, parents began to bring their children themselves. The school had desks, a blackboard and maps, and lessons followed a timetable. Later I organized a whole network of such schools. [1]

## "Adibi Avval"
"Adibi Avval" means "The First Writer". It is one of the first new-method primers in the Uzbek language.

In the book, letters are taught by the phonetic method: the child first reads the sound, then the syllable, then the word. The texts are short and on subjects familiar to a child, and the book has pictures and exercises. The textbook was so convenient that it was used in many schools in Turkestan and was reprinted several times. A good textbook is half of a school reform. [1]

## My Other Textbooks
After "Adibi Avval" I wrote several more textbooks.

"Adib us-Soniy" is a reading book, "Yer Yuzi" is a geography textbook, and "O'zbekcha Til Saboqligi" is a guide to language rules. The geography textbook was especially important: children learned how the world is arranged and that other countries and peoples exist. When writing textbooks I tested them in the classroom and corrected their shortcomings, because I taught myself as well. [1]

## My Newspapers
In 1906 I founded the newspaper "Khurshid" ("The Sun"); later I worked with the publications "Najot" and "Kengash".

These newspapers did not last long, because funds were short and the administration's control was strong. They wrote about education, law, trade and world news, and published poems and stories. Publishing a newspaper was for me a continuation of school work: in school I could teach children, and through the press I could teach adults. [1]

## "Sadoi Turkiston"
"Sadoi Turkiston" was one of the Jadid newspapers published in Tashkent; I worked on it as an editor and an author.

The newspaper covered education, culture and social issues; Cholpon's first poems were also printed in it. The publication brought news of world events to the people and raised national awareness. Working with this newspaper allowed me to meet and cooperate with many intellectuals. [1]

## The University
In 1918 the Turkestan People's University, that is, the people's university, was founded, and I became its founder and head.

The university aimed to train specialists from among the local population; various subjects were taught there and preparatory departments worked. This work was not easy: there was a shortage of teachers, buildings and textbooks. Even so, the university began its work and, in the following years, became the basis for the formation of the higher education system. The thought that a nation must train its own specialists itself was always strongest in me. [1]

## My Work in Education
I worked as the Tashkent city head of education and as chairman of the Akademmarkaz.

In these posts I dealt with the opening of schools, the preparation of textbooks and the raising of teachers' qualifications. The Akademmarkaz was an organization dealing with educational and scientific matters, and it carried out the preparation of textbooks, the ordering of terms and the settling of spelling questions. This period was the time when the Uzbek education system took shape. [1]

## The End of My Life
My life ended in 1931. For many long years my name was not mentioned and my works were not published.

In 1991 my name was cleared, that is, the accusations were found to be groundless. After that, my life and work were studied anew, and my memoirs and textbooks were published. Today a street and educational institutions in Tashkent bear my name, and the history of the Jadid movement is studied in school textbooks. [1]

## My "Namuna" School
The school I opened became famous under the name "Namuna", a name that means "model".

The name was no accident: the school was meant to be a model for other schools. Teachers came to it from other cities and villages to observe the teaching, and then opened such schools in their own places. In this way the experience of one school spread across the whole region. This method is still used today: a novelty is first tried in one place, then introduced widely. [1]

## Usuli Savtiya
"Usuli Savtiya" means the phonetic method. In it the child learns not the name of a letter but its sound, and reads by joining sounds together.

In the old method, the child first memorized the names of the letters and then moved on to reading with complicated rules, which took years. With the new method, results were seen in a few months. The difference was so noticeable that parents, after seeing it with their own children, expressed trust in the school. Today this method is still one of the main ways of teaching literacy in the world. [1]

## The "Turon" Society
The "Turon" society was an educational and cultural organization founded in Tashkent, and I took an active part in its work.

The society opened libraries and reading rooms, organized theater performances and published books. Intellectuals such as Avloni and Ubaydulla Khojayev gathered around it. Such societies allowed the Jadids to work together and support one another, because a group can do what a single person cannot. [1]

## "Shuroi Islamiya"
"Shuroi Islamiya" was an organization founded in Tashkent in 1917, which tried to express the interests of the Muslims of the region.

I was one of its leaders. The organization raised questions of education, the press and self-government, and held congresses. This period was a time of change in the life of the region, and intellectuals tried to take part in deciding the nation's future. The organization's activity was also directly connected with the formation of the Turkestan Autonomy. [1]

## Students in Germany
The "Ko'mak" society was founded together with my comrades to send talented young people abroad to study.

The society collected funds and sent dozens of young people to Germany and other countries to study. The goal was clear: they were to learn modern science and technology, return to their homeland and apply this knowledge here. The students' fates turned out differently, but this initiative itself shows how the Jadids imagined the future. [1]

## My Book of Memoirs
A memoir written by a participant of a movement with his own hand is especially valuable to a historian, because it preserves details that documents leave out.

In them are described the opening of schools, the publishing of newspapers, my comrades and the hardships of that time. Such writings are valuable to historians: they show events through the eyes of a direct participant. My memoirs were not published for a long time, but in the years of independence they were found and printed, and they serve as an important source for studying the history of the Jadid movement. [1]

## The Congress on Language and Spelling
The spelling question was one of the sharpest debates of that time: the alphabet and the rules of writing had not yet been firmly fixed.

At the congress, the rules of writing and spelling, the question of terms and the unity of the language were discussed. This work was necessary: to publish textbooks and newspapers, the spelling rules had to be clear, otherwise every author would write in his own way. The congress's decisions became the basis for the language reforms of the following years. For the Jadids, the language question was a part of the education question. [1]$en$, summary_en = NULL WHERE id = 24 AND md5(name_uz) = '84241525113df5d4ea11220f1da62112';
UPDATE heroes SET name_en = $en$Abdulla Avloni$en$, title_en = $en$Founder of the Turon Theater$en$, bio_en = $en$A teacher, poet and theater figure from Tashkent. He wrote the textbook "Turkiy Guliston yoxud Axloq" and founded a Jadid theater troupe.$en$, greeting_en = $en$Peace be upon you! I am Abdulla Avloni. Ask me about my school, my theater troupe and "Turkiy Guliston".$en$, portrait_caption_en = $en$Photograph, before 1934, from the 2026 Uzbekistan postage stamp$en$, biography_en = $en$## My Birth
I was born in Tashkent, in the family of an ordinary weaver. Our family was not wealthy, so I worked from my youth.

My childhood passed in the neighborhoods of the old city, where I saw the life there and the condition of the people up close. This very experience awakened in me an interest in education and upbringing: I believed that knowledge can change a person's life, and I devoted my whole life to this work. [1]

## My Studies
I began my education in an old-style primary school and then continued in a madrasa.

I learned Arabic and Persian and read classical literature in the original; I learned Russian on my own, which allowed me to read books of modern literature and pedagogy. Comparing various sources led me to the conclusion that the old way of teaching must be improved. Later I worked precisely in this direction. [1]

## My Newspapers
Publishing a newspaper from one's own home shows how small the beginnings of a publication were: there was no separate editorial office and no building.

Publishing a newspaper was not easy: funds were short, the administration had set up control, and publications were often closed. "Shuhrat" did not last long either. Even so, these newspapers raised questions of education, literature and society, and the people stayed informed about world events. Our national press began with exactly such attempts. [1]

## My School
There are four years between the two schools, and they differ from each other: the later one had two grades, that is, a wider program.

At the school the phonetic method was used: children learned not by memorizing letters but by joining sounds together, and became literate in a few months. The classes had desks, a blackboard and maps, and lessons followed a timetable. Besides reading, writing and arithmetic, geography and natural science were taught. Children of poor families studied for free. [1]

## The Charity Society
The "Jamiyati Xayriya" society, which I founded in 1909, collected funds and spent them on education.

With the collected funds, children of poor families were taught and given books and clothing, and talented young people were sent to study in other cities. Merchants and intellectuals helped the society. This work shows that the Jadids did not only talk: they organized practical help and saw the results. [1]

## My Textbooks
There were no suitable textbooks for the new-method schools, so I wrote them myself.

"Birinchi Muallim", a primer, "Ikkinchi Muallim", a reading book, and "Maktab Gulistoni", a collection of poems, are among them. My textbooks were composed in simple language, with pictures and short texts; they wrote about things familiar to a child: family, the yard, crafts and nature. These books were reprinted many times and used in many schools in Turkestan. [1]

## "Turkiy Guliston"
"Turkiy Guliston yoxud Axloq" is my most famous book; it teaches children morals and good manners.

In the book, virtues such as honesty, hard work, seeking knowledge, respect for parents, patriotism and patience are explained through simple examples; each chapter has a story and a poem. My words in it, "Upbringing is for us a question of either life or death, either salvation or destruction," became famous. The book is still reprinted today and studied in the school curriculum. [1]

## My Theater Troupe
In 1913 I formed a theater troupe. At that time theater was a novelty, and it could convey an idea even to an illiterate person.

Our troupe was called "Turon". We staged works by Jadid authors as well as translated plays. The money earned from the performances was often spent on schools. There were many difficulties in theater work: stages, costumes and actors were lacking, and some people considered theater unnecessary. Even so, this troupe became the beginning of the Uzbek professional theater. [1]

## Diplomatic Service
A political representative is, in today's words, an ambassador. This duty demands knowledge of languages, tact and the ability to judge a situation quickly.

This work allowed me to get to know the life of another country, its education system and its state administration up close. Diplomatic work was a new field for that time, and it needed educated people who knew languages. When I returned, I went back to my main work, education and literature. [1]

## My Last Years
In the last years of my life I worked as a professor and head of department at the Central Asian State University.

There I taught literature and pedagogy to future teachers and drew up curricula. In my view, one good teacher influences thousands of children, which is why training teachers is the most important work. I died in 1934; there is a monument over my grave in Tashkent. [1]

## My Pen Names
It was usual in that time for one author to use several pen names: the choice depended on the type of text, or it was a precaution.

"Hijron" (separation) and "Nabil" (noble) were used in my poems, and "Indamas" and "Shuhrat" in my satirical and journalistic articles. A pen name gave freedom of authorship: in a time when it was dangerous to voice some critical opinion under one's own name, it also served as protection. Today my articles are being identified by these pen names. [1]

## "Birinchi Muallim"
"Birinchi Muallim" ("The First Teacher") is a primer written for new-method schools.

In it, letters are taught by the phonetic method through easily recognizable words; each page has a picture and a short text. The book becomes gradually harder: first the syllable, then the word, then a short story. Such a structure is designed so that the child does not get tired and sees results quickly. The primer was reprinted several times and was one of the most widespread textbooks of its time. [1]

## My Collection of Poems
In my collection "Adabiyot yoxud Milliy She'rlar" are gathered the poems I wrote in different years.

They deal with the homeland, the mother tongue, seeking knowledge, labor and the national awakening. My style is simple: I wrote poetry not for the well-read but for the broad masses. Some of my poems were included in textbooks and memorized at school. For me, poetry was both creative work and a tool of education. [1]

## My Comedy
In my comedy "Advokatlik Osonmi?" I showed the shortcomings of society through laughter.

The play mocks ignorance of the law, gullibility and self-interest. The choice of the comedy genre was no accident: laughter softens criticism, and the audience sees itself from the side without being offended. The play was staged and warmly received by audiences. It is considered one of the first comedies in Uzbek drama. [1]

## The First Performance
"Padarkush" is one of the first works of Uzbek drama; Mahmudkhoja Behbudi wrote it in Samarkand.

This was one of the first Uzbek theater performances in Tashkent, and it aroused great interest: the hall was full. The money earned from the performance was spent on educational work. The show proved that theater is one of the most effective ways of reaching the people: even an illiterate person understands and remembers the events on stage. [2]

## Professorship
In the last years of my life I taught future teachers at higher educational institutions.

In my lectures I taught the history of Uzbek literature, pedagogy and questions of upbringing. At the same time I continued the work of compiling textbooks and curricula. My students later worked in schools and in turn taught a new generation. This is how the chain of passing on knowledge continues, and that was the most important result for me. [1]

## My Memory
Today many streets, schools and educational institutions in our country are named after me.

The Institute for the Advanced Training of Teachers in Tashkent also bears this name, which is symbolic: I spent my whole life training teachers. My book "Turkiy Guliston yoxud Axloq" is reprinted again and again and studied at school. A house-museum of mine operates in Tashkent. [2]$en$, summary_en = NULL WHERE id = 25 AND md5(name_uz) = 'ac234951444980d1fa49c77713ea32ba';
UPDATE heroes SET name_en = $en$Abdurauf Fitrat$en$, title_en = $en$The First Professor$en$, bio_en = $en$A scholar, playwright and musicologist from Bukhara. He wrote "Munozara", had the Shashmaqom written down in musical notation, and was among the first Uzbek scholars to receive the title of professor.$en$, greeting_en = $en$Peace be upon you! I am Abdurauf Fitrat. Ask me about my works, the science of language and the Shashmaqom.$en$, portrait_caption_en = $en$Uzbekistan postage stamp, 1996 (based on a photograph)$en$, biography_en = $en$## My Birth
At that time Bukhara was the capital of the emirate, and hundreds of madrasas worked in the city, but education was carried out in the old way.

I was born in an educated family and received my first knowledge in Bukhara. From my youth, the order of the city, illiteracy and backwardness troubled me. Later, when I went to study in Istanbul and saw the experience of other countries, these thoughts grew stronger, and I began to write down my reform ideas. [1]

## My Pen Name
From 1909 to 1913 I studied at the Istanbul Darulfunun (university). In those years Istanbul was one of the centers of new ideas.

The pen name "Fitrat" comes from the Arabic word "fitrat", which means "nature" and "creation". In Istanbul, together with other young people from Bukhara, I formed a society, and we discussed ways to reform education in our homeland. In those years my first works were written and published. [1]

## "Sayha"
"Sayha" means "The Call", that is, "a cry". It was my first collection of poems, written in Persian.

The poems in the collection speak of the fate of the homeland, the condition of the people and the need for an awakening. The tone is sharp: I considered poetry a tool for conveying ideas, not for decoration. This work was published in Istanbul and was passed from hand to hand among the young intellectuals of Bukhara. [1]

## "Munozara"
"Munozara" is written in the form of a conversation and a debate: in it a Bukharan madrasa teacher and a European traveler ask each other questions and answer them.

During the debate, questions of education, science, trade and city life are raised. This form was no accident: in a debate thought is born by itself, and the reader draws the conclusion himself. The work was written in Persian, then translated into Uzbek, and became widespread in Turkestan. It is considered one of the program works of the Jadid movement. [1]

## My Dramas
In my dramas I mostly turned to historical subjects, because through the past one could speak about the present.

In "Temur Sag'anasi" the theme is a great past and remembering it; in "Abulfayzxon" the struggle for power and its consequences; and in "O'g'izxon" ancient Turkic history. My plays were staged in the theater. Drama gave me the chance to convey ideas through lively conversation and action, which was especially important in a time when illiteracy was widespread. [1]

## My Scholarship on Language
I was not only a writer but also a scholar: I wrote scholarly works on literary studies and linguistics.

In "Adabiyot Qoidalari" the theory of poetry and prose is explained, and in "Eski O'zbek Adabiyoti Namunalari" ancient written monuments are collected. I searched for and found old manuscripts and studied them, and in this way tried to put the history of Uzbek literature in order. These works laid the first foundation of Uzbek literary studies. [1]

## The Title of Professor
Professor is the highest scholarly and teaching title at a higher educational institution. I was among the first of the Uzbek scholars to receive this title.

I taught at higher schools in Tashkent and Samarkand and gave students lessons in the history and theory of literature. My students later developed Uzbek literary studies. The title itself is not important. What matters is that at that time the training of national specialists was being set up, and I was a participant in this work. [1]

## My Music School
In 1921 I founded the Eastern Music School. The aim was to save folk music from disappearing.

At that time maqom melodies passed only orally from teacher to pupil; if the chain broke, a melody could disappear completely. At the school I gathered knowledgeable musicians and organized the writing down of the Shashmaqom melodies in musical notation. In this way the melodies were preserved on paper. Today the Shashmaqom is included in UNESCO's list of intangible cultural heritage. [1]

## My Book on Music
The booklet "O'zbek Klassik Musiqasi va Uning Tarixi" is one of the first scholarly works on our national music.

In it I wrote about the structure of the maqom system, the origin of the melodies and our musical instruments. In this work I relied on historical sources, the works of al-Farabi and other scholars on music. The booklet became a foundation for musicology: research in this field continued after it. Writing about music in a scholarly way is one way of preserving it. [1]

## The End of My Life
On October 4, 1938, I departed this life together with Abdulla Qodiriy and Cholpon.

The three of us were founders of new Uzbek literature, and on the same day we became victims of repression. Our works stayed under a ban for decades, and our names were not mentioned in textbooks. Later our names were cleared and our heritage was returned. Today, on August 31, the Day of Remembrance of the Victims of Repression, those who perished in this period are remembered. [1]

## "The Indian Traveler"
"Bayonoti Sayyohi Hindi" means "The Account of an Indian Traveler". The work is written in Persian.

In it an imaginary Indian traveler who came to Bukhara tells what he saw: schools, trade, government, the order of the city. The method of looking from the outside was chosen for a reason, because it is easier to see one's own shortcomings through an outside eye. The work caused a great stir because it criticized the situation in Bukhara, and it was widely read among the Jadids. [1]

## The Chagatai Gurungi
"Chig'atoy Gurungi" was a scholarly and literary society formed in Tashkent; the word "gurung" means a conversation, a circle.

The members of the society collected old written monuments, put in order the spelling and terms of the Uzbek language, and worked on the literary heritage. Young writers and scholars were raised in this circle. Although the society did not operate for long, its work had a noticeable influence on the formation of Uzbek linguistics and literary studies. [2]

## My Post as Minister of Education
The Bukharan People's Soviet Republic was a state formed in the 1920s in place of the emirate; I worked there as minister of education.

In this post I led the opening of schools, the preparation of textbooks and the training of teachers. One of my most important works was sending talented young people abroad to study, including to Germany. The goal was clear: to train our own specialists. Many of these young people later worked in various fields. [2]

## "Adabiyot Qoidalari"
"Adabiyot Qoidalari" is a textbook devoted to the theory of literature.

In it the structure of poetry, meter and rhyme, means of artistic imagery and types of prose are explained in order; for each rule, examples from Uzbek literature are given. This work was important, because until then there had been no such systematic textbook in the Uzbek language, and literary theory was mostly studied through Arabic and Persian sources. The book was a guide at higher schools and schools for many years. [1]

## My History of Literature
I was engaged in searching for old manuscripts and preparing them for publication.

In the collection "O'zbek Adabiyoti Namunalari", excerpts from works written from ancient times are gathered, and commentary on them is given. This work has historical importance: manuscripts could be lost, but publication preserves them. In this way the history of Uzbek literature was brought into a unified form; before that, this heritage was scattered. [1]

## Creating in Two Languages
I wrote my first works in Persian, which was the language of scholarship and literature in Bukhara. Later I moved on to writing in Uzbek.

I also knew Arabic and Turkish: Arabic was needed for scholarly sources, and Turkish because of my studies in Istanbul. Knowing many languages let me read various sources in the original. At the same time I considered writing in my mother tongue my main task: to reach the people, one must speak in their language. [1]

## My Rehabilitation
Years after my death my name was cleared and my works were returned to the reader.

In the years of independence my work was studied anew: my works were published as collections, scholarly studies were written about them, and my life was included in school textbooks. Streets and educational institutions in Bukhara and Tashkent bear my name. The heritage of the Jadids is studied today as an important part of the history of the nation's awakening. [2]$en$, summary_en = NULL WHERE id = 26 AND md5(name_uz) = 'cec6141da1eff07f05e82b21eb57161f';
UPDATE heroes SET name_en = $en$Oybek$en$, title_en = $en$Author of the Novel "Navoi"$en$, bio_en = $en$A writer and poet from Tashkent. His real name was Musa Toshmuhammadov. He wrote the novels "Qutlug' Qon" and "Navoi" and became a member of the Academy of Sciences.$en$, greeting_en = $en$Peace be upon you! I am Oybek. Ask me about my novel "Navoi", my poems and my translations.$en$, portrait_caption_en = $en$Photograph from the magazine "Guliston", before 1968$en$, biography_en = $en$## My Birth
The pen name "Oybek" is made of two words: "oy" (moon) and "bek" (bey). I chose it in my youth and wrote under this name all my life. Today most people do not know my real surname.

Govkush is one of the neighborhoods in the old part of Tashkent. My childhood passed on these streets, in an ordinary family, and that life went straight into my later works.

I later described my childhood in a separate book, the memoir novella "Bolalik". That is, this period became for me not just a memory but literary material. [1]

## The Beginning of My Writing
I was seventeen when I began to write poetry; my creative path lasted until 1968, nearly forty-six years.

On this path my genre changed several times: first poems, then the epic poem, then the novel and memoir prose. Many writers stay in one genre, but I moved to a new form every ten years.

At the same time I did scholarly work and taught at a university. That is, writing in my life went side by side with teaching and scholarship. [1]

## My Poetry Collections
The very titles of the books show the spirit of the time: "Fanga Yurish" is about striving for knowledge, and "Tanlash" is about choosing a path.

These years were the poetic stage of my work. I came to the novel much later, in 1940, with "Qutlug' Qon".

The school of poetry benefited my prose: the language of my novels is judged to be rich in imagery and rhythm. A writer who wrote poetry first feels the rhythm of a sentence. [1]

## "Qutlug' Qon"
"Qutlug' Qon" is my first novel. I was thirty-five when I wrote it, and I had eighteen years of poetic experience behind me.

A novel is quite different from a poem: it needs a developing plot, characters and a long structure. Not everyone manages to move from poet to novelist.

Four years later I wrote my second novel, "Navoi". That is, 1940 was a turning point in my work: after it, prose became my main work. [1]

## The Novel "Navoi"
The novel was written in the war years, and for this very work I received the State Prize in 1946.

The work recreates the setting of 15th-century Herat: Alisher Navoi, his friend and patron the ruler Husayn Bayqara, the circle of the court, poets and painters. Writing such a novel required long study of historical sources.

The figure of Navoi did not end for me with one work: before the novel I had also written an epic poem about him. This theme was the core of all my work. [1]

## My Other Novels
My novels were written over twenty-three years, from 1940 to 1963; there are five in all.

The themes are varied: "Qutlug' Qon" and "Navoi" are historical, and the later ones are devoted to modern life.

The year 1963 was especially productive for me: that year both the novel "Ulug' Yo'l" and the memoir novella "Bolalik" were completed. These turned out to be the last major works of my life. [1]

## "Bolalik"
A memoir novella is a genre in which a writer describes his own life in artistic form. Here the author is the main hero of his own work.

In it I described my childhood in the Govkush neighborhood of Tashkent: family, the street, first books and first impressions.

The book was written after my novels, in the last years of my life. A writer often returns to his childhood last of all: for that, he must travel the whole road. [1]

## Becoming an Academician
I was thirty-eight when I became an academician, which is considered young for a scholarly title.

It is rare for a writer to become an academician, because an academy usually elects scholars. In my case both went together: I worked seriously in literary studies and taught at a university.

The title was given three years after "Qutlug' Qon", during the work on "Navoi". That is, it fell in the strongest years of my work. [1]

## My Translations
All three works set different tasks: "Eugene Onegin" is a novel in verse, "Masquerade" is a drama in verse, and "Tartuffe" is a comedy.

Translating a work in verse is especially difficult: the meter, the rhyme scheme and the tone must all be preserved together. That is why such work is usually done by a poet himself.

Molière comes from the French tradition, that is, from a completely different school. Through translations the Uzbek reader became acquainted with different directions of world literature. [1]

## The End of My Life
I was sixty-three when I died; because my creative path began in 1922, it lasted nearly forty-six years.

I left behind five novels, a memoir novella, dozens of poetry collections, epic poems, scholarly works and translations.

In Tashkent the house where I lived has today become a house-museum; a metro station and several streets also bear my name. [1]

## The Schools I Studied At
The study of economics is an unusual choice for a writer. But it gave me something else: a systematic view of how society is built and why people live as they do.

Studying in Leningrad changed my surroundings: studying in another city and another school always broadens the horizon.

Later I myself taught at a university. Being a writer and a teacher complement each other: to explain something to a student, you have to form your thought clearly. [1]

## My Wife
In our family, literature and exact science stood side by side: my wife was a chemist and scholar.

Her memoir book "Oybegim Mening" is the closest source written about me: it has everyday life, my work routine and family details. Only a person who was by my side could write such a book.

A writer's biography is gathered from two sources: official documents and the memories of those close to him. Without the second, a person turns into a dry list of dates. [2]

## My State Prize
The prize was given two years after the novel came out, which is usual: a work must first reach readers and be assessed.

Such a prize is given not for general service but for a specific work. That is, this was the assessment of the novel "Navoi".

In those years I was already an academician and worked in the Writers' Union. But for a writer the main result is not a title but that the book stays in readers' hands. [2]

## My Epic Poem About Navoi
An epic poem (doston) is a large-scale poetic work. That is, I worked on one theme first in verse and then in prose.

This is rare, and it shows how important the theme was to me: the epic poem was not enough, and the material demanded a novel.

Navoi's attitude to his mother tongue, his patronage of creative people and his place in state affairs were the themes closest to me. That is why his figure became one of the main themes of my work. [1]

## My Work in the Writers' Union
The union brings writers together, organizes publishing work and supports young writers.

The years after the war were the hardest time for this work: many writers did not return from the front, and publishing had to be set up again.

Leadership leaves no time for creative work, which is a familiar situation in our literature. It was the same in the next generation: both Abdulla Oripov and Erkin Vohidov led literary organizations. [2]

## My House-Museum
The house-museum keeps my manuscripts, my library, my desk and my personal belongings.

A manuscript is especially valuable for a writer: in it you can see deleted sentences, changed names and notes in the margins. That is, it shows not a finished book but how the book was made.

Such a museum is not just an exhibition but also a scholarly center: textual scholars work on manuscripts there. [2]

## Places Named After Me
Naming a metro station is a special case: such a name is repeated by thousands of people every day.

In addition, streets, libraries and schools bear my name, and my house in Tashkent works as a museum.

My works are studied in the programs of schools and higher educational institutions. For a writer this is the most reliable continuity: the book stays in readers' hands. [2]$en$, summary_en = NULL WHERE id = 27 AND md5(name_uz) = '96a01f8d191bba1ae005533600e31b32';
UPDATE heroes SET name_en = $en$Ishaqkhan Ibrat$en$, title_en = $en$Traveler and Publisher$en$, bio_en = $en$An enlightener, linguist and one of the first Uzbek publishers, from Turakurgan. He compiled a six-language dictionary and opened a printing house in his village.$en$, greeting_en = $en$Peace be upon you! I am Ishaqkhan Ibrat. Ask me about my travels, my six-language dictionary and my printing house.$en$, portrait_caption_en = $en$Uzbekistan postage stamp, 2026 (artist's impression)$en$, biography_en = $en$## My Birth
Turakurgan is a village near Namangan. I spent most of my life here, and I opened my printing house in this very village.

My mother Huribibi was a literate woman who taught girls in the village, which was rare for that time. I received my first knowledge from her. My mother's example taught me one thing: a person who gives knowledge can change the life of a whole village. Later I too opened a school and a printing house in my own village. [1]

## My Studies
At first I studied in the old school in the village, and then I was educated at a madrasa in Kokand.

At that time Kokand was the center of learning and culture of the Fergana Valley: there were many madrasas, libraries and circles of poets. I learned Arabic and Persian and read classical literature. My madrasa education gave me a foundation, but my later travels completely broadened my outlook. [1]

## My Great Journey
I went on the Hajj pilgrimage and then set out on a long journey: I visited Istanbul, Sofia, Athens and Rome, and then headed East.

I was in India, China and other countries, and there I saw schools, printing houses and libraries. The journey lasted several years. What I saw and learned led me to one clear conclusion: progress begins with knowledge. When I returned, I set about carrying out this conclusion: I opened a school, compiled a dictionary and built a printing house. [1]

## My Languages
During my travels I learned Arabic, Persian, Hindustani and English.

Language learning goes fast on a journey: through everyday talk, trade and conversation a person learns a language in practice. The languages I knew allowed me to read books from different countries and to speak directly with people. Later, on the basis of this knowledge, I compiled a six-language dictionary, which was a very needed work at that time. [1]

## Returning to My Homeland
After the long journey I returned to my native village, Turakurgan.

For a person who has seen many lands, returning is not an easy decision, but I had set myself the goal of using knowledge in my own land. When I returned, I worked in the service of a qadi, opened a school, worked on a dictionary and set up a printing house. All of this served one goal: village children should receive an education just like city children. [1]

## My Six-Language Dictionary
"Lug'ati Sitta Alsina" means "Dictionary of Six Languages". In it, words in Arabic, Persian, Hindustani, Turkish, Uzbek and Russian are compared.

The dictionary was meant for merchants, travelers and students: the equivalents of one word in six languages could be seen in one place. Such work takes great effort, because every word has to be checked and its correct equivalent found. The dictionary is considered one of the first multilingual dictionaries in Uzbek linguistics. [1]

## My School
In 1907 I opened a new-method school in my village, Turakurgan.

Opening such a school in a village was harder than in a city: a building, desks, textbooks and a teacher had to be found. The school used the phonetic method, and children became literate quickly. I taught there myself too. Opening the door of education to a village child became one of my most important works. [1]

## My Printing House
Opening a printing house in a village rather than in the capital was an unusual step: such enterprises were usually located in big cities.

Lithography is the stone printing method: the text is written on a special stone, and copies are made from it. At that time this method was considered cheap and convenient. In the printing house I printed my own books and the works of other authors. A printing house in a village was a unique case: it made it possible to distribute books without depending on expensive city publishers. [1]

## My Works
My works belong to various fields: poetry, history, linguistics and the history of writing.

In my collection of poems "Ilmi Ibrat" the themes are enlightenment, labor and morals. In my book devoted to the history of writing, the origins of the scripts of the world's peoples are described, one of the first works written in Uzbek on this subject. The knowledge I gathered during my travels became the basis of these works. [1]

## The End of My Life
My life ended in 1937, when I was seventy-five years old.

In those years many intellectuals were wrongly accused and became victims of repression. For a long time my name was not mentioned. But in the years of independence my memory was restored: my works were republished, a museum was opened in my house in Turakurgan, and scholarly works were written about my life and work. [1]

## My Pen Name "Ibrat"
My real name is Ishaqkhan. "Ibrat" is my pen name, and it means "lesson", "example" and "model".

Choosing a pen name was a custom of creative people of that time, and it often expressed the author's purpose. I wanted what I wrote to be a lesson for people, and that is why I chose this word. The main tone of my poems and articles is the same: drawing conclusions from experience and taking an example from it. [1]

## My Service as a Qadi
In my native Turakurgan I served as a qadi, that is, a judge.

This work allowed me to learn about people's everyday problems up close: land, inheritance, trade and family disputes. I saw that in many cases the root of a dispute was ignorance: people were cheated because they did not know their rights. This very observation strengthened my eagerness to open a school and to print books. [1]

## My Book "Jome' ul-Xutut"
"Jome' ul-Xutut" means "Collection of Scripts". The book describes the history of the scripts of the world's peoples.

It gives information about ancient scripts, their origin and their changes, and includes samples of writing. This subject became interesting to me during my travels: in each country people wrote with different signs. The book is one of the first works in Uzbek devoted to the history of writing, and it is still an interesting source for linguists today. [1]

## "Tarixi Farg'ona"
Writing local history was a rare thing at that time: authors usually wrote general history or chronicles of dynasties.

In it are described the cities of the valley, events of the time of the Kokand Khanate, rulers and local customs. I gathered the information from written sources and from the memories of elders. It is important to write down local history: details about one region are often lost in general history books, while a local historian preserves them. [1]

## My Articles in Newspapers
"Turkiston Viloyatining Gazeti" was one of the oldest publications in the region, and it was published in the local language.

In them I called on the people to seek knowledge, to learn a craft and not to fear what is new. From my travels I gave examples of what I had seen: schools, printing houses and the order of cities in other countries. Writing through a newspaper allowed me to address a wide audience even from a village. [1]

## My Poetry
In my poems I called children and young people to seek knowledge, to master a trade and to do honest work.

My style is simple: I wrote poetry not for decoration but to convey an idea so that it would be remembered, because a poem is remembered faster than prose. Some of my poems were taught in schools. In keeping with my pen name, the main purpose of my poems was also to give a lesson. [1]

## My House-Museum
Today a museum operates in my house in Turakurgan.

It keeps my books, my manuscripts, publications printed in my printing house and my personal belongings. School pupils and tourists come to the museum. Such house-museums show history up close: the information on a book page and seeing a real object leave different impressions. In the years of independence my works were also republished. [2]$en$, summary_en = NULL WHERE id = 28 AND md5(name_uz) = '093a4809798800ffd4fc9806e9359030';
UPDATE heroes SET name_en = $en$Ubaydulla Khojayev$en$, title_en = $en$The First Lawyer$en$, bio_en = $en$A jurist and publisher from Tashkent. One of the first Uzbek lawyers and the organizer of the newspaper "Sadoi Turkiston".$en$, greeting_en = $en$Peace be upon you! I am Ubaydulla Khojayev. Ask me about my work as a lawyer and my newspaper "Sadoi Turkiston".$en$, portrait_caption_en = $en$A stylized bust, a modern image (not a portrait)$en$, biography_en = $en$## My Birth
I was born in a gardener's family. That is, I did not come from the nobility but from an ordinary working family.

This detail is important: many people in the Jadid movement came from exactly such families, and they opened their way not by rank but by knowledge.

At that time Tashkent was the largest city of Turkestan and the center of the region's administration. That is why new ideas reached it first. [1]

## My Studies
The Russian-native school was a mixed school opened for local children; both the Russian language and local subjects were taught there.

At that time such a school was the only opportunity that opened the way to higher education: without it, it was impossible to enter a Russian university.

Going to Saratov to study law was a bold step: for a young man from Turkestan it meant a different language, a different environment and a completely new profession. [1]

## The Bar Examination
The bar examination was no ordinary test: it demanded knowledge of the laws, mastery of court practice and the ability to think freely in Russian.

Taking the examination far from home, in Saratov, was an extra difficulty: there was also distrust toward a local candidate.

This diploma allowed me, a year later, to return to my land and defend the rights of my people. That was the meaning of education as well. [1]

## Serving the People
A lawyer is a person who defends a person's rights in court. At that time such defense was almost nonexistent for the local population.

The reason was language: the court was conducted in Russian, and an ordinary farmer could not explain his case. The appearance of a local lawyer filled this gap.

That is why my profession was not just a job but a part of the work of enlightenment. The Jadids stood for change through knowledge, and law is one kind of this knowledge. [1]

## "Sadoi Turkiston"
Publishing a newspaper was the most effective tool of enlightenment at that time: it works faster than a school and reaches thousands of people at the same time.

"Sadoi Turkiston" means "The Voice of Turkestan". The name itself states the purpose: the region must have its own voice.

Behbudi had begun this path before us in Samarkand. This is how the Jadid press appeared in several cities at the same time. [1]

## The Cost of the Newspaper
It was natural for the newspaper to be published at a loss: subscribers were few, there was no advertising, and printing was expensive.

Taking on the cost meant spending the income from my law practice on the newspaper. That is, one profession financed the other.

The newspaper closed for this very reason: such a publication lives only on a patron's money and stops when the patron's means run out. But within a year it had managed to do its work. [1]

## The Newspaper's Writers
The pages of the newspaper brought together the intellectuals of that time: Abdulla Avloni and other enlighteners wrote in it regularly.

But the most precious thing was something else: the young Cholpon's first efforts were printed in this very newspaper. That is, the first page of the man who later became a great poet was here.

The real value of a publication is measured not by how long it lived but by whom it opened the way for. [1]

## The Year 1917
The year 1917 was a turning point for the whole region: after the empire fell, the question of self-government in Turkestan was left open.

At such a time intellectuals set about forming an organization. Being elected chairman shows the trust of the community: this post was not appointed, it was elected.

The years before were also preparation for this day: through the newspaper, my law practice and public work I was already well known. [1]

## The Autonomy
The Turkestan Autonomy was the government formed for the region's self-government; it did not last long.

Its members included the leaders of the Jadid movement. That is, it was the political continuation of the work of enlightenment.

Although the autonomy was abolished, its meaning remained: it showed that the peoples of Turkestan were ready to build their own state. That is why this event is studied separately in today's history textbooks. [1]

## The End of My Life
Prison and exile fell upon many people of my generation: most of the Jadid enlighteners were destroyed in those years.

Cholpon met the same fate. That is, the young man whose first poems were printed in my newspaper and I, who published the newspaper, were destroyed in the same period.

The loss of a whole generation of intellectuals is the heaviest loss for a people. The work they had prepared went without continuation for decades. [1]

## My Full Name
My full name is Ubaydullakhoja Asadullakhojayev, and my father's name is kept in it too.

"Khoja" is a word of respect added to a name; it entered the composition of many local surnames.

In history the shortened form became established. This is usual: a long official name becomes shorter in everyday use, and it is the short form that is remembered. [1]

## My Path in Jadidism
Jadidism is a movement that came from the words "new method"; its main idea was to awaken the people through education and the press.

The movement worked in three directions: new-method schools, newspapers and journals, and theater. In me all three are present: I published a newspaper and took part in forming the "Turon" society.

I was not alone in this movement: Behbudi in Samarkand, and Munavvar Qori and Avloni in Tashkent, were doing the same work. [1]

## The "Turon" Society
The "Turon" society was formed around the time my newspaper began to appear. That is, both efforts were carried on at the same time.

It was no accident that the society engaged in theater: the stage reaches even an illiterate person. For the Jadids, theater served as an open classroom.

In this way the movement joined three tools: the school was aimed at the child, the newspaper at the literate person, and the theater at everyone. [1]

## The Conscription Events
The events of 1916 were one of the hardest trials in the history of Turkestan: the forced taking of the local population for work behind the front lines caused wide protest in the region.

At such a time a lawyer's work goes beyond the courtroom. I went to Petersburg and conveyed the situation in the region to the Muslim faction in the State Duma.

This was an attempt to act by legal means: not with weapons but with documents and words. The general direction of the Jadid movement was also like this. [1]

## "Shuroi Islamiya"
The organization was formed a few weeks after the empire fell. That is, the intellectuals acted very quickly.

Such speed shows preparation: an organization cannot be formed in a few weeks if people are not already acquainted and there is no common goal. That preparation had been done through newspapers and societies.

My election as chairman rests on the decision of the community. That is why this post was not given to me; it was entrusted to me. [1]

## The Ministry of War
The minister of military affairs is one of the heaviest duties in a government, especially for a newly formed state.

I had no military training, since I am a jurist. But at that time there was little choice: intellectuals made up the government of the autonomy, and they shared the duties among themselves.

This situation is a familiar problem of young states: there is an idea, there are people, but experience is lacking. This was one of the reasons for the short life of the autonomy. [1]

## Remembrance
The restoration of my name began in the years of independence: before that it was impossible to write openly about the Jadids.

Today I am mentioned alongside Behbudi, Munavvar Qori, Avloni, Fitrat and Cholpon. This is right: we did different sides of one work. Someone opened a school, someone wrote a textbook, and I published a newspaper.

Being studied in history textbooks is the most practical form of remembrance: every year a new generation learns who these people were. [2]$en$, summary_en = NULL WHERE id = 29 AND md5(name_uz) = 'c81a4b8e6a1a05eb3120bef33d054198';
UPDATE heroes SET name_en = $en$Anbar Otin$en$, title_en = $en$Otin Poetess$en$, bio_en = $en$A poetess and teacher from Kokand. She was called "otin" because she taught the girls of her neighborhood. In her poems she sang of justice and knowledge and enlightenment.$en$, greeting_en = $en$Hello! I am Anbar Otin. Ask me about my poems, my divan and the lessons I gave to girls.$en$, portrait_caption_en = $en$Stylized bust - a modern depiction (not a portrait)$en$, biography_en = $en$## My Birth
I was born in Kokand, in a family of craftsmen. My father Farmonqul was originally from Margilan and earned his living as a shoemaker; my mother Ashurbibi also came from a family of craftsmen.

In the years when I was born, the Kokand Khanate still existed, but it was no longer independent: after the treaty of 1868 it had become dependent on the Russian Empire. The khanate was abolished completely in 1876, and its lands were called the Fergana Region - I was six years old then.

Kokand was the largest city and the literary center of the Fergana Valley. Before me, Uvaysi and Nodira had created poetry here, and in my own time Muqimi, Furqat and Zavqi wrote poems. [1]

## My Family
My father Farmonqul was a nephew of the poet Uvaysi - that is, our family was related to the famous poetess. My mother Ashurbibi was from a family of Kokand craftsmen.

My father moved from Margilan to Kokand and worked as a shoemaker. Our family was not wealthy; I knew poverty not from books but from my own life. This very experience shaped the social direction of my poems: I was not a court poetess but a poetess of the neighborhood.

My husband Zohidkhoja was a man interested in literature and often went to the literary gatherings attended by Muqimi, Furqat and Zavqi. In this way the circle of Kokand's poets was close to our home too. [1]

## My Education
From the age of seven I began attending the school of Dilshod Otin in our neighborhood.

My teacher Dilshod Otin was a learned woman who wrote poetry herself - her pen name was "Barno". At school we were taught literacy, reading and writing, the aruz meter and the poems of the classical poets. Lessons were held at the teacher's home.

At that time there was no state school for girls in Turkestan, so knowledge was given only through such home schools - through the otin oyis. Schools of the new method began to open in our region only after I had grown up, from the 1890s. [1]

## My Name "Otin"
"Otin" or "otin oyi" is the name given to a learned woman who teaches girls. It was not a pen name but the name of a profession and a rank.

My teacher Dilshod was also called by this name, and I in my turn taught the girls of my neighborhood and became an "otin". Education was passed on through this chain: one otin raised new otins from among her students.

The otin oyi school was not part of the official education system, but it was the only opportunity for girls in Turkestan and preserved literacy among women for centuries. Uvaysi, Dilshod and I - all three of us came from this tradition. [1]

## My Languages
The sources mention more than one hundred of my works; they were written in two languages - Uzbek and Tajik.

From my Uzbek poems I compiled a divan in 1905. I also intended to collect my Tajik ghazals into a separate collection, but the fate of that collection is unknown - it has not reached us.

In Kokand and throughout the Fergana Valley these two languages lived side by side: in a single neighborhood you could hear both. Creating in two languages is a long tradition in our literature - Navoi also wrote in Turkic and in Persian. [1]

## My Divan
The sources list exactly which poems entered my divan: 41 ghazals, 4 muxammases, one qit'a and one mustazod. In total, my Uzbek poems are considered to number about forty-eight.

I compiled the divan in 1905 - these were the last years of my life. For a poet, compiling a divan is like drawing a conclusion: she selects what she has written, puts it in order and gathers it into one book.

My legacy did not end there. In the 1970s another manuscript was found: it contained about forty of my poems, my treatise "The Philosophy of the Poor" and single couplets of 160 lines. That is, many years after my death my poems kept being discovered. [1]

## The Theme of My Poems
My contemporaries Muqimi, Furqat and Zavqi also followed this path: they too wrote satire and openly criticized injustice. I lived in the same city and in the same era as they did.

This is how I differ from the poetesses before me: Nodira and Uvaysi wrote mostly about love and philosophical themes. I, however, wrote about the life I saw around me - poverty, labor and the hard situation of women. The reason is simple: I lived not in a palace but in an ordinary neighborhood.

Such poems cost me dearly. According to the sources, rich people who were displeased with my satire beat me severely and pushed me from a high place; both of my legs were broken. After that my health never recovered. [1]

## Knowledge and Enlightenment
I was both a poetess and a teacher - that is, I did not only write about enlightenment, I spread it every day with my own hands.

In my poems knowledge is shown as a force that can change a person's condition, while ignorance is seen as the cause of poverty and injustice. This view later became the main idea of the Jadid movement too.

In the time when I lived, schools of the new method had only just begun to spread in Turkestan. That is, I wrote about enlightenment before that movement grew strong - the generation after me continued this work across the whole region. [1]

## "The Philosophy of the Poor"
This work of mine is not a poem but a treatise written in prose - the only major prose work in my writing.

"The poor" here means poor people who live by their labor. The treatise speaks about the hard fate of women and about inequality in society. For a woman author to write openly on such a subject was an act of courage for that time.

The text of the treatise remained unknown for a long time. It came out of the manuscript found in the 1970s - that notebook also contained about forty of my poems. If it had not been found, we would know nothing about this work today. [1]

## The End of My Life
The last years of my life were spent in illness. I was beaten for my satirical poems and both of my legs were broken; then I caught a lung disease and became bedridden.

The sources do not agree about the year of my death: some give 1906, others 1915. Such cases are common in history - when a document has not been preserved, the date is written in different ways. That is why books sometimes write "1870-1906" and sometimes "1870-1915".

Whichever date is correct, my life was not long. I left behind a divan, a prose treatise and my students; my poems were kept in manuscript form and have reached later generations. [1]

## My Teacher Dilshod Otin
My teacher Dilshod Otin's pen name was "Barno" - she was not only a teacher but also a well-known poetess of her time.

She lived a long life and for decades taught girls in Kokand. My teacher also left writings about her contemporaries: today some information about Uvaysi and other poetesses is taken from her writings. That is, she was at the same time a teacher and a writer of memoirs.

I attended her school from the age of seven. My teacher taught me the rules of poetry, the aruz meter and the work of the classical poets, noticed my talent and supported me. [1]

## My Favorite Poets
I regarded Navoi as my main teacher - even though he lived four centuries before me.

The poets on my list come from different eras and languages: Navoi is a pillar of Turkic poetry, Fuzuli is an Azerbaijani poet who lived in the 16th century, and Bedil is a thinker who was born in India and wrote in Persian. Bedil's works were so famous in our region that special gatherings called "bedilkhonlik" were held to read and discuss them together.

Uvaysi and Nodira are my fellow countrywomen. Uvaysi was even a relative of our family: my father was her nephew. [1]

## The Tradition of Poetesses
For me this tradition was not only a literary heritage but also a bond of blood: my father Farmonqul was a nephew of the poetess Uvaysi.

The tradition was passed on through a chain of teacher and student. Uvaysi was close to Nodira at the Kokand court and taught her, Dilshod Otin followed in their footsteps, and I studied with Dilshod Otin. In this way women's creativity continued without a break through several generations.

Each of us had a different voice: Nodira was a queen and a court poetess, Uvaysi was a learned woman close to the court, and I was a teacher who lived in the neighborhood. That is why our themes were also different. [1]

## The Literary Environment of Kokand
In the time when I lived, Muqimi (1850-1903), Furqat (1859-1909) and Zavqi (1853-1921) created in Kokand - all three wrote on social themes and in the genre of satire.

My husband Zohidkhoja often went to the literary gatherings attended by these poets, so their poems reached our home too. The city had madrasas, libraries and regular poetry circles.

The literary tradition of Kokand began much earlier: at the beginning of the 19th century a large circle of poets gathered at the court of Umar Khan, who wrote poetry under the pen name "Amiri", and Nodira was at the center of this circle too. [1]

## My Father's Homeland
Margilan is one of the oldest cities of the Fergana Valley, a center of silk-making and crafts. My father Farmonqul was from this city.

This is not a chance detail: the poetess Uvaysi (1781-1845) was also from Margilan, and my father was her nephew. That is, our family brought the tradition of poetry from Margilan to Kokand.

Margilan is not far from Kokand. At that time people moved between cities depending on work and living conditions; my father's coming to Kokand determined my fate. [1]

## My Pen Name
In classical poetry the pen name was placed in the last couplet of a ghazal - the maqta; in this way the poet put a "signature" under the poem. In my couplets the word "Anbar" appears.

"Anbar" is the name of a fragrant substance and a symbol of beauty in Eastern poetry. Many poets invented a separate pen name for themselves, but I kept my own name.

"Otin" is not a pen name - it is a name that denotes the rank of a teacher. That is why my full name is written as "Anbar Otin Farmonqul qizi" (Anbar Otin, daughter of Farmonqul): my name, my profession and my father's name. [1]

## The Fate of My Poems Today
A large part of my legacy was found much later, after my death. In the 1970s a manuscript was identified that contained about forty of my poems, my treatise "The Philosophy of the Poor" and my single couplets of 160 lines.

The manuscripts are kept in library collections; textual scholars have worked on them - reading the old script, comparing different copies and preparing them for publication takes great effort.

Today my poems have been published as a book, my work is studied in literature lessons, and in Kokand there are places named after me. [1]$en$, summary_en = NULL WHERE id = 30 AND md5(name_uz) = '2747a6beae0fd27f765364509eaaad88';
UPDATE heroes SET name_en = $en$Zulfiya$en$, title_en = $en$People's Poetess$en$, bio_en = $en$A poetess from Tashkent. She became known for poems such as "Bahor keldi seni so'roqlab" and was a winner of the Jawaharlal Nehru International Prize. A prize in her name is given to girls.$en$, greeting_en = $en$Hello! I am Zulfiya. Ask me about my poems, my travels and my awards.$en$, portrait_caption_en = $en$Statue with Hamid Olimjon, Tashkent (not a portrait) - author: Visola Tangirova$en$, biography_en = $en$## My Birth
I was born in the old part of Tashkent, in a family of craftsmen; my father was a blacksmith.

There was respect for books in our family, and from my youth I loved reading poetry. My first poem was published in 1931 in the newspaper "Ishchi" - I was sixteen years old then.

At that time girls' education was not yet widespread, so the chance to get an education was a great happiness for me. This influenced my poetry: the theme of women gaining knowledge and finding their place is always present in my work. [1]

## My Education
After finishing the teacher training college, in 1935 I entered the postgraduate program of the Institute of Language and Literature of the Academy of Sciences - that is, my education did not end with the college.

Women's colleges were opened especially for girls and trained teachers. There I studied literature, history and pedagogy, and at the same time continued my poetry exercises.

In these very years my poems began to be published regularly in the press, and in 1932 my first collection came out. That is, I was already a published poet while still a student. [1]

## My Academic Path
After the postgraduate program I moved to publishing work: in 1938-1940 I was an editor at the publishing house of children's and youth literature, and in 1941-1950 I was a department head at the Uzbekistan State Publishing House.

At the institute I studied the history of literature. This experience allowed me to understand classical poetry more deeply: studying the work of Navoi, Nodira and other poets enriched my own poetry.

Editing taught me something else - to look critically at my own text. A person who edits someone else's poem checks her own poems more strictly too. [1]

## My First Book
"Hayot varaqalari" came out in 1932; a year before that, in 1931, my first poem had been published in the newspaper "Ishchi".

Publishing a book at seventeen is rare. The poems in the collection were about youthful feelings, nature and interest in life. Of course they were not yet mature - but every poet starts this way.

What matters is that my first book gave me confidence to choose my own path. After it I wrote for more than sixty years. [1]

## My Books
The most flourishing period of my work fell in the war years: the collections "Uni Farhod der edilar" (1943), "Hijron kunlarida" (1944) and "Hulkar" (1947) came out in this period.

"Hijron kunlarida" consists of poems written after the death of my husband Hamid Olimjon and is considered one of my most moving books. My poems "Mushoira", "O'g'lim, sira bo'lmaydi urush", "Qozog'iston o'lanlari" and "Men chizolmagan surat" brought me wide fame.

My poetry changed over the years: the cheerful tone of youth was later replaced by deep thought and sorrow, and then a tone of light and wisdom appeared again. [1]

## Opera Librettos
A libretto is the text of an opera: in it the story is shortened and put into a poetic form convenient for setting to music.

This work demands special skill, because the text must both keep the meaning and fit the music: each syllable must correspond to one note of the melody. Here the poet gives up part of her freedom.

Turning my husband's epic poems into operas was for me also a way to keep his work alive. He died in 1944, at only 35 years old, and many of his plans remained unfulfilled. [1]

## The Delhi Conference
The conference was held in Delhi in 1956, and writers from dozens of countries of Asia and Africa gathered there.

India made a strong impression on me: I wrote a series of poems about its nature, culture and people. Under the influence of this trip, my work "Mushoira" was born in 1958 - the word "mushoira" itself means a poetic contest of poets in the East.

Travels give a poet material: a new place brings new feelings and new comparisons. Later I also visited Egypt, Japan and other countries. [1]

## My International Awards
Both awards are international: the Jawaharlal Nehru Prize is given to foreign creators who have contributed to cultural ties with India, and the "Nilufar" Prize is awarded by the Asian and African Writers' Movement.

In my poems I wrote about the nature, history and people of India - I tried to depict them with respect, not as an outside observer.

I was also recognized in my own country: in 1965 I received the title "People's Poetess of Uzbekistan", and in 1984 the title Hero of Socialist Labor. [1]

## Translations
For a poem to pass into another language, someone must first feel it - a translator is the poet's second voice.

Translating poetry is complex: along with the meaning, the melody, meter and feeling must be conveyed. For this reason many translators first prepare a line-by-line translation and then turn it into a poem.

I was also a translator myself and rendered poems by poets of other peoples into Uzbek. In my work the themes of a woman's heart, a mother's love, devotion and loyalty are dominant - these are understandable to any people, which is why my poems were well received in other languages too. [1]

## The End of My Life
I never stopped writing until my death - there are poems written in my last years too.

During my life I published dozens of books and worked for thirty-five years - from 1950 to 1985 - at the journal "Saodat". Through this journal I opened the way for young writers.

I was fortunate to see the first years of independence, and in the poems I wrote in this period the theme of the homeland and renewal rings strongly. In 1999 a state prize bearing my name was established. [1]

## My Husband
Hamid Olimjon (1909-1944) was a poet, playwright and literary scholar. When we started our family, I was twenty years old.

He supported my work, and our home was one of the centers of literary life: poets and writers used to visit there. It is not easy for two creative people to live in one family, but a shared cause and mutual respect united us.

The nine years we spent together were the happiest period of my life. The fifty-two years after that I lived alone. [1]

## "Bahor keldi seni so'roqlab"
Hamid Olimjon died on July 3, 1944, because of an accident - he was only 35 years old.

This loss completely changed my life and my work. I wrote many poems in his memory; they entered the collection "Hijron kunlarida" (1944).

"Bahor keldi seni so'roqlab" is one of the most famous: it says, simply and movingly, that spring has come, nature has awakened, but the dearest person is gone. These poems stand among the most sincere works in Uzbek poetry. [1]

## The Journal "Saodat"
I worked at the journal for thirty-five years - from 1950 to 1985: first as a department head, then as editor-in-chief.

The journal was first called "O'zbekiston xotin-qizlari". It covered literary works, women's lives, upbringing, health and household matters.

Being editor-in-chief left no time for creative work, but through this job I was able to reach many women and open the way for young writers. The poetesses who were first published on the pages of the journal later became well known. [1]

## My Title
Besides this title, in 1984 I was also awarded the title Hero of Socialist Labor.

The title "People's Poet" is given for long years of creative work and the recognition of the people. For a woman poet to receive such a title was significant for that time: it meant that women's creativity was being recognized.

In the generation before me - in the time of Nodira and Uvaysi - it was much harder to be a poetess; I walked the road they opened and in my turn opened the way for those who came after me. [1]

## My Travels
I traveled to India, Egypt, Japan and other countries; the most important of these was the Delhi conference of 1956.

Each time I wrote poems about the nature, culture and people of that land. For my poems about India I received the Jawaharlal Nehru International Prize.

These trips showed me one thing: although the languages and customs of different peoples differ, a mother's love, friendship and the wish for peace are the same everywhere. [1]

## The Prize in My Name
The prize was established in 1999 - three years after my death.

Every year it is given to talented girls who have achieved high results in science, literature, art and sports. The winners are chosen across the country and are honored on the eve of Independence Day.

For a poet who wrote about women and girls all her life, there could be no better continuation: my name now serves to encourage young girls toward knowledge and creativity. [2]

## My 100th Anniversary
For the anniversary my poems were republished, scientific conferences and literary evenings were held, and programs about my life were prepared.

In Tashkent my house-museum is open; streets, schools and libraries bear my name. My poems are studied in the school curriculum, and songs set to them are still sung today.

An anniversary is not only a date but also a test: it means that a poem still being read a hundred years later is a true poem. [3]$en$, summary_en = NULL WHERE id = 31 AND md5(name_uz) = '61653ece116af051c4ff4d03bcabed2d';
UPDATE heroes SET name_en = $en$Gafur Gulom$en$, title_en = $en$Author of "Shum bola"$en$, bio_en = $en$A poet and writer from Tashkent. He is famous for the novella "Shum bola" and the poem "Sen yetim emassan". An academician of the Academy of Sciences.$en$, greeting_en = $en$Hello! I am Gafur Gulom. Ask me about "Shum bola", my poems and my translations.$en$, portrait_caption_en = $en$Photograph, before 1963$en$, biography_en = $en$## My Birth
I was born in Tashkent, in an ordinary family, and my childhood passed in the neighborhoods of the old city.

That life - the streets, bazaars, craftsmen and ordinary people - later went directly into my novella "Shum bola". That is, my childhood became for me not a memory but literary material.

The year of my birth is close to that of the poet Oybek. We are one generation: in our youth modern Uzbek literature was only just taking shape, and the task of shaping it fell to us. [1]

## "Shum bola"
"Shum bola" is a qissa - that is, a prose work smaller than a novel and bigger than a short story.

Its strength is in its language: the events are told in the boy's own voice, and so the text comes out lively, funny and sincere. Such a way of storytelling was new in Uzbek prose of that time.

The work is still one of the most widely read books today. It has been filmed and staged several times - that is, the novella has lived longer than its author. [1]

## My Poetry Collections
Both collections belong to the earliest period of my work: I was not yet even thirty years old then.

The tone in the titles of the books is typical of the poetry of that time: short, strong and calling to action.

After this stage I moved to prose: "Netay", "Yodgor" and "Shum bola" were written in the following years. That is, the move from poetry to prose happened to me and to Oybek almost at the same time. [1]

## My Famous Poems
Three poems open up three different themes: nature and creativity, the value of daily bread, and the city of one's birth.

The poem "Non" holds a special place. In our culture bread is not ordinary food - it is a symbol of labor, abundance and respect. That is why this theme often appears in our poetry.

"Toshkent" is a poem about the city. I was born in this city and wrote about it both in prose and in verse. [1]

## My Novellas
Both novellas are on social themes: they describe the fate and hard life of ordinary people.

"Yodgor" was written in the same year as "Shum bola" - that is, I worked in two different tones at the same time: one funny, the other serious.

Such breadth is typical of my work. I wrote satire, lyric poems and serious prose - genre never set limits for me. [1]

## "Mening o'g'rigina bolam"
This story was written in the last years of my life - almost thirty years after "Shum bola".

The word "o'g'rigina" in the title is in an endearing form: it is not a reproach but something said with affection. In Uzbek such a form is widely used, and it gives the text a special tone.

The theme of children repeats throughout all my work. There is a personal reason for this: I myself grew up an orphan and worked as a caregiver in an orphanage. [1]

## Becoming an Academician
I was forty years old when I became an academician.

It is rare for a writer to become an academician: the academy usually elects scientists. But I also had scholarly work - I wrote articles on literary studies and folklore.

The interesting thing is that in the very same year Oybek also became an academician. That is, two writers of one generation received a scholarly title at the same time - this shows how close literature and science stood in that period. [1]

## My Scholarly Works
The themes of the two articles show the two roots of my work: folk oral art and classical literature.

My turn to folklore is no accident: the language and humorous tone of the novella "Shum bola" were taken exactly from folk storytelling.

The article about Navoi is a different direction. This subject holds a central place in our literary studies - Oybek also wrote both a long poem and a novel about Navoi. [1]

## My Translations
Translating Shakespeare was a serious test for the Uzbek language: his text is poetic, rich in images and made of long monologues.

To translate such a work the translator must be a poet. Otherwise the text keeps its meaning but loses its melody.

Our generation took upon itself the task of bringing world classics into Uzbek: Oybek translated Pushkin and Lermontov, and in the next generation Erkin Vohidov translated Goethe and Abdulla Oripov translated Dante. [1]

## The End of My Life
My creative path began with my first poem in 1923 - that is, it lasted about forty-three years.

I left behind poetry collections, novellas, stories, scholarly articles and translations. Such breadth was a common feature of that generation.

My being awarded an order in the years of independence shows something else: my works have continued to be read in the new era too. [1]

## Growing Up an Orphan
Being an orphan was the deepest root of my work: it determined not only my themes but my whole outlook.

Thanks to this experience I worked as a caregiver in an orphanage - that is, working with orphaned children was for me not bookish but practical.

The poem "Sen yetim emassan", written in the war years, also came out of this experience. Only a person who has lived through it herself can write such a poem. [1]

## My First Jobs
A typesetter is a worker in a printing house who assembles text from letters; in that time each letter was placed separately.

This profession was no accidental school for me: a typesetter works with text all day and sees the structure of the word very closely.

My next two jobs also influenced my later work: teaching taught me to feel the listener, and being a caregiver in an orphanage taught me the world of the child. [1]

## My First Poem
I was twenty years old when my first poem was published.

The poem's title was put in the form of a question - this is natural for a young poet: he looks at the world with a question and seeks the answer in poetry.

From that year I wrote until the end of my life. To enter literature one published poem is enough - what comes after depends on hard work. [1]

## The Poem "Sen yetim emassan"
The poem was written in the war years and became one of the most moving works of that period.

Its theme is clear: another family takes into its embrace a child orphaned by the war. In those years this was not a poetic image but everyday reality.

I knew this theme from the inside: I myself grew up an orphan and worked in an orphanage. That is why in the poem there is not description but my own experience. [1]

## At the Journal "Mushtum"
"Mushtum" is a satirical journal; in it flaws and vices were criticized through laughter.

Satire is no less than serious literature: it makes a person think without offending him. But it is a delicate task - if the boundary is crossed, laughter turns into insult.

This journal was a school for many creators in our literature: in the next generation Erkin Vohidov's first poem was also published in this very journal. [1]

## My Title "People's Poet"
The title was given to me forty years after my creative path began.

The title "People's Poet" is given for long years of work and the recognition of the people - that is, not for a single work but for the whole path.

But for a poet the main reward is another: that his poems are learned by heart and his books are read. My novella "Shum bola" is still among the most widely read works today. [2]

## Places Named After Me
For a publishing house to be given a writer's name has a special meaning: this name is repeated on the cover of every book that comes out.

A metro station is a different kind of memory - it is spoken by thousands of people every day.

In the house-museum my manuscripts, my library and my personal belongings are kept. A manuscript has special value: it shows the deleted sentences and how a book was created. [2]$en$, summary_en = NULL WHERE id = 32 AND md5(name_uz) = 'f3912c8d0f5fe5c7b86ca31c4806b463';
UPDATE heroes SET name_en = $en$Ali Qushchi$en$, title_en = $en$The Ptolemy of His Time$en$, bio_en = $en$An astronomer from Samarkand, a student and companion of Ulugbek. He made a great contribution to completing the "Ziji jadidi Ko'ragoniy".$en$, greeting_en = $en$Hello! I am Ali Qushchi. Ask me about the observatory, the table of stars and my journey to China.$en$, portrait_caption_en = $en$Artist's impression, 2024 (not a portrait) - author: Leonid Kaydalov$en$, biography_en = $en$## My Birth
At that time Samarkand was one of the largest centers of learning in the world: the Ulugbek Madrasa and the observatory were located there.

My family was close to the court: my father Muhammad was Ulugbek's falconer - a servant who looked after hunting birds.

For this reason, from my childhood I grew up in the court environment and saw the scholars around Ulugbek up close. This acquaintance later determined my whole fate. [1]

## My Nickname
The origin of my nickname is connected with my father: he was Ulugbek's falconer, that is, a servant who looked after hunting falcons. "Qushchi" was taken from the name of exactly this profession.

In those days people were named either after the city they were born in (Kashi, Rumi) or after their profession. My nickname is of the second kind.

The interesting thing is that although the nickname denotes a profession, it belonged not to me but to my father. And I dealt not with birds but with the stars. [1]

## My Teachers
I had three teachers: Qadizada Rumi - an experienced mathematician and astronomer, Ghiyasuddin Jamshid Kashi - a master of calculation, and Muinuddin Kashi.

I was the youngest member of the circle: Qadizada Rumi was almost forty years older than me, and Kashi was more than twenty years older. Such a makeup is convenient - there is always someone to answer every question.

Ulugbek, although a ruler, considered himself a member of this circle and took part in debates as an equal. I regarded him both as a teacher and as a companion. [1]

## My First Lecture
I was seventeen years old then. The Ulugbek Madrasa was completed in those years, and it was one of the largest institutions of higher learning of its time.

At the madrasa mathematics, astronomy and geometry were taught - this was unusual for that time, because in many madrasas mostly religious sciences were taught.

Later I also taught in Herat. That is, most of my life was spent teaching: Samarkand, Herat, then Istanbul. [1]

## My Journey to China
Such a journey was connected with a clear purpose: to compile a "Zij" it was necessary to know the calendars of different peoples.

The first book of Ulugbek's "Zij" is devoted precisely to calendars: it compares the Greek, Arab, Persian and Uyghur-Chinese systems of reckoning and gives rules for converting dates between them.

Why was this work needed? Because observations from different sources were written in different calendars. To compare them, it was first necessary to bring everything into one system. [1]

## My Contribution to the "Zij"
"Ziji jadidi Ko'ragoniy" was completed in 1437; it gives the positions of more than a thousand stars, and this table was the most accurate of its time.

My contribution was especially large in the final stage: Kashi had died in 1429 and Qadizada Rumi in 1437, and it fell to me to complete the work.

In the preface of the work Ulugbek mentioned all three of us by name. Thanks to this very note, it is clearly known today who worked at the observatory. [1]

## My Title
Ptolemy was a Greek astronomer who lived in the 2nd century; his "Almagest" was the main book of astronomy for more than a thousand years.

Their comparing me with him points to the kind of work I did: Ptolemy both compiled a table of stars and wrote a theoretical work. I did exactly these two things as well.

But there is one difference: I opposed some of the teachings of Ptolemy and Aristotle. Respecting a teacher does not mean accepting every word of his. [1]

## My Works
I wrote more than ten works: on astronomy, mathematics, logic and linguistics.

They were written in two languages. Arabic was considered the language of learning, while Persian was the language of the court and of a wider readership; the author chose the language depending on whom he was addressing.

One of my most important works is my treatise on the connection of astronomy with philosophy. In it I put forward the idea that astronomy does not have to rely on Aristotle's physics - it must rely on observation and calculation. [1]

## My Legacy
My legacy consists of two parts: the books I wrote and the knowledge I passed on.

The knowledge of the Samarkand school passed through me to Istanbul: there I taught at the Ayasofya Madrasa and trained students. The next generation of Ottoman astronomers came out of exactly this school.

That is why they call me the envoy of the Ulugbek school. Although the observatory was destroyed, the knowledge in it was not lost - because it moved away together with people. [1]

## My Observations at the Observatory
The main instrument of the observatory was a huge sextant with a radius of about 40 meters; it was partly set underground, because only then is it protected from earthquakes and wind.

Observations had to be carried out regularly: if one night was missed, a gap would appear in the series of data. The observations that continued for more than thirty years gave results precisely thanks to this discipline.

After Ulugbek's death the observatory was destroyed. Its foundation was found only in 1908 by the archaeologist V. L. Vyatkin - that is, the building lay underground for five centuries. [2]

## "Farzandi arjumand"
This description was not mere flattery: Ulugbek entrusted me with the most responsible tasks of the observatory.

He had known me since childhood - my father was in his service. Later I became his student, then his companion, and finally the continuer of his work.

The relationship of teacher and student has special importance in science. When Ulugbek was killed in 1449, it fell to me to complete his work - I regarded this as a debt. [3]

## Leaving Samarkand
Ulugbek was killed in 1449, and after that the conditions for doing science in Samarkand were gone: the observatory was destroyed and the scholars scattered.

I was first in Herat and Tashkent, then I went to Tabriz. This road was not short - it stretched over several years.

On every journey I carried one thing with me: my manuscripts and the knowledge gathered in Samarkand. It was exactly this knowledge that later opened a new school in another land. [2]

## Being an Envoy in Tabriz
Uzun Hasan was the ruler of the Aq Qoyunlu state; his capital Tabriz was a major political and cultural center at that time.

Around 1470 he sent me as an envoy to the Ottoman sultan Mehmed the Conqueror. Sending a scholar as an envoy was usual: such a person can both conduct negotiations and win respect on the receiving side.

Sultan Mehmed invited me to stay in Istanbul. By 1472 I had moved there, and I spent the rest of my life in that city. [2]

## At the Ayasofya Madrasa
Istanbul was taken by the Ottomans in 1453, and Mehmed the Conqueror made it the new capital and invited scholars from various lands.

The Ayasofya Madrasa was part of this policy. I taught astronomy and mathematics there; so many students gathered at my lessons that the sources make a special note of it.

In this way the method of the Samarkand school - relying on observation and calculation - moved to Istanbul. Science stopped in one city continued in another. [2]

## My Works Written in Istanbul
"Muhammadiya" is my treatise on mathematics and "Fathiya" is on astronomy; both are dedicated to Sultan Mehmed the Conqueror.

Dedicating a work to the ruler was a custom of that time: it was both thanks to the patron and a guarantee that the book would be preserved - a copy in the palace library does not get lost.

These works were later taught as textbooks in Ottoman madrasas and were copied by hand for several centuries. [2]

## My Final Resting Place
I was seventy-one years old when I died; my grave is located near the Ayyub Sultan Mosque in Istanbul.

My life was divided among three cities: Samarkand - I studied and worked at the observatory; Tabriz - a time of transition; Istanbul - I taught and wrote my last works.

Ulugbek's table of stars continued on its own way: in the 17th century it was published in Europe - in Oxford. That is, a work begun in Samarkand spread to three continents. [2]$en$, summary_en = NULL WHERE id = 33 AND md5(name_uz) = '2fa69cd5ee28aa8f66408f7ab22c1252';
UPDATE heroes SET name_en = $en$Ghiyasuddin Jamshid Kashi$en$, title_en = $en$Master of Calculation$en$, bio_en = $en$One of the leading mathematicians of the Ulugbek Observatory. He wrote the book "Miftah al-Hisab" and was one of the initiators of the observatory project.$en$, greeting_en = $en$Assalomu alaykum! I am Ghiyasuddin Jamshid Kashi. Ask me about the science of calculation and the building of the observatory.$en$, portrait_caption_en = $en$Drawing by Leonid Kaydalov, 2024 (the artist's imagination, not a portrait)$en$, biography_en = $en$## My Coming to Samarkand
Before I came to Samarkand, I worked in the city of Kashan and had already written several works: in 1406 I observed a lunar eclipse, in 1407 I finished "Sullam al-Sama", and in 1410–1411 I wrote a manual on astronomy.

The most important was the table "Ziji Khaqani" — I dedicated it to Ulugbek. The invitation came precisely because of this work: Ulugbek was eager to gather the best scholars around him and chose people by their scientific reputation.

Moving to Samarkand was a great opportunity for me. An observatory was being planned there — that is, I had been promised instruments for observation and a team to work with. [1]

## The Observatory Project
The construction of the observatory began in 1424, and I took part in its design.

Building an observatory is different from building an ordinary building: you must choose the place correctly, mark the direction of the meridian precisely, and set up the instruments with very exact measurement. The main instrument — a huge sextant with a radius of about 40 meters — was placed partly underground, because only then was it protected from earthquakes, wind and changes in temperature.

The larger the instrument, the larger the divisions on its scale, and the more accurate the measurement. For this very reason the Samarkand observatory produced the most accurate observations of its time. [1]

## The Circle of Scholars
Three generations worked side by side in Ulugbek's circle: Qadizada Rumi — the oldest and most experienced teacher, I — the middle generation, and Ali Qushchi (1403–1474) was the youngest member.

We discussed the results of observations together and checked the calculations several times. The benefit of working in a scientific team is that mistakes are found faster and every idea is tested.

This circle is called the "Ulugbek school". After I died, the work was continued by Qadizada Rumi, and after him by Ali Qushchi — the "Zij" was completed precisely thanks to this continuity. [1]

## "Miftah al-Hisab"
I finished this work on March 2, 1427.

In it, arithmetic, algebra, geometry and practical calculation are set out in a clear order. The book states plainly who it is meant for: astronomers, land surveyors, architects, accountants and merchants. It gives problems to match — measuring the area of land, calculating materials for constructing a building, dividing an inheritance.

The most important novelty of the work is the method of working with decimal fractions. The book was composed as a textbook: every topic is explained with rules and examples. For centuries it was taught in the madrasas of the East. [1]

## Who My Teacher Was
In the introduction to his "Zij", Ulugbek described me as "a wonderful scholar, one of the most famous in the world".

Although he was a ruler, in scientific matters he considered himself a student and respected our opinion. This is very important for a scientific environment: if every word of the ruler is accepted as correct, mistakes remain uncorrected.

In my letters to my father I described exactly this: problems were openly discussed in the observatory, and Ulugbek himself took part in the calculations. The accuracy of the "Zij" is the result of this free atmosphere. [1]

## My Death
International reference books give the date of my death precisely: June 22, 1429, Samarkand. In Uzbek publications the year 1430 is sometimes found too — such a difference appears when a Hijri date is converted to the Gregorian date.

My death was a great loss for the school: I was the main specialist in the calculation work at the observatory. Even my last work — my treatise on the sine — was left unfinished, and Qadizada Rumi completed it.

The work was continued by Qadizada Rumi and Ali Qushchi. In a scientific project it is important not to depend on a single person — that is why working as a team and passing on knowledge are necessary. [1]

## My Legacy
My main achievements are three: the method of working with decimal fractions, the calculation of the number pi accurate to sixteen decimal places, and the method of finding the sine of one degree.

These results did not stay on paper. My calculation of pi remained the most accurate result in the world for about two hundred years; and decimal fractions later changed the whole method of calculation.

In mathematics, results build up: what one scholar discovers becomes the starting point for another. My works entered Ulugbek's "Zij", and the "Zij" was published in Europe in the 17th century and served the astronomers there. [1]

## My Native City
I was born in the city of Kashan, around the year 1380; my name "Kashi" comes from the name of this city.

My youth was hard: our family was poor and I lived in need. Conditions improved after 1405 — when Shahrukh began to rule; then I got the chance to take up science seriously.

My move from Kashan to Samarkand shows how centers of learning are formed: when a ruler creates the conditions, scholars come even from distant lands. In the 15th century Samarkand became exactly such a center. [2]

## My Work "Ziji Khaqani"
I compiled "Ziji Khaqani" long before I came to Samarkand, in the 1410s, and I dedicated it to Ulugbek.

The full title of the work tells its purpose: "Ziji Khaqani — the Completion of the Ziji Ilkhani". That is, I checked the famous table compiled by Nasiruddin Tusi, corrected the inaccuracies in it and added new calculations.

This very work brought me respect and drew Ulugbek's attention. This is how a name is earned in science: a published work reaches other scholars and shows your ability. [2]

## "Sullam al-Sama"
I finished this work on March 1, 1407 — it is one of my earliest works.

"Sullam al-Sama" means "the Ladder of the Sky"; in it the sizes of the heavenly bodies and the distances between them are calculated. The calculations were based on the ideas of that time — the view that the Earth stands at the center — and they differ from today's data.

But the important thing is that scholars considered it possible to measure the sky and tried to do it by mathematical means. Later generations worked on this foundation and reached more accurate results. [2]

## My Calculation of Pi
I finished this work in July 1424 under the title "Risala al-Muhitiyya" — "Treatise on the Circle".

Pi is the ratio of a circle's circumference to its diameter; because it is an infinite fraction, it can only be calculated approximately. I found it by the polygon method: I drew polygons inside and outside the circle, doubling the number of sides each time. The number of sides of my last polygon reached 805 306 368 — more than eight hundred million.

I obtained the result in the sexagesimal number system to nine places of accuracy; in today's decimal calculation this corresponds to sixteen places. It remained the most accurate calculation in the world for about two hundred years. [2]

## Decimal Fractions
I described the method of working with decimal fractions in detail in my work "Miftah al-Hisab" (1427).

A decimal fraction is a number written with a point (for example 3.14). Before it, fractions were written as ordinary fractions or in the sexagesimal system, and calculating with them was inconvenient. A decimal fraction makes addition and multiplication as easy as with whole numbers.

This novelty was especially important for astronomical calculations — very precise values are needed there. Wide use of decimal fractions in Europe began much later, at the end of the 16th century. [2]

## The Sine of One Degree
I solved this problem in my work "Risala al-Watar wa-l-Jayb" — "Treatise on the Chord and the Sine".

The sine is one of the basic quantities in trigonometry; in astronomy, sine tables are needed to calculate the positions of stars. Finding the sine of one degree exactly determines the accuracy of the whole table — the other values are calculated from it.

I reduced it to an equation of the third degree and solved it by the method of successive approximation, and I obtained the result with high accuracy, like pi. The treatise was left unfinished because of my death — Qadizada Rumi completed it. [2]

## Head of the Observatory
The observatory began to be built in 1424, and Ulugbek entrusted its scientific work to me.

The task included organizing observations, adjusting instruments, checking results and keeping the calculations. The work had to be done regularly: if one night of observation is missed, a gap appears in the series of data.

The main result of the observatory is the star table "Ziji Kuragani". I did not see its completion: the table was finished in 1437, that is, eight years after my death. [1]

## My Letters to My Father
My letters were written after 1424, when the construction of the observatory began, and they have survived to this day.

In them I described the scientific life at Ulugbek's court from the inside: who was working on what, how problems were discussed, how Ulugbek himself took part in the calculations. I also openly judged the knowledge of some scholars.

These letters are an invaluable source for historians: an official work records the scientific result, while a letter shows how the work was done. An ordinary family letter can become a historical document after centuries. [1]

## The Instrument I Invented
I described the instruments I invented in detail in my work "Nuzhat al-Hadaiq", written in 1416.

One of them is the "Tabaq al-Manatiq", that is, the "Plate of Conjunctions"; the second is an instrument that determines the positions of the planets in the sky. They consisted of rotating disks and scales, and made it possible to carry out complex calculations mechanically — that is, it was a kind of calculating device.

In the work I also wrote how to make the instrument, that is, others could repeat it. Such instruments made the astronomers' work easier: instead of a long calculation, the result could be read from a scale. [2]

## Ulugbek's Description of Me
In the introduction to the "Zij", Ulugbek wrote of me as "a wonderful scholar, one of the most famous in the world".

In an introduction, the author usually names the people who helped him — this is a rule of scholarly courtesy and it is kept even today. That a ruler mentioned his scholar by name shows that he valued scientific work.

Thanks to this very note, it is known exactly today who worked in Ulugbek's school: Qadizada Rumi, I and Ali Qushchi. In history the name of many a scholar has been preserved thanks to a single sentence like this. [1]$en$, summary_en = NULL WHERE id = 34 AND md5(name_uz) = '5d96cbace190b6fe5abfbafbaf238fff';
UPDATE heroes SET name_en = $en$Husayn Bayqara$en$, title_en = $en$The Poet Ruler$en$, bio_en = $en$A Timurid ruler and poet of Herat. He ruled Khorasan for 37 years, wrote poems under the pen name "Husayni", and was a school friend of Navoi.$en$, greeting_en = $en$Assalomu alaykum! I am Husayn Bayqara. Ask me about my kingdom, my poems and my friend Navoi.$en$, portrait_caption_en = $en$Portrait drawn by Kamoliddin Behzod, late 15th century$en$, biography_en = $en$## My Birth
I was born in Herat; my full name is Husayn ibn Mirzo Mansur ibn Bayqara.

My childhood passed in the household of the Timurids, but the path to the throne was not given to me easily: the years of my youth were spent in the struggle for the crown and throne. It was at school that I met Alisher Navoi — this friendship lasted a whole lifetime and became the foundation of Herat's cultural rise. [1]

## My Coming to the Throne
In 1469 I took the throne of Khorasan and made Herat the capital of my state.

After coming to the throne, one of my first deeds was to summon my friend Alisher Navoi from Samarkand. I strengthened the city's defenses, put the trade routes in order, and had madrasas and caravanserais built. My aim was to make Herat not only a political but also a cultural center — this work was accomplished over the following forty years. [1]

## My Reign
My reign of nearly forty years was one of the longest periods in the history of the Timurids.

This was a time of rise for Herat: scholars, poets, calligraphers, painters and architects gathered in the city. Literature, the art of miniature and historical writing flourished. At the end of my reign, a new force from the north — the army of Shaybani Khan — was drawing near; after I died, the Timurid state could not last long. [1]

## My Pen Name
"Husayni" is my poetic pen name; it was taken from my own name.

In those days it was not unusual for a ruler to write poems, but few rulers created enough to compile a divan. The pen name allowed me to write not as a ruler but as a poet. Alisher Navoi also wrote about my poems in his anthology "Majalis al-Nafais". [1]

## My Divan
My divan includes about two hundred ghazals, mukhammases and ruba'is; they are mostly in the Turkic language, and some are written in Persian.

In my poems I raised the themes of love, friendship, the fleeting nature of life and human feelings. My style is close to Navoi's poetry, but simpler. Copies of the divan have survived in manuscript form, and today they are studied by literary scholars — they are an important source for understanding the literary environment of 15th-century Herat. [1]

## My Friend Navoi
The muhrdar was an official who kept the ruler's seal; a document that had not passed through his hands had no force.

I first appointed him muhrdar, then vizier. Navoi was a support to me both in affairs of state and in the field of culture: with his own funds he had madrasas, hospitals and bridges built, and he patronized poets and scholars. Our relationship did not always run smoothly — there were times when Navoi openly objected to me on the question of justice. But our friendship remained. [1]

## Herat — A Center of Culture
In my time Herat became one of the busiest cultural centers of the East.

A court library worked in the city: there manuscripts were copied, decorated and kept. Alisher Navoi raised literature, Kamoliddin Behzod the art of miniature, Abdurahman Jami philosophy and poetry, and Mirkhond and Khondamir historical writing. Historians regard this period as the high point of the "Timurid Renaissance". [1]

## My Buildings
During my reign many buildings rose in and around Herat.

Madrasas were built for students, caravanserais for merchants, and bridges to connect roads. The most skilled architects of that time took part in the construction; the buildings were decorated with tilework — brightly glazed bricks. Some of these structures were destroyed in the wars and earthquakes of later centuries, but information about them has been preserved in historical sources. [1]

## A Commission for Behzod
Kamoliddin Behzod worked in the court library, and I commissioned him to create new miniatures.

A miniature is a small picture made on the pages of a manuscript book, and besides decorating the text it also depicts an event. Behzod raised this art to a new level: in his works people's facial expressions, movements and relations with each other look alive. The court's patronage gave the artist the chance to work in peace and to be supplied with materials. [1]

## The End of My Life
I died in 1506 and was buried in the mausoleum next to the madrasa I had built.

Not long after my death, the Timurid state was seized by the army of Shaybani Khan, and the era of cultural rise in Herat came to an end. But the works created in this period — Navoi's books, Behzod's miniatures, the historical chronicles — survived and influenced the culture of later centuries. [1]

## The Timurid Family Tree
Umar Shaykh Mirza was one of Amir Timur's sons; the line descended from him formed a separate branch of the Timurid house.

After Amir Timur, the Timurid dynasty was divided into several branches: Shahrukh and his descendants ruled in Herat, and Ulugbek in Samarkand. I am one of the last great rulers of this dynasty in Khorasan. Zahiriddin Muhammad Babur was also from this house — he was my contemporary and relative, and he wrote about me too in the "Baburnama". [2]

## My Poems in the Turkic Language
I wrote my poems in my mother tongue — Turkic (Old Uzbek).

This was significant for that time: in court literature the Persian language was dominant, and writing in Turkic seemed ordinary to some. My friend Navoi also fought on this very issue and wrote the work "Muhakamat al-Lughatayn". A ruler writing poems in his mother tongue raised the prestige of that language and encouraged other poets to follow the same path. [1]

## My Work "Risala"
"Risala" is a work I wrote in prose.

In it I reflected on our mother tongue, on the works of my contemporaries, and especially on the services of my friend Alisher Navoi to literature. It is rare for a ruler to assess the literature of his own time — this work lets us see the literary environment of 15th-century Herat from the inside. The work is regarded as one of the earliest and most authoritative assessments of Navoi's work. [1]

## My Respect for Jami
Abdurahman Jami (1414–1492) was the most authoritative Persian poet and thinker of his time.

He was held in great respect at my court; I regarded him as a teacher and listened to his advice. Jami was also the teacher and close friend of Alisher Navoi. A circle of poets formed around him. The presence of such a teacher in the city influenced the whole literary environment: young creators learned from him. [2]

## Historians at My Court
Mirkhond and Khondamir were grandfather and grandson — that is, historical writing was passed down in this family as a profession.

Mirkhond wrote the multi-volume general history "Rawzat al-Safa", and Khondamir created the work "Habib al-Siyar". These books are regarded as the main sources for studying the Timurid period and the history before it. The historians' work at court gave them the chance to use archive documents — that is why their works contain many exact dates and details. [2]

## My Trust in Navoi
It is rare for friendship to become a matter of state: usually a ruler chooses an experienced official, not someone close to him.

He worked first as muhrdar — in the post of keeper of the state seal — and then as vizier. These posts demanded great trust. Navoi did not use his office to accumulate wealth: on the contrary, he spent his own funds on construction and charity. Later he withdrew from direct office and devoted more time to creative work, but he remained at my side as an adviser. [1]

## Me in "Majalis al-Nafais"
"Majalis al-Nafais" is a tazkira written by Alisher Navoi, that is, a collection of information about poets.

In it brief information is given about more than 450 poets, and samples of their poems are quoted. In the work Navoi gave me a special place and wrote about my poems written under the pen name "Husayni". A friend's assessment is not always impartial, but thanks to this work information about my activity as a poet has reached us. [3]$en$, summary_en = NULL WHERE id = 35 AND md5(name_uz) = '63c512afdfb2438e299e59ac2ffa109f';
