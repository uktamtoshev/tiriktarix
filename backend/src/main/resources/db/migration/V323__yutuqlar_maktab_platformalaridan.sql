-- Yangi yutuqlar — maktab platformalaridagi nishonlar asosida.
--
-- MANBALAR. Duolingo: «Weekend Warrior» (shanba+yakshanba), «Sharpshooter»
-- (xatosiz ketma-ket), «Winner» (haftalik ligada birinchi), «Wildfire» va
-- «Sage» pog'onalari (30 kun, 5000 XP). Kahoot: «Archer» (aniqlik),
-- «Marathoner» (seriya). Khan Academy: video ko'rganlik, mahorat (turli
-- mavzular), vaqt bo'yicha nishonlar. ClassDojo: sinfga bog'liq mukofotlar.
-- Duolingo «Nocturnal» (kechqurun soat 22 dan keyin) ATAYLAB olinmadi —
-- bolalar platformasi tungi o'tirishni rag'batlantirmaydi; uning o'rniga
-- «Tong qushi».
--
-- Ko'rsatkichlar ro'yxati kodda (AchievementDefinition.Metric); CHECK shunga
-- moslab kengaytirildi. Yutuqning bajarilgani avvalgidek saqlanmaydi —
-- profil ma'lumotlaridan qayta hisoblanadi, shuning uchun eski profillar
-- yangi nishonlarni darhol, orqaga qarab oladi.

ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_metric_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_metric_check CHECK (metric IN (
    'XP', 'STREAK_DAYS', 'TOTAL_QUIZZES', 'PERFECT_QUIZZES', 'TOTAL_QUESTIONS',
    'CONVERSATIONS', 'HEROES_TALKED', 'RIDDLE_SOLVED',
    'FILMS_COMPLETED', 'DUEL_WINS', 'CLASS_JOINED', 'PERFECT_STREAK',
    'ERAS_EXPLORED', 'WEEKEND_DAYS', 'EARLY_QUIZZES', 'TOP_OF_CLASS_WEEK'));

INSERT INTO achievements (code, metric, target, title_uz, title_ru, description_uz, description_ru, emoji, ordinal) VALUES
('sinfdosh',            'CLASS_JOINED',      1,    'Sinfdosh',                 'Одноклассник',
 'Sinf kodini kiritib, sinfingga qo''shil',              'Введи код класса и присоединись к классу',           '🏫', 11),
('hafta-golibi',        'TOP_OF_CLASS_WEEK', 1,    'Hafta g''olibi',           'Победитель недели',
 'Shu hafta sinfda eng ko''p XP to''pla',                'Набери за неделю больше XP, чем все в классе',       '🥇', 12),
('mergan',              'PERFECT_STREAK',    3,    'Mergan',                   'Меткий стрелок',
 '3 ta testni ketma-ket xatosiz yakunla',                'Заверши три теста подряд без ошибок',                '🎯', 13),
('davrlar-sayyohi',     'ERAS_EXPLORED',     4,    'Davrlar sayyohi',          'Путешественник по эпохам',
 '4 xil davr bo''yicha test yech',                       'Пройди тесты по четырём разным эпохам',              '🗺️', 14),
('kino-ishqibozi',      'FILMS_COMPLETED',   3,    'Kino ishqibozi',           'Киноман',
 '3 ta hujjatli filmni oxirigacha ko''r',                'Досмотри три документальных фильма до конца',        '🎬', 15),
('bahodir',             'DUEL_WINS',         1,    'Bahodir',                  'Богатырь',
 'Bellashuvda birinchi g''alabani qozon',                'Одержи первую победу в дуэли',                       '⚔️', 16),
('bellashuv-chempioni', 'DUEL_WINS',         10,   'Bellashuv chempioni',      'Чемпион дуэлей',
 'Bellashuvda 10 marta g''alaba qozon',                  'Одержи десять побед в дуэлях',                       '🏆', 17),
('dam-olish-jangchisi', 'WEEKEND_DAYS',      2,    'Dam olish kuni jangchisi', 'Воин выходных',
 'Shanba ham, yakshanba ham test yech',                  'Пройди тест и в субботу, и в воскресенье',           '🏖️', 18),
('tong-qushi',          'EARLY_QUIZZES',     3,    'Tong qushi',               'Ранняя пташка',
 'Ertalab soat 8 gacha 3 ta test yech',                  'Пройди три теста до восьми утра',                    '🌅', 19),
('oy-olovda',           'STREAK_DAYS',       30,   'Oy olovda',                'Месяц в огне',
 '30 kunlik seriyaga erish',                             'Дотяни серию до тридцати дней',                      '🌋', 20),
('xazinabon',           'XP',                5000, 'Xazinabon',                'Хранитель сокровищ',
 '5000 XP to''pla',                                      'Набери 5000 XP',                                     '🏛️', 21),
('bilim-daryosi',       'TOTAL_QUESTIONS',   500,  'Bilim daryosi',            'Река знаний',
 'Jami 500 ta savolga javob ber',                        'Ответь всего на 500 вопросов',                       '🌊', 22);
