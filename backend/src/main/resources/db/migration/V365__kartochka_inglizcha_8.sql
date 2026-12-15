-- Fakt kartochkalarining inglizcha matni — 8-partiya.
--
-- OVOZ SAQLANADI: kartochkalar birinchi shaxsda («Men ...»), tarjimada ham shunday.
-- FAKT O'ZGARMAYDI: sana, ism, asar va joy nomi asl matndagidek.
-- XAVFSIZLIK: har qator md5(fact_uz) bo'yicha ham tekshiriladi — id boshqa
-- kartochkaga to'g'ri kelib qolsa (masalan, paneldan qo'shilgan), qator o'tkazib yuboriladi.
-- TEKSHIRUV: bu tarjima metodist ko'zidan o'tmagan. Ustunni paneldan tahrirlash mumkin;
-- bo'sh qoldirilsa — o'zbekcha asl matn ko'rsatiladi.

UPDATE fact_cards SET topic_en = $en$My Studies$en$, question_en = $en$At which madrasa did Is'hoqxon Ibrat study?$en$, fact_en = $en$At first I studied at an old-style school, then I studied at the Kokand madrasa and finished it in 1886.$en$, detail_en = $en$At first I studied at the old-style school in my village, then I studied at the Kokand madrasa.

At that time Kokand was the center of learning and culture of the Fergana Valley: it had many madrasas, libraries and circles of poets. I learned Arabic and Persian and read classical literature. The madrasa education gave me a foundation, but my later journeys completely broadened my outlook.$en$ WHERE id = 282 AND md5(fact_uz) = '85bcd7f65040420171a3ada7f243319f';
UPDATE fact_cards SET topic_en = $en$My Great Journey$en$, question_en = $en$Which cities did Is'hoqxon Ibrat visit on his journey?$en$, fact_en = $en$In 1887 I set out on the hajj and visited Istanbul, Sofia, Athens and Rome; then I lived in Jeddah, Bombay and Calcutta.$en$, detail_en = $en$I set out on the hajj, and then I embarked on a long journey: I visited the cities of Istanbul, Sofia, Athens and Rome, and then I headed east.

I traveled in India, China and other countries, where I saw schools, printing houses and libraries. The journey lasted several years. What I saw and learned led me to one clear conclusion: progress begins with knowledge. When I returned, I set about putting this conclusion into practice: I opened a school, compiled a dictionary and built a printing house.$en$ WHERE id = 283 AND md5(fact_uz) = '6ff800a108cb1b48a8a4a84a9e4c8536';
UPDATE fact_cards SET topic_en = $en$My Languages$en$, question_en = $en$Which languages did Is'hoqxon Ibrat learn?$en$, fact_en = $en$During my travels I learned Arabic, Persian, Hindi-Urdu and English perfectly.$en$, detail_en = $en$During my travels I learned Arabic, Persian, Hindi-Urdu and English.

Learning a language goes quickly on the road: through daily conversation, trade and talk, a person picks up a language in practice. The languages I knew allowed me to read books from different countries and to speak with people directly. Later, on the basis of this knowledge, I compiled a six-language dictionary, which was a very needed task at that time.$en$ WHERE id = 284 AND md5(fact_uz) = 'c8e164322d86068a8200baea274e3296';
UPDATE fact_cards SET topic_en = $en$My Return Home$en$, question_en = $en$When did Is'hoqxon Ibrat return to his homeland?$en$, fact_en = $en$In 1896 I returned to my homeland.$en$, detail_en = $en$After the long journey I returned to my native village of Turakurgan.

For someone who has seen many lands, returning is not an easy decision, but I had set myself the goal of applying knowledge in my own land. After returning, I worked in the service of a qadi, opened a school, worked on a dictionary and set up a printing house. All of this served one purpose: village children should receive an education just like city children.$en$ WHERE id = 285 AND md5(fact_uz) = '735bb959cdce01d4dc1a2a40359adf54';
UPDATE fact_cards SET topic_en = $en$My Six-Language Dictionary$en$, question_en = $en$What is Is'hoqxon Ibrat's six-language dictionary called?$en$, fact_en = $en$In 1901 I published my six-language dictionary, "Lug'ati sitta alsina," made up of Arabic, Persian, Hindi, Turkish, Uzbek and Russian words.$en$, detail_en = $en$"Lug'ati sitta alsina" means "Dictionary of Six Languages." In it, words in Arabic, Persian, Hindi, Turkish, Uzbek and Russian are compared.

The dictionary was meant for merchants, travelers and students: one could see the equivalents of a single word in six languages in one place. Such work demands great effort, because every word has to be checked and its correct equivalent found. The dictionary is regarded as one of the first multilingual dictionaries in Uzbek linguistics.$en$ WHERE id = 286 AND md5(fact_uz) = 'be54d6acc2a4c2b9fc4aab6f18717581';
UPDATE fact_cards SET topic_en = $en$My School$en$, question_en = $en$Where did Is'hoqxon Ibrat open a new-method school?$en$, fact_en = $en$In 1907 I opened a new-method school in Turakurgan.$en$, detail_en = $en$In 1907 I opened a new-method school in my own village of Turakurgan.

Opening such a school in a village was harder than in a city: a building, desks, textbooks and a teacher all had to be found. The school used the phonetic method, and the children learned to read and write quickly. I taught there myself, too. Opening the door of education to village children became one of my most important achievements.$en$ WHERE id = 287 AND md5(fact_uz) = '6b3c13390dbb43c4a5fae3699189b406';
UPDATE fact_cards SET topic_en = $en$My Printing House$en$, question_en = $en$What kind of printing house did Is'hoqxon Ibrat establish?$en$, fact_en = $en$In 1908 I established the lithographic printing house "Matbaai Ishoqiya" in my village.$en$, detail_en = $en$Opening a printing house in a village rather than in the capital was an unusual step: such enterprises were usually located in big cities.

Lithography is a stone-printing method: the text is written on a special stone, and copies are made from it. At that time this method was considered cheap and convenient. In the printing house I published my own books and the works of other authors. A printing house in a village was a unique thing: it made it possible to distribute books without depending on expensive city publishers.$en$ WHERE id = 288 AND md5(fact_uz) = 'c86fcf41b5c8ff5e45f7b08997b8f666';
UPDATE fact_cards SET topic_en = $en$My Works$en$, question_en = $en$What is Is'hoqxon Ibrat's work on the history of writing called?$en$, fact_en = $en$In 1909 my poetry collection "Ilmi Ibrat" came out, and in 1912 I created my work on the history of writing, "Jome' ul-xutut."$en$, detail_en = $en$My works belong to different fields: poetry, history, linguistics and the history of writing.

In my poetry collection "Ilmi Ibrat," the themes of enlightenment, labor and morality are raised. In my book devoted to the history of writing, the origins of the scripts of the world's peoples are described, and it is one of the first works on this subject written in Uzbek. The knowledge I gathered during my travels formed the basis of these works.$en$ WHERE id = 289 AND md5(fact_uz) = '605b851f2d3b72c840051afe43797227';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$At what age did Is'hoqxon Ibrat die?$en$, fact_en = $en$In 1937, at the age of 75, I died in the Andijan prison.$en$, detail_en = $en$My life came to an end in 1937, when I was seventy-five years old.

In those years many intellectuals were falsely accused and became victims of repression. For a long time my name was not mentioned. In the years of independence, however, my memory was restored: my works were republished, a museum was opened in my house in Turakurgan, and scholarly works were written about my life and activity.$en$ WHERE id = 290 AND md5(fact_uz) = '7e985219764adfbf6db8af5b0674e7f8';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When and where was Ubaydulla Khojayev born?$en$, fact_en = $en$I was born in 1878 in Tashkent, in a gardener's family.$en$, detail_en = $en$I was born in a gardener's family, that is, I came not from the nobility but from an ordinary working family.

This detail is important: many people in the Jadid movement came from exactly such families, and they made their way not through rank but through knowledge.

At that time Tashkent was the largest city of Turkestan and the center of the region's administration. For this reason new ideas reached it first.$en$ WHERE id = 291 AND md5(fact_uz) = '6c4943008c5f2b726c73f43b76c8ad6e';
UPDATE fact_cards SET topic_en = $en$My Studies$en$, question_en = $en$Where did Ubaydulla Khojayev study law?$en$, fact_en = $en$I finished a Russian-native school and studied law in Saratov.$en$, detail_en = $en$A Russian-native school was a mixed school opened for local children; both the Russian language and local subjects were taught in it.

At that time such a school was the only opportunity that opened the way to higher education: without it, it was impossible to enter a Russian university.

Going to Saratov to study law was a courageous step: for a young man from Turkestan it meant a different language, a different environment and a completely new profession.$en$ WHERE id = 292 AND md5(fact_uz) = '877ce63ccc61bf1dd9801855b34a0435';
UPDATE fact_cards SET topic_en = $en$The Lawyer's Exam$en$, question_en = $en$When did Ubaydulla Khojayev pass the lawyer's exam?$en$, fact_en = $en$In 1912 I passed the lawyer's exam at the Saratov district court.$en$, detail_en = $en$The lawyer's exam was no ordinary test: it required knowing the laws, mastering court practice and being able to reason freely in Russian.

Taking the exam far from home, in Saratov, was an added difficulty: there was also distrust there toward a local candidate.

This diploma allowed me, a year later, to return to my land and defend the rights of my people. That was the meaning of education, too.$en$ WHERE id = 293 AND md5(fact_uz) = '36480986de665790a8c0549419374288';
UPDATE fact_cards SET topic_en = $en$Serving the People$en$, question_en = $en$What is Ubaydulla Khojayev remembered for in history?$en$, fact_en = $en$In 1913 I returned to Tashkent and served the people as a lawyer; I was one of the first Uzbek lawyers.$en$, detail_en = $en$A lawyer is a person who defends someone's rights in court. At that time such defense hardly existed for the local population.

The reason was language: the court worked in Russian, and an ordinary peasant could not explain his case. The appearance of a local lawyer filled this gap.

For this reason my profession was not just a job; it was a part of the work of enlightenment. The Jadids favored change through knowledge, and law is one kind of this knowledge.$en$ WHERE id = 294 AND md5(fact_uz) = 'cf2a3e868a0a70a3b7db5930d2dedf0e';
UPDATE fact_cards SET topic_en = $en$"Sadoi Turkiston"$en$, question_en = $en$When did the newspaper "Sadoi Turkiston" begin to appear?$en$, fact_en = $en$In April 1914, together with my comrades, we began to publish the newspaper "Sadoi Turkiston."$en$, detail_en = $en$At that time publishing a newspaper was the most effective means of enlightenment: it worked faster than a school and reached thousands of people at once.

"Sadoi Turkiston" means "The Voice of Turkestan." The name itself expresses the aim: the region should have its own voice.

Before us, Behbudi had started on this path in Samarkand. In this way the Jadid press appeared in several cities at the same time.$en$ WHERE id = 295 AND md5(fact_uz) = 'f23cf19e2c4e0711337cf588ddad9532';
UPDATE fact_cards SET topic_en = $en$The Newspaper's Costs$en$, question_en = $en$When was the newspaper "Sadoi Turkiston" closed?$en$, fact_en = $en$Every issue of the newspaper came out at a loss, and I kept covering the costs myself. In 1915 the newspaper was closed.$en$, detail_en = $en$It was natural for the newspaper to come out at a loss: there were few subscribers, no advertising, and printing was expensive.

Covering the costs myself meant spending the income from my law practice on the newspaper. In other words, one profession financed the other.

The closing of the newspaper was for the same reason: such a publication lives only on a patron's money and stops when the patron's means run out. But within a year it had managed to do its work.$en$ WHERE id = 296 AND md5(fact_uz) = '21c2346d6fd1595d3c3764596b7e264d';
UPDATE fact_cards SET topic_en = $en$The Newspaper's Writers$en$, question_en = $en$Who took part in the pages of "Sadoi Turkiston"?$en$, fact_en = $en$Abdulla Avloni and other enlighteners took part in my newspaper's pages, and the early efforts of the young Cholpon were printed there.$en$, detail_en = $en$The pages of the newspaper gathered the intellectuals of that time in one place: Abdulla Avloni and other enlighteners wrote in it regularly.

The most valuable thing, however, was something else: the early efforts of the young Cholpon were printed in this very newspaper. That is, the first page of the man who later became a great poet was here.

The real value of a publication is measured not by how long it lived, but by whom it opened the way for.$en$ WHERE id = 297 AND md5(fact_uz) = '60bd50df773a16779015854f9eb641fb';
UPDATE fact_cards SET topic_en = $en$1917$en$, question_en = $en$Which society did Ubaydulla Khojayev become chairman of in 1917?$en$, fact_en = $en$In 1917 I was elected chairman of the Tashkent "Shuroi Islom" society.$en$, detail_en = $en$The year 1917 was a turning point for the whole region: after the empire fell, the question of self-government in Turkestan was left open.

At such a moment the intellectuals set about forming organizations. Being elected chairman shows the trust of the community: this post was not appointed but elected.

The years before had also been preparation for this day: through the newspaper, law practice and public work I was already well known.$en$ WHERE id = 298 AND md5(fact_uz) = 'd4ab18b253d12919d98edc35a79f9741';
UPDATE fact_cards SET topic_en = $en$Autonomy$en$, question_en = $en$In which state-building effort did Ubaydulla Khojayev take part?$en$, fact_en = $en$I took part in the affairs of the Turkestan Autonomy.$en$, detail_en = $en$The Turkestan Autonomy was a government formed for the region's self-rule; it did not last long.

Its membership included leaders of the Jadid movement, that is, it was the political continuation of the work of enlightenment.

Even though the Autonomy was abolished, its meaning remained: it showed that the peoples of Turkestan were ready to build their own state. For this reason this event is studied separately in today's history textbooks.$en$ WHERE id = 299 AND md5(fact_uz) = '40bc37551518218293de41365c64f6fb';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When and where did Ubaydulla Khojayev die?$en$, fact_en = $en$In 1938 I was arrested, and in 1939 I died in exile.$en$, detail_en = $en$Prison and exile fell upon many representatives of my generation: most of the Jadid enlighteners were destroyed in those years.

Cholpon met the same fate; that is, both the young man whose first poems were printed in my newspaper and I, who published the newspaper, were destroyed in the same period.

The loss of a whole generation of intellectuals is the heaviest loss for a people. And the work they had prepared was left uncontinued for decades.$en$ WHERE id = 300 AND md5(fact_uz) = 'b516b7abab0aec4364075528e7410d4f';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When and where was Anbar Otin born?$en$, fact_en = $en$I was born in 1870 in Kokand. My full name is Anbar Otin Farmonqul qizi.$en$, detail_en = $en$I came into the world in Kokand, in a craftsman's family. My father, Farmonqul, was originally from Margilan and made his living as a shoemaker; my mother, Ashurbibi, also came from a craftsman's family.

In the years I was born, the Kokand Khanate still existed, but it was not independent: after the treaty of 1868 it had become dependent on the Russian Empire. The khanate was abolished completely in 1876, and its lands were called the Fergana Region; I was six years old then.

Kokand was the largest city and the literary center of the Fergana Valley. Before me, Uvaysi and Nodira had created here, and in the period when I lived, Muqimi, Furqat and Zavqi wrote poetry.$en$ WHERE id = 301 AND md5(fact_uz) = '496adc03a4ef4482ad5d93e4a2f7baed';
UPDATE fact_cards SET topic_en = $en$My Family$en$, question_en = $en$Who were Anbar Otin's parents?$en$, fact_en = $en$My father was one of the followers of the poetess Uvaysi, and my mother, Ashurbibi, was a craftsman's daughter.$en$, detail_en = $en$My father, Farmonqul, was a nephew of the poetess Uvaysi, that is, our family was related to the famous poetess. My mother, Ashurbibi, was from a craftsman's family in Kokand.

My father moved from Margilan to Kokand and worked as a shoemaker. Our family was not wealthy; I knew poverty not from books but from my own life. It was exactly this experience that determined the social direction of my poems: I was a poetess of the neighborhood, not a court poetess.

My husband, Zohidkhoja, was a person interested in literature and used to attend literary circles where Muqimi, Furqat and Zavqi took part. In this way the circle of Kokand's poets was close to our home, too.$en$ WHERE id = 302 AND md5(fact_uz) = '3e39d2d518dc75f025fb6688572ede71';
UPDATE fact_cards SET topic_en = $en$My Studies$en$, question_en = $en$In whose school did Anbar Otin study?$en$, fact_en = $en$I studied at Dilshod otin's school.$en$, detail_en = $en$From the age of seven I began attending Dilshod otin's school in our neighborhood.

My teacher, Dilshod otin, was a knowledgeable woman who wrote poetry herself; her pen name was "Barno." At the school we were taught literacy, reading and writing, the aruz meter and the poems of the classical poets. Lessons took place in the teacher's home.

At that time there was no state school for girls in Turkestan, so knowledge was given only through such home schools run by otin oyis. New-method schools began to open in our region only after I had grown up, from the 1890s.$en$ WHERE id = 303 AND md5(fact_uz) = 'b96e8da91f00bc704cb696b3c2f62a4e';
UPDATE fact_cards SET topic_en = $en$My Title "Otin"$en$, question_en = $en$Why was Anbar Otin called "otin"?$en$, fact_en = $en$Because, alongside writing poetry, I taught the girls of my neighborhood, I was called "otin."$en$, detail_en = $en$"Otin," or "otin oyi," is the title given to a learned woman who teaches girls. It was not a pen name but the name of a profession and a rank.

My teacher Dilshod was also called by this title, and I in turn became an "otin" by teaching the girls of my neighborhood. Education was passed on through this chain: one otin raised a new otin from her pupils.

The otin oyi school was not part of the formal education system, but it was the only opportunity for girls in Turkestan and preserved literacy among women for centuries. Uvaysi, Dilshod and I all came from this tradition.$en$ WHERE id = 304 AND md5(fact_uz) = 'ee12fa019df6a7a031862b0c41034c93';
UPDATE fact_cards SET topic_en = $en$My Languages$en$, question_en = $en$In which languages did Anbar Otin write?$en$, fact_en = $en$I wrote in the Uzbek and Tajik languages.$en$, detail_en = $en$The sources mention more than a hundred of my works; they were written in two languages, Uzbek and Tajik.

In 1905 I compiled a divan from my Uzbek poems. I also intended to gather my Tajik ghazals into a separate collection, but the fate of this collection is unknown; it has not reached us.

In Kokand and all across the Fergana Valley these two languages lived side by side: both could be heard in a single neighborhood. Writing in two languages is a long tradition in our literature; Navoi, too, wrote in Turkic and Persian.$en$ WHERE id = 305 AND md5(fact_uz) = '35f59dd0bba23d85c94b75ea4175d68f';
UPDATE fact_cards SET topic_en = $en$My Divan$en$, question_en = $en$How many ghazals are gathered in Anbar Otin's divan?$en$, fact_en = $en$In 1905 I compiled a divan from my Uzbek poems: it contains 41 ghazals, 4 muhammas, a qit'a, a masnavi and a mustazad.$en$, detail_en = $en$The sources list exactly which poems entered my divan: 41 ghazals, 4 muhammas, one qit'a and one mustazad. My Uzbek poems in total are estimated at nearly forty-eight.

I compiled the divan in 1905, which was in the last years of my life. For a poet, compiling a divan is like drawing a conclusion: she selects what she has written, puts it in order and gathers it into one book.

My legacy did not end there. In the 1970s another manuscript was found: it contained nearly forty of my poems, my treatise "Qarolar falsafasi" and single couplets totaling 160 lines. That is, many years after my death my poems kept being discovered.$en$ WHERE id = 306 AND md5(fact_uz) = 'fa939552976972e6f4294c6e767c0873';
UPDATE fact_cards SET topic_en = $en$The Theme of My Poems$en$, question_en = $en$What is the main theme of Anbar Otin's poems?$en$, fact_en = $en$Most of my poems are on social themes: I wrote about injustice and the condition of working people.$en$, detail_en = $en$My contemporaries Muqimi, Furqat and Zavqi also followed this path: they too wrote satire and openly criticized injustice. I lived with them in the same city and in the same period.

This is a point of difference from the poetesses before me: Nodira and Uvaysi wrote mainly on love and philosophical themes. I wrote about the life I saw around me: poverty, labor and the hard condition of women. The reason is simple: I lived not in a palace but in an ordinary neighborhood.

Such poems cost me dearly. According to the sources, wealthy people displeased with my satire beat me badly and pushed me off a high place; both of my legs were broken. After that my health never recovered.$en$ WHERE id = 307 AND md5(fact_uz) = '3f314267f557db2cc7d351b94830e219';
UPDATE fact_cards SET topic_en = $en$Knowledge and Enlightenment$en$, question_en = $en$What did Anbar Otin glorify in her poems?$en$, fact_en = $en$In my poems I glorified knowledge and enlightenment.$en$, detail_en = $en$I was both a poetess and a teacher, that is, I did not only write about enlightenment but spread it every day with my own hands.

In my poems knowledge is shown as a force that can change a person's condition, while ignorance is regarded as the cause of poverty and injustice. This view later became the main idea of the Jadid movement as well.

In the period when I lived, new-method schools were only just beginning to spread in Turkestan. That is, I wrote about enlightenment before that movement grew stronger; the generation after me carried this work on across the whole region.$en$ WHERE id = 308 AND md5(fact_uz) = '240fa27f950ed6ffa13fd26541feaff2';
UPDATE fact_cards SET topic_en = $en$"Qarolar falsafasi"$en$, question_en = $en$What is Anbar Otin's work "Qarolar falsafasi" about?$en$, fact_en = $en$In my work "Qarolar falsafasi" I spoke about the hard condition of women.$en$, detail_en = $en$This work of mine is not a poem but a treatise written in prose; it is the only major prose work in my writing.

"Qarolar" here means poor people who make their living by their labor. The treatise speaks about the hard fate of women and about inequality in society. For a woman author to write openly on such a subject was an act of courage for that time.

The text of the treatise remained unknown for a long time. It came out of the manuscript found in the 1970s; in that same notebook there were nearly forty of my poems as well. If it had not been found, we would know nothing about this work today.$en$ WHERE id = 309 AND md5(fact_uz) = 'd13af55e1ced2889e6e7b122aa2aae96';
UPDATE fact_cards SET topic_en = $en$The End of My Life$en$, question_en = $en$When and where did Anbar Otin die?$en$, fact_en = $en$I died in 1906 in Kokand.$en$, detail_en = $en$The last years of my life were spent in illness. I was beaten for my satirical poems and both of my legs were broken; then I fell ill with a lung disease and became bedridden.

The sources are not unanimous about the year of my death: some give 1906, others 1915. Such a thing often happens in history: when a document has not been preserved, the date is written in different ways. That is why books sometimes write "1870-1906" and sometimes "1870-1915."

Whichever date is correct, my life was not long. Behind me remained a divan, a prose treatise and my pupils; my poems were preserved in manuscript and reached later generations.$en$ WHERE id = 310 AND md5(fact_uz) = '038497570d9576d9de23cf71869dd25a';
UPDATE fact_cards SET topic_en = $en$My Birth$en$, question_en = $en$When and where was Zulfiya born?$en$, fact_en = $en$I was born on March 1, 1915 in Tashkent, in a craftsman's family. My full name is Zulfiya Isroilova.$en$, detail_en = $en$I came into the world in the old part of Tashkent, in a craftsman's family; my father was a blacksmith.

There was respect for books in our family, and from my early years I loved reading poetry. My first poem was printed in the newspaper "Ishchi" in 1931; I was sixteen then.

At that time girls' education was not yet widespread, so the chance to get an education was a great joy for me. This influenced my poetry: the theme of women gaining knowledge and finding their place is always present in my work.$en$ WHERE id = 311 AND md5(fact_uz) = 'c98adba3ba6edbf3f1116ccaf7a08e08';
UPDATE fact_cards SET topic_en = $en$My Studies$en$, question_en = $en$Where did Zulfiya begin her poetry practice?$en$, fact_en = $en$In 1931-1934 I studied at the women's teacher-training school, and I began my poetry practice in a literature circle.$en$, detail_en = $en$After finishing the school, in 1935 I entered the postgraduate program of the Institute of Language and Literature of the Academy of Sciences; that is, my education did not end with the school.

Women's schools were opened specially for girls and trained teachers. There I studied literature, history and pedagogy, and at the same time I continued my poetry practice.

In these very years my poems began to be printed regularly in the press, and in 1932 my first collection came out. That is, I was a poetess with a book while still a student.$en$ WHERE id = 312 AND md5(fact_uz) = '46e96bdab608da7611f0817ff30df8b1';
UPDATE fact_cards SET topic_en = $en$My Academic Path$en$, question_en = $en$At which institute did Zulfiya study?$en$, fact_en = $en$In 1935-1938 I studied at the Institute of Language and Literature of the Academy of Sciences.$en$, detail_en = $en$After the postgraduate program I moved into publishing work: in 1938-1940 I was an editor at the publishing house of children's and youth literature, and in 1941-1950 I was a department head at the Uzbekistan State Publishing House.

At the institute I studied the history of literature. This experience made it possible to understand classical poetry more deeply: studying the work of Navoi, Nodira and other poets enriched my own poetry.

Editing taught me something else: a critical view of my own text. A person who edits another's poem checks her own poems more strictly, too.$en$ WHERE id = 313 AND md5(fact_uz) = '3ef5002390ab7d73f744d849311a097b';
UPDATE fact_cards SET topic_en = $en$My First Book$en$, question_en = $en$What is Zulfiya's first poetry collection called?$en$, fact_en = $en$In 1932 my first poetry collection, "Hayot varaqlari," came out.$en$, detail_en = $en$"Hayot varaqalari" came out in 1932; a year before that, in 1931, my first poem had been printed in the newspaper "Ishchi."

Publishing a book at seventeen is a rare thing. The poems in the collection were about youthful feelings, nature and an interest in life. Of course, they were not yet mature, but every poet begins like this.

What matters is that the first book gave me confidence to choose my own path. After that I wrote for more than sixty years.$en$ WHERE id = 314 AND md5(fact_uz) = '01cb0209cc5d5c9022ce2d11645e0d92';
UPDATE fact_cards SET topic_en = $en$My Books$en$, question_en = $en$Which collections of Zulfiya were published?$en$, fact_en = $en$My collections "Qizlar qo'shig'i" (1938), "Hijron kunlarida" (1944), "Tong qo'shig'i" (1953) and "Kuylarim sizga" (1965) were published.$en$, detail_en = $en$The flowering of my work fell in the war years: the collections "Uni Farhod der edilar" (1943), "Hijron kunlarida" (1944) and "Hulkar" (1947) came out in this period.

"Hijron kunlarida" consists of poems written after the death of my husband, Hamid Olimjon, and it is regarded as one of my most moving books. My poems "Mushoira," "O'g'lim, sira bo'lmaydi urush," "Qozog'iston o'lanlari" and "Men chizolmagan surat" brought me wide fame.

My poetry changed over the years: the cheerful tone of youth was later replaced by deep thought and grief, and then a tone of light and wisdom appeared again.$en$ WHERE id = 315 AND md5(fact_uz) = '23b2cafb98a4dfa513593a2749248b60';
UPDATE fact_cards SET topic_en = $en$Opera Librettos$en$, question_en = $en$On whose epic poems did Zulfiya base her opera librettos?$en$, fact_en = $en$I created opera librettos based on the epic poems of Hamid Olimjon.$en$, detail_en = $en$A libretto is the text of an opera: in it the story is shortened and put into a poetic form convenient for setting to music.

This work demands special skill, because the text must both keep its meaning and fit the music: every syllable must correspond to one note of the melody. Here the poet gives up part of her freedom.

Turning my husband's epic poems into operas was also, for me, a way of keeping his work alive. He died in 1944, at only 35 years of age, and many of his plans remained unfulfilled.$en$ WHERE id = 316 AND md5(fact_uz) = '378c7d870f9b4507774267dc69178888';
