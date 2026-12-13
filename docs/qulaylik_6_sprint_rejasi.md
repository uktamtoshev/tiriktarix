# План удобства для ученика и учителя — 6 спринтов
Составлен 6 ноября 2026 по результатам аудита сайта (4 области) и разбора 13 групп образовательных платформ: ABCmouse, Anki, Assassin's Creed Discovery Tour (guided tours, curriculum guides), BBC Bitesize (revision guides, tests, class clips, app flashcards), Baamboozle, Blooket, Brainscape, Brilliant, CBBC / Horrible Histories 'Who am I?' quizzes, Canvas LMS, ChronoZoom (zoomable timeline), Civilization VI / Civilopedia (in-game encyclopedia, Historic Moments timeline), ClassDojo, Codecademy, Coursera, Crash Course History (short explanatory video), DreamBox, Duolingo, Duolingo / Duolingo for Schools, Duolingo ABC, Duolingo Math, Duolingo for Schools, Eduson (корпоративная платформа — для детей не подходит, фишек не взято), Epic!, Foxford, Gimkit, Google Arts & Culture (deep zoom, Today in history), Google Classroom, Histography (dot timeline), IXL, Kahoot!, Khan Academy, Khan Academy (teacher dashboard + mastery system), Khan Academy Kids, Khan Academy Kids (ages 2–8: learning path, guide character, offline mode, collections), Khan Academy Reimagined (classroom experience 2025: Missions, Gems, Gem Jam, reports), Khanmigo (AI tutor / teacher assistant — only mechanics, not the paid service), Kundalik.com / eMaktab (Kundalik.Family), LEGO Education, Memrise, Mentimeter, Microsoft Teams for Education, Minecraft Education, Mission US (role-play missions, Think Fast review, classroom guides), Moodle, National Geographic Kids / Ducksters (short fact pages + quiz), Nearpod, Osmo, PBS Kids, Padlet, Pear Deck, Prodigy, Quizizz (Wayground), Quizlet, RemNote, Roblox, Scratch / ScratchJr, Seesaw, Skysmart Класс (интерактивная тетрадь), Smithsonian Learning Lab (collections, hotspots, assign to roster), Sololearn, Starfall, SuperMemo, The Oregon Trail (decision/consequence loop), TimeMaps (atlas + encyclopedia), Toca Boca, Uchi.ru, Udemy, Wikipedia / Britannica On this day, Wordle (NYT), Wordwall, ZiyoNET / Maktab.uz (библиотека и Q&A — только как контекст), edX / Open edX, Известные мировые механики (Duolingo, Kahoot, Quizlet) — помечены evidence=known, Яндекс Учебник.
Бэклог: 85 пунктов, из них в план вошли 40. Три альтернативных плана оценивала панель из трёх судей (методист, директор школы, тех-лид); за основу взят «сбалансированный» план с поправками судей.
## Итог

Финальный план — 6 спринтов, 40 пунктов, 32,5 «дня» (4,0 / 4,5 / 6,0 / 6,0 / 6,0 / 6,0): за основу взят победивший «balanced-quickwins», но по требованию судей фундамент quiz_answers (B10) поднят в спринт 1, чеклист первого урока учителя (B81) и «Sinf jangi» (B62) — в спринт 2 рядом с QR-приглашением, честные экраны ошибок (B37) — в спринт 3, а вместо полировки B40–B42/B54/B23 добавлены печатные материалы (B63), «Meni sinab ko'r» (B19), учительская регистрация (B52), игровые шаблоны (B73), задание по ссылке без входа (B77) и набор урока «Bugungi dars» (B64). Каждый спринт отдаёт ценность и ученику, и учителю: S1 — «куда идти дальше» и посадка класса, S2 — привычка дня и первый урок, S3 — мост «задания + рейтинг класса + тетрадь ошибок», S4 — замкнутый цикл обучения и отчёт по трудным вопросам с экспортом в Kundalik, S5 — мотивация, наставник и учитель как роль, S6 — игры, урок одной кнопкой, вход без барьеров, PWA и скорость. Все зависимости строго межспринтовые, единственный L-пункт (B27) — в спринте 3; все 11 пунктов impact 5 вошли, из 39 пунктов impact 4 вошли 29, пропущены пять L-пунктов (B09, B13, B39, B61, B76) и пять M (B16, B26, B45, B60, B82) — они первые кандидаты на следующий цикл. В спринте 6 рекомендуется делать B44 (производительность) первым, а B38 (PWA/service worker) последним, чтобы precache не зафиксировал старые ассеты.
Статус: ⬜ не начат · 🔄 в работе · ✅ сделан

## Спринт 1. Быстрые победы и фундамент данных ✅

**Цель.** Ученик с первого спринта знает, куда вернуться и что делать после теста, видит прогресс в каталогах и не упирается в битые ссылки и вечную загрузку; учитель находит панель с детского сайта и сажает класс за один урок. Закладывается таблица quiz_answers — основа тетради ошибок, подсказок и отчёта по вопросам в следующих спринтах.

### B01 · Карточка «Продолжить» на главной / Bosh sahifada «Davom etish» kartasi
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: Coursera, Udemy, Codecademy, Khan Academy (Continue), аудит: путь ученика.

Вошедший ученик видит на главной над вратами карточку «Sen shu yerda to'xtagan eding: …» с последним предком, тестом, эпохой или недосмотренным фильмом и одной кнопкой продолжить. Первая версия хранит запись в localStorage `tirik-last` {href, label, ts}; её пишут страница чата с предком, QuizRunner, библиотека и плеер фильмов. В лёгком режиме и офлайн используется тот же источник, без запросов к серверу. Позже источник заменяется на GET /api/profile/last-activity без изменения разметки.

Критерии приёмки:
- Гость (нет токена) на главной карточку не видит, даже если в localStorage есть tirik-last.
- Вошедший ученик после открытия /qahramonlar/amir-temur видит на главной над вратами карточку с именем предка и кнопкой, ведущей на /qahramonlar/amir-temur; на RU имя берётся из nameRu.
- После старта теста эпохи карточка показывает «<Davr> · <Oson/O'rta/Qiyin>» и ведёт на /testlar.
- После нажатия «Ko'rish» у фильма карточка ведёт на /filmlar?film=<id>, и эта страница открывается с выбранным фильмом.
- Выбор фильтра эпохи в библиотеке даёт карточку с href /kutubxona?davr=<code>.
- Запись старше 30 суток, с битым JSON или с чужим clientId не показывается; выход из аккаунта скрывает карточку без ошибок в консоли.
- В лёгком режиме карточка рендерится без анимаций (нет классов tt-reveal/tt-ember), в офлайне главная с карточкой не делает лишних запросов.
- Все тексты карточки есть в uz и ru через useT; переключение LangSwitch меняет их без перезагрузки.
- vitest: тесты lastActivity.test.ts и ContinueCard.test.tsx зелёные; `npm run lint` без ошибок.

### B06 · Экран результата теста: «что дальше» / Test natijasi ekrani: «keyingi qadam»
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: Coursera (What to learn next), Codecademy, Khan Academy (Up next), Blooket Study, аудит: экран результата — тупик.

После завершения теста в QuizRunner и FilmQuiz ученик вместо тупикового экрана видит блок действий: «Qayta urinish» (тренировка без XP), «Shu davr kartochkalari» (библиотека с фильтром эпохи), «Ajdod bilan gaplash» (герой эпохи) и «Boshqa daraja/davr». При результате ниже 60% первой стоит подсказка «Avval kartochkalar bilan takrorla». Используется уже существующий колбэк onFinished, сервер не меняется. Этот же блок позже принимает карточки рекомендаций B07.

Критерии приёмки:
- После теста эпохи с результатом 5/20 первой строкой стоит подсказка «Avval kartochkalar bilan takrorla…», а первая (золотая) кнопка — «Shu davr kartochkalari» со ссылкой /kutubxona?davr=<code>.
- При результате 15/20 первой (золотой) стоит «Qayta urinish (mashq)»; нажатие запрашивает новые вопросы (новый GET /api/quiz/era/{code}) и показывает тест заново; повторный submit приходит с firstAttempt=false и 0 XP (режим тренировки).
- «Boshqa daraja» возвращает на шаг выбора оружия той же эпохи; «Boshqa davr» ведёт на /testlar.
- После микро-теста предка «Ajdod bilan gaplash» ведёт на /qahramonlar/<slug>, «kartochkalar» — на /kutubxona?ajdod=<slug>.
- После теста по фильму блок показан, retry заново запрашивает /api/quiz/film/{id}; внутренняя кнопка «Yana urinish» не дублируется.
- /kutubxona?davr=temuriylar открывается с активным фильтром эпохи, /kutubxona?ajdod=amir-temur — с фильтром предка; /qahramonlar?davr=temuriylar — с активным чипом эпохи; ручной клик по чипу перебивает URL.
- Домашняя загадка (scope riddle) блок не показывает.
- Все подписи есть в uz и ru; `npm run lint` и vitest зелёные.

### B08 · Прогресс на карточках эпох, предков и фильмов / Davrlar, ajdodlar va filmlar kartalarida progress
Для кого: ученик. Объём: S (полдня). Бэкенд: да. Откуда идея: Khan Academy Reimagined (visible progress), Brainscape (deck mastery %), аудит: нет индикации прогресса в каталогах.

Новый GET /api/profile/progress-summary одним запросом отдаёт лучший балл по каждой эпохе и герою (уже считаются в AvatarUnlockService.statsOf), факт беседы с предком и просмотренные фильмы. В /testlar на карточке эпохи появляется бейдж «Eng yaxshi: 14/20 · Oson» или «Hali yechilmagan», на медальоне предка в /qahramonlar — точки «gaplashilgan» и «mini-test ✓», в /filmlar остаётся «Ko'rilgan». В лёгком режиме вместо колец — цифры. Ученик впервые видит, где он уже был и что осталось.

Критерии приёмки:
- GET /api/profile/{clientId}/progress-summary для нового clientId возвращает {eras:{}, heroes:{}, films:[]} и HTTP 200.
- После результатов era:temuriylar:easy 10/20 и era:temuriylar:hard 14/20 в ответе eras.temuriylar = {best:14,total:20,difficulty:"HARD",attempts:2}.
- После беседы с amir-temur и микро-теста 4/5 heroes["amir-temur"] = {talked:true, quizBest:4, quizTotal:5, attempts:1}; после одной беседы без теста — {talked:true, quizBest:null, quizTotal:null, attempts:0}.
- films содержит только id фильмов с completedAt != null.
- На /testlar у решённой эпохи виден «Eng yaxshi: 14/20 · Qiyin», у нерешённой — «Hali yechilmagan»; до ответа сервера/при ошибке бейджей нет и страница работает.
- На /qahramonlar у предка с беседой горит точка «gaplashilgan», с тестом — «mini-test ✓».
- В лёгком режиме (<html data-lite>) на карточках нет SVG-колец, только текст.
- Тексты в uz и ru; JUnit ProgressSummaryServiceTest и vitest ProgressMarks.test.tsx зелёные.

### B21 · Исправления пути ученика: ссылки, ошибки, пауза теста / O'quvchi yo'lidagi tuzatishlar: havolalar, xatolar, test pauzasi
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: путь ученика (quick wins).

Пакет быстрых исправлений реальных обрывов: ссылка `/voqealar?era=` заменяется на `?davr=`; на шаге 3 теста при ошибке загрузки появляется панель с «Повторить/Назад» вместо вечного «Savollar yuklanmoqda…»; запрос героя по slug ловит ошибку и показывает «Предок не найден»; профиль при сбое /stats показывает текст и кнопку retry. Состояние QuizRunner сохраняется в localStorage — после F5 тест восстанавливается, а при «Yakunlash» с неотвеченными вопросами выводится предупреждение. Число вопросов и пороги XP берутся из questions.length вместо зашитых «20 savol / 16–20».

Критерии приёмки:
- Ссылка эпохи на главной открывает /voqealar?davr=<code> с активным фильтром этой эпохи.
- При недоступном бэкенде на шаге 3 теста в течение ≤15 с появляется панель с «Qayta urinish» и «Orqaga»; «Orqaga» возвращает к выбору уровня, «Qayta urinish» повторяет запрос.
- На шаге выбора уровня нет строк «16–20», «10–15», «20 savol»; после загрузки заголовок показывает реальное число вопросов.
- После ответа на 5 вопросов и F5 страница /testlar предлагает «Tugallanmagan sinov» и после «Davom ettirish» показывает те же вопросы с сохранёнными ответами и текущим номером; после «Yakunlash» запись из localStorage удалена.
- «Yakunlash» при неотвеченных вопросах показывает предупреждение; «Ha, yakunlash» отправляет submit с chosenIndex -1 для пропущенных; «Savollarga qaytish» переводит к первому неотвеченному.
- /qahramonlar/net-takogo показывает «Bunday ajdod topilmadi» и ссылку в зал вместо вечного «Yuklanmoqda…».
- Профиль при 500/сетевой ошибке /stats показывает текст и кнопку «Qayta urinish», которая повторяет запрос и при успехе рисует страницу.
- Домашняя загадка не пишет в localStorage ключей tirik-quiz:*; все новые тексты есть в uz и ru.
- vitest quizStorage.test.ts и QuizRunner.test.tsx зелёные, lint чистый.

### B10 · Сохранение ответов по вопросам (quiz_answers) / Savollar bo'yicha javoblarni saqlash (quiz_answers)
Для кого: ученик и учитель. Объём: S (полдня). Бэкенд: да. Откуда идея: Kahoot (reports), IXL (Questions Log), Яндекс Учебник, аудит: нет разбора по вопросам.

Миграция создаёт таблицу quiz_answers (result_id, question_id, chosen_index, correct, hint_used); QuizService.submit заполняет её из уже приходящего списка ответов, то же делают дуэли и FilmQuiz. Для пользователя в этом спринте ничего не видно, но с первого дня копятся данные, на которых в спринтах 3–4 строятся тетрадь ошибок (B11), мгновенная обратная связь (B22), микро-уроки (B71) и отчёт учителя по трудным вопросам (B57). Чем раньше включено, тем полнее отчёты к моменту их выхода.

Критерии приёмки:
- Flyway применяет V335 на чистой базе и на базе с V334 (ddl-auto=validate проходит при старте).
- POST /api/quiz/submit с 20 ответами создаёт 20 строк quiz_answers с result_id = id новой строки quiz_results, profile_id профиля, scope как в quiz_results (например era:temuriylar:hard), source QUIZ, correct по правильному индексу, hint_used=false.
- Повторный submit того же scope (firstAttempt=false) тоже пишет строки.
- Submit по film:{id} пишет source FILM, по riddle — RIDDLE (1 строка).
- Ответ в дуэли (POST /api/duel/{code}/answer) создаёт строку с result_id NULL, source DUEL, scope дуэли, correct по серверной проверке; ответы бота не пишутся.
- POST /api/quiz/check строк не создаёт.
- Удаление профиля через DELETE /api/admin/profiles/{id} и удаление вопроса в админке не падают по FK (каскад).
- Старый клиент без поля hintUsed принимается (400 нет).
- JUnit: QuizServiceSubmitAnswersTest и DuelServiceAnswersTest зелёные; `mvn test` зелёный.

Миграция: `savol_javoblari`.

### B51 · Ссылка на панель учителя с детского сайта / Bolalar saytidan o'qituvchi paneliga havola
Для кого: учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: панель учителя не обнаруживается.

Используется уже написанный, но нигде не вызываемый getRole(): при роли TEACHER в шапке и в профиле появляется пункт «O'qituvchi paneli». Если учитель вошёл учительским аккаунтом на детском сайте, ему сразу предлагается перейти в /oqituvchi, а учительский токен выдаётся без повторного логина. Админу разрешается вход в панель учителя через её форму (сервер уже пускает ADMIN в /api/teacher/**). Сейчас панель учителя нельзя обнаружить с сайта вообще.

Критерии приёмки:
- Ученик с ролью USER не видит пункт «O'qituvchi paneli» ни в шапке, ни в меню, ни в профиле.
- Учитель после входа на /kirish видит предложение перейти в панель; «Panelga o'tish» открывает /oqituvchi без формы логина, в шапке панели показан его username.
- «Saytda qolish» ведёт в /profil, где есть карточка с кнопкой в панель; в шапке сайта (десктоп и мобильное меню) есть ссылка «O'qituvchi paneli».
- Открытие /oqituvchi/kirish при живой учительской сессии сайта сразу перенаправляет на /oqituvchi.
- Выход из панели (teacherLogout) не разлогинивает сайт; выход с сайта (logout) не ломает панель, если её токен уже сохранён.
- Админ вводит свои данные в форму /oqituvchi/kirish и попадает в панель (через /api/admin/auth/login); в шапке панели имя админа, классы ADMIN видит все (сервер).
- Просроченный заимствованный токен → панель отправляет на /oqituvchi/kirish, сайтовая сессия не трогается.
- Все тексты в uz и ru; vitest teacher.test.ts (adoptSiteSession) и Header.test.tsx зелёные.

### B53 · Массовое создание учеников, карточки логинов и сброс пароля / O'quvchilarni ommaviy qo'shish, login kartochkalari va parolni tiklash
Для кого: учитель. Объём: M (день). Бэкенд: да. Откуда идея: Яндекс Учебник, Uchi.ru, Duolingo for Schools, ClassDojo/Seesaw (login codes), аудит: нет инструментов посадки учеников.

Новая страница oqituvchi/sinf/[id]/oquvchilar: учитель вставляет список «Ism Familiya — har qatorda», видит предпросмотр и нажимает создать; POST /api/teacher/classes/{id}/pupils/bulk заводит аккаунты по правилам username.ts с 6-значным паролем-словом, ролью USER и сразу привязкой к классу. При первом входе ученик выбирает только псевдоним и маскота. Печатная A4 с отрывными карточками (логин, пароль, адрес сайта, код класса, QR) через print CSS; в строке ученика кнопка «Parolni tiklash» показывает новый пароль один раз. Снимает главное узкое место первого урока — 30 детей не регистрируются сами.

Критерии приёмки:
- POST /api/teacher/classes/{id}/pupils/bulk с 3 валидными строками создаёт 3 users (role USER), 3 learner_profiles с first/last, school из класса, classroom_id = id, display_name NULL, стартовую экипировку; ответ содержит username и 6-символьный пароль-слово для каждого.
- Повтор имени в списке, уже существующий ученик класса и имя с цифрами попадают в skipped с понятной причиной; остальные создаются.
- Логины латинские, 3–20 символов [a-z0-9_], уникальны (Ali Valiyev дважды в разных классах → ali_valiyev и ali_valiyev2); чужой класс → 404.
- POST …/pupils/{profileId}/password возвращает новый пароль; ученик входит с ним на /kirish; для профиля не из этого класса → 404.
- GET …/pupils/logins отдаёт username и признак nicknameChosen; пароли не отдаются.
- Страница /oqituvchi/sinf/{id}/oquvchilar: предпросмотр парсит «Ali Valiyev», «Ali, Valiyev», «Ali;Valiyev», подсвечивает строку из одного слова; после создания показывает пароли один раз и предупреждение; «Parolni tiklash» показывает новый пароль в строке.
- Печать (Ctrl+P) страницы даёт только карточки 2×4 на A4 с логином, паролем, адресом сайта, кодом класса и QR; экранная версия карточки не видна.
- Ученик, созданный учителем, после входа попадает на /birinchi-kirish, выбирает псевдоним и маскота, оказывается в /profil с ними; повторный вход ведёт сразу в /profil.
- Сервер отклоняет псевдоним короче 2 или длиннее 20 символов (400 с текстом).
- JUnit PupilProvisioningServiceTest и vitest teacher.test.ts (parsePupilLines) зелёные; ClassroomServiceTest по-прежнему компилируется.

## Спринт 2. Привычка дня и первый урок учителя ✅

**Цель.** Ученик получает три цели на день и сундук, видит стрик на телефоне, не теряет беседу с предком и находит нужную карточку поиском; учитель за первый урок раздаёт код класса ссылкой или QR, проводит «Sinf jangi» на проекторе без телефонов у детей и идёт по чеклисту первого урока вместо пустого экрана «нет классов».

### B02 · Блок «Bugun»: три дневных квеста и сундук / «Bugun» bloki: kunlik uchta topshiriq va sandiq
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Duolingo (Daily Quests), Sololearn, Khan Academy Reimagined (Daily Mission), Uchi.ru, аудит: нет цели на день.

На главной и в профиле появляются три микро-цели дня («реши 1 тест», «задай предку 2 вопроса», «повтори 5 карточек» или «загадка дня») с прогресс-полосками; за все три — сундук с XP, предметом для qurolxona или щитом серии. Набор целей детерминирован по hash(profileId, date), прогресс считается на сервере из quiz_results, conversations и film_watches за сегодня, в БД хранится только daily_chest_opened. Стрик засчитывается при хотя бы одном выполненном пункте. Позже задание учителя (B27/B28) встаёт в этот блок первым.

Критерии приёмки:
- GET /api/profile/{clientId}/daily возвращает ровно 3 квеста, первый — QUIZ; для одного профиля в один день (Asia/Tashkent) набор одинаков при повторных вызовах, в соседние дни может отличаться
- Прогресс QUIZ растёт после POST /api/quiz/submit со scope era:/hero:/film:, но не после scope riddle; RIDDLE становится 1 после решения загадки дня; CHAT считает только сообщения роли USER за сегодня; FILM считает film_watches с completed_at сегодня
- FILM не попадает в набор, если нет опубликованного фильма с video_url
- POST /daily/chest при не выполненных квестах возвращает 400; при выполненных — opened=true, xpEarned=20, в daily_chests ровно одна строка (profile_id, day); повторный POST → alreadyOpened=true, xpEarned=0, XP не растёт
- На главной (авторизованный или гость с XP>0) под hero-блоком виден блок «Bugun»/«Сегодня» с 3 полосками и кнопкой сундука; у гостя с 0 XP блока нет
- В профиле блок стоит под панелью звания; тексты переключаются UZ/RU
- После открытия сундука: XP в шапке обновляется без перезагрузки (событие tirik-xp), показывается Toast, маскот празднует; в лёгком режиме конфетти нет
- После решения теста на /testlar и возврата на главную прогресс квеста обновлён (refetch по focus/tirik-xp)
- Удаление профиля из админки не падает из-за daily_chests (CASCADE / deleteByProfileId)
- vitest и JUnit тесты из списка tests зелёные

Миграция: `kunlik_sandiq`.

### B04 · Стрик виден на телефоне + баннер «серия под угрозой» / Seriya telefonda ko'rinadi + «seriya xavf ostida» banneri
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: Duolingo, Brilliant, аудит: стрик не виден на телефоне, нет напоминаний.

В Header.tsx убирается `hidden sm:flex lg:hidden 2xl:flex` — компактный бейдж 🔥 с числом дней стоит рядом с XP на всех ширинах экрана, огонёк серый, если сегодня ученик ещё не занимался. Если activeToday=false при streakDays>0, под шапкой показывается плашка «Seriya xavf ostida — 1 ta sinov yech» со ссылкой на /testlar. Все данные уже приходят в Profile; никаких push и e-mail.

Критерии приёмки:
- На ширине 375px в шапке рядом с XP виден бейдж 🔥 с числом дней; на 1280px (lg) он тоже виден (раньше скрывался)
- Если activeToday=false — бейдж серый/обесцвеченный с подсказкой «Bugun hali shug'ullanmading»; если true — красно-золотой как раньше
- Бейдж — ссылка на /profil с aria-label «Seriya: N kun»/«Серия: N дн.»
- GET /api/profile/{clientId} отдаёт streakAtRisk=true только когда lastActiveDate = вчера (Ташкент) и streakDays>0; при lastActiveDate=сегодня или позавчера — false
- При streakAtRisk=true под шапкой показана плашка с текстом на текущем языке и кнопкой на /testlar; на /testlar плашки нет
- Нажатие ✕ скрывает плашку до конца дня в этой вкладке (sessionStorage); после решения теста (activeToday=true) плашка исчезает без перезагрузки (Header refetch по tirik-xp)
- В /oqituvchi и /admin плашка не рендерится
- vitest-тесты StreakBanner зелёные, Header компилируется без TS-ошибок (Profile.streakAtRisk заполнен в demoStatsFrom)

### B15 · Текстовый поиск по библиотеке и событиям / Kutubxona va voqealar bo'yicha matnli qidiruv
Для кого: ученик и учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: нет поиска по контенту, Civilopedia.

В kutubxona и voqealar появляется поле поиска по теме, тексту факта и названию на uz и ru — по тому же паттерну, что уже есть в qahramonlar (debounce, aria-label, text-base против iOS-зума). В bellashuv добавляется поиск по ~130 дуэльным темам над чипами. Фильтрация клиентская по уже загруженному каталогу, без новых запросов. Для учителя это главный вход при подготовке к уроку, для ученика — способ найти карточку по слову из учебника.

Критерии приёмки:
- В /kutubxona над чипами есть поле поиска с aria-label; ввод «Registon» оставляет только карточки, где слово есть в topic/fact/question (uz или ru), счётчик «Topildi: N» совпадает с числом карточек
- Поиск нечувствителен к регистру и варианту апострофа: «O‘zbek», «O'zbek», «Oʻzbek» дают одинаковый результат
- Поиск сочетается с чипами героя/эпохи (AND) и сбрасывает окно «показать ещё» на первые 40
- /kutubxona?q=Registon открывается с заполненным полем и отфильтрованным списком
- В /voqealar поиск работает по названию, описанию, месту и году (например «1370») и сочетается с фильтром эпохи и ?davr=
- В /bellashuv на шаге выбора темы поле сужает ~130 чипов; «amir» находит Amir Temur и на RU-интерфейсе (по scope)
- На iPhone фокус в поле не вызывает авто-зум (font-size ≥16px на мобильном)
- Нет новых сетевых запросов при вводе (проверить по Network)
- vitest search.test.ts зелёный

### B17 · История беседы с предком не стирается / Ajdod bilan suhbat tarixi yo'qolmaydi
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: история беседы не восстанавливается, Khanmigo.

Страница qahramonlar/[slug] хранит сообщения в sessionStorage по slug и восстанавливает их при монтировании; счётчик heroAnswers для мини-квиза тоже сохраняется. F5, смена языка и возврат из зала предков больше не стирают диалог. Это основа для «Meni sinab ko'r» (B19) в спринте 5; следующий шаг после него — GET /api/chat/{slug}/history из уже сохраняемых Conversation/ChatMessage.

Критерии приёмки:
- Отправить 2 вопроса предку, нажать F5 — оба вопроса и ответы на месте, кнопка мини-квиза («≥2 ответа») видна сразу
- Переключить UZ→RU — история не пропадает, приветствие переведено, ответы показывают textRu при наличии
- Уйти в /qahramonlar и вернуться к тому же предку — беседа восстановлена с подписью «Suhbat tiklandi»; у другого предка — чистая беседа
- Сообщение «нет связи» (connectionLost) не восстанавливается после F5
- Хранится не более 40 последних сообщений; при одной лишь greeting-записи ключ в sessionStorage отсутствует
- «Suhbatni tozalash» очищает беседу и ключ sessionStorage; после очистки мини-квиз снова недоступен до 2 ответов
- В приватном режиме/при недоступном storage страница работает без ошибок в консоли
- vitest chatHistory.test.ts зелёный

### B35 · Ссылка-приглашение в класс, копирование кода и QR / Sinfga taklif havolasi, kodni nusxalash va QR
Для кого: ученик и учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: Google Classroom (invite link), ClassDojo (Class QR), Kundalik (QR), аудит: код нельзя скопировать.

На странице класса в панели учителя появляются кнопки «Nusxalash» (navigator.clipboard с fallback), «Havola» вида tiriktarix.uz/sinfim?kod=K7M3PX и «QR ko'rsatish» — QR генерируется на клиенте и открывается на весь экран для проектора. Страница /sinfim читает ?kod= через useSearchParams и подставляет код; гостю kirish/royxat сохраняют код в sessionStorage и вступают в класс автоматически после входа. Перед вступлением ученику показываются имя класса и школа — защита от опечатки в коде.

Критерии приёмки:
- На /oqituvchi/sinf/{id} есть кнопки «Nusxalash», «Havola», «QR ko'rsatish»; «Nusxalash» кладёт код в буфер и показывает тост; «Havola» копирует `${origin}/sinfim?kod=KOD` и показывает URL текстом
- Копирование работает в браузере без navigator.clipboard (fallback execCommand) — тест с мок-окружением
- «QR ko'rsatish» открывает полноэкранный светлый оверлей с QR, именем класса и кодом; Esc и «Yopish» закрывают; QR сканируется телефоном и ведёт на /sinfim?kod=KOD
- На карточках классов /oqituvchi есть компактные кнопки копирования и QR
- Вошедший ученик открывает /sinfim?kod=KOD — поле заполнено, показаны имя класса, школа и число учеников, кнопка «Ha, qo'shilish» активна; после нажатия ученик в классе
- Неверный код в URL — поле заполнено, под ним сообщение сервера «Bunday kodli sinf topilmadi…», кнопка неактивна
- Гость открывает /sinfim?kod=KOD → видит подсказку с кодом → после входа или регистрации попадает на /sinfim?kod=KOD, а не на /profil; без приглашения редирект на /profil как раньше
- GET /api/classroom/preview/{code} без токена → 401/403; с токеном и верным кодом → {code,nameUz,schoolUz,pupils}; нормализация кода (строчные, 0→O) работает как в join
- vitest classInvite.test.ts и ClassInvite.test.tsx, JUnit ClassroomServiceTest зелёные

### B81 · Онбординг учителя: чеклист первого урока и памятка / O'qituvchi onboardingi: birinchi dars cheklisti va qo'llanma
Для кого: учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: Google Classroom (getting started), ClassDojo (setup checklist), Seesaw (teacher onboarding), Kahoot (first game guide).

На дашборде /oqituvchi после входа вместо пустого списка классов стоит карточка «Birinchi dars: 4 qadam» с галочками: создать класс → добавить учеников (B53) или раздать код/QR (B35) → провести «Sinf jangi» (B62, позже — первое задание B27) → посмотреть отчёт. Прогресс хранится в localStorage и проверяется по данным (класс есть, ≥1 ученик); карточка исчезает после выполнения. При первом открытии страницы класса показываются подсказки-тултипы. Страница /oqituvchi/qollanma — одностраничная инструкция uz/ru «как провести первый урок за 45 минут» с print-CSS и ответами на 8 частых вопросов. Пустые состояния «Hali sinf yo'q» получают одну кнопку действия.

Критерии приёмки:
- У учителя без классов на /oqituvchi видна карточка «Birinchi dars: 4 qadam» с 4 шагами и прогрессом 0/4, пустое состояние содержит ровно одну кнопку «Birinchi sinfni yaratish», которая фокусирует поле имени класса
- После создания класса шаг 1 отмечен (по данным, не по localStorage); после присоединения ≥1 ученика шаг 2 отмечен автоматически
- Шаги 3 и 4 отмечаются после завершения игры на /oqituvchi/jang и открытия отчёта класса с учениками; при 4/4 карточка исчезает
- «Yashirish» скрывает карточку, флаг переживает перезагрузку (localStorage); очистка localStorage возвращает её
- При первом открытии /oqituvchi/sinf/{id} показаны 3 подсказки, «Tushunarli» убирает их навсегда для этого браузера
- В nav панели учителя есть пункт «Qo'llanma»/«Памятка»; /oqituvchi/qollanma показывает план 45 минут и 8 FAQ на текущем языке; переключение UZ/RU меняет весь текст
- Кнопка «Chop etish» открывает печать; в режиме печати (emulate print в DevTools) скрыты шапка/навигация/кнопка, фон белый, текст чёрный
- Пустое состояние класса без учеников содержит текст и одну кнопку действия (памятка), не пустую фразу
- vitest teacherOnboarding.test.ts и FirstLessonChecklist.test.tsx зелёные

### B62 · «Sinf jangi»: командная игра на одном экране без устройств / «Sinf jangi»: qurilmalarsiz bitta ekranda jamoaviy o'yin
Для кого: учитель. Объём: M (день). Бэкенд: нет. Откуда идея: Baamboozle, Kahoot (Team mode), Blooket.

Страница oqituvchi/jang: учитель выбирает эпоху, героя или фильм, вопросы берутся из существующих /api/quiz/era и /api/quiz/hero. На проекторе — сетка 4×4 медальонов, 2–4 команды с именами династий; команда выбирает плитку, учитель зачитывает вопрос и жмёт ✓/✗. Под плитками случайные «тумары» («Xazina» +50, «Ayyor vazir» украсть очки, «Tulpor» на первое место, «Tarozi» поменяться), их можно отключить. Логика полностью клиентская — работает в классе без телефонов и после загрузки без сети; по желанию итог сохраняется одним POST для бейджа «Jang qahramoni».

Критерии приёмки:
- Учитель выбирает эпоху, 3 команды и запускает игру — на экране 16 плиток, табло 3 команд с именами династий на текущем языке, ход у первой команды
- Клик по плитке открывает крупный вопрос (≥30px) с 4 вариантами; «Javobni ko'rsatish» подсвечивает верный вариант (через /api/quiz/check), XP ученикам не начисляется, quiz_results не создаётся
- ✓ даёт +10 текущей команде, ✗ — 0; после ответа ход переходит следующей команде, плитка гаснет и больше не кликается
- В игре с включёнными тумарами ровно 4 плитки из 16 содержат тумар; эффекты: XAZINA +50; AYYOR_VAZIR отнимает 20 у лидирующей другой команды (не в минус); TULPOR выводит команду на 1-е место; TAROZI меняет очки с выбранной командой; при выключенных тумарах эффектов нет
- После загрузки вопросов отключение сети не мешает доиграть (только «Показать ответ» выдаёт мягкое предупреждение)
- F5 посреди игры → предложение продолжить, доска и счёт восстановлены из sessionStorage
- После последней плитки показан подиум с победителем; «Yana o'ynash» создаёт новую доску; шаг «jang» чеклиста (B81) отмечен
- Тема с <4 вопросами не запускает игру и показывает понятное сообщение; тема с 9 вопросами даёт доску 3×3
- GET /api/quiz/era/{code}?size=16 возвращает до 16 вопросов; size=100 → не более 40; без size — как раньше
- vitest sinfJangi.test.ts и JUnit тест clampSize зелёные; полноэкранный режим включается кнопкой

## Спринт 3. Мост между панелями и честный поток ученика ✅

**Цель.** Учитель даёт классу задание с дедлайном и автозачётом, ученик видит его карточкой и своё место в рейтинге класса; ошибки попадают в тетрадь и повторяются по интервалам, повтор теста и флеш-карты дают честную отдачу. Чат с предком удобен на телефоне, а экраны ошибок, загрузки и not-found — честные и написаны для ребёнка.

### B27 · Задания учителя классу с дедлайном и автозачётом / O'qituvchi topshiriqlari: muddat va avtomatik hisob
Для кого: ученик и учитель. Объём: L (2–3 дня). Бэкенд: да. Откуда идея: Khan Academy (Assign), Google Classroom, Duolingo for Schools, Kahoot/Quizizz homework, Яндекс Учебник, Uchi.ru, Seesaw, аудит: ученик не получает заданий.

Новый пакет assignment: таблицы classroom_assignments (kind QUIZ_ERA|QUIZ_HERO|FILM|HERO_TALK|CARDS, scope, title, due_at, min_score, attempts) и assignment_target для отдельных учеников; выполнение считается автоматически из quiz_results, film_watches и conversations после created_at — без кнопки «сдать». В панели учителя на странице класса появляется вкладка «Topshiriqlar» с мастером из 3 шагов (что → кому → срок; по умолчанию весь класс и 7 дней), сетка ученик×задание (сделал с порогом / сделал / не начал), список «не сделали» с готовым текстом напоминания для Telegram-чата, продление срока и CSV. Ученик на главной и в /sinfim видит карточку «Ustoz topshirig'i: Temuriylar testi — 2 kun qoldi» с кнопкой «Boshlash» прямо в нужный тест; за сдачу в срок — бонус XP, с опозданием — ×0.5. Это главный мост между панелями, которого сейчас нет.

Критерии приёмки:
- Учитель на /oqituvchi/sinf/{id} видит вкладку «Topshiriqlar», создаёт задание за 3 шага; по умолчанию получатель — весь класс, срок — через 7 дней, порог 80% для тестов.
- POST /api/teacher/classes/{id}/assignments чужого класса → 404; dueAt в прошлом → 400; неизвестный scope → 400.
- Ученик, прошедший тест era:temuriylar после created_at задания с результатом ≥ minScore, при GET /api/classroom/assignments/mine получает status=DONE_THRESHOLD, в assignment_completions появляется строка, XP профиля увеличивается на bonusXp (в срок) или bonusXp/2 (после dueAt, late=true); повторный вызов бонус не удваивает.
- Результаты до created_at задания не засчитываются; результат ниже порога даёт DONE без completion и бонуса.
- Сетка ученик×задание различает три состояния, список «Bajarmaganlar» формирует текст напоминания с именами и датой, кнопка копирует его в буфер.
- Продление срока (PATCH dueAt) меняет dueAt и у ученика обновляется «N kun qoldi»; закрытое задание (closedAt) не показывается ученику.
- На главной и в /sinfim у ученика с активным заданием отображается карточка «Ustoz topshirig'i: … — N kun qoldi» с кнопкой «Boshlash»; для QUIZ_ERA она открывает /testlar?era={code} сразу на выборе сложности.
- Гость, ученик без класса или без заданий карточки не видит (компонент возвращает null, без ошибок в консоли).
- CSV по заданию скачивается с BOM и разделителем «;», открывается в Excel с корректной кириллицей/латиницей.
- Все новые тексты есть на uz и ru; переключение языка меняет и подписи, и titleRu задания.

Миграция: `oqituvchi_topshiriqlari`.

### B11 · Тетрадь ошибок и повтор ошибок / Xatolar daftari va xatolarni takrorlash
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Duolingo (mistakes practice), Wayground (Redemption questions), IXL, Anki, аудит: нет повторения ошибок.

Таблица review_items (profile_id, question_id, due_at, box) заполняется из неверных ответов quiz_answers; интервалы повторения 1→3→7→14 дней, два верных ответа подряд закрывают ошибку и дают +5 XP. В /testlar появляется карточка «Xatolar daftari: 7» → мини-тест без таймера только по своим ошибкам; на экране результата — кнопка «Xatolarni hozir takrorlash» (без XP); в блоке «Bugun» — пункт «Xatolarni yop», когда есть просроченные. Пустое состояние «Xatolar yo'q — barakalla». Закрывает разрыв «узнал → проверил → исправил», который README сам фиксирует как «осталось».

Критерии приёмки:
- После POST /api/quiz/submit с двумя неверными ответами в review_items появляются 2 записи (box 0, due сейчас); повторная ошибка по тому же вопросу не создаёт дубль (UNIQUE profile_id+question_id), а увеличивает wrong_count.
- GET /api/review/{clientId}/summary возвращает {open, due, closedTotal}; GET /quiz отдаёт только due-элементы (до 10), с ids — именно их.
- POST /api/review/{clientId}/submit: верный ответ переводит box 0→1 и due_at = now+1 день; второй верный подряд закрывает запись (closed_at) и даёт +5 XP; неверный сбрасывает box и correct_streak.
- Интервалы 1→3→7→14 дней: после верного ответа на box=2 due_at = now+7 дней (JUnit).
- В /testlar есть карточка «Xatolar daftari: N» с кнопкой «Takrorlash»; при 0 ошибок — «Xatolar yo'q — barakalla»; при due=0 и open>0 — подсказка «vaqti kelmadi».
- Мини-тест по ошибкам идёт без таймера, не пишет quiz_results и на экране результата показывает «Yopildi: N ta xato» и XP только за закрытые.
- На экране результата обычного теста с ошибками есть кнопка «Xatolarni hozir takrorlash», открывающая мини-тест именно по этим вопросам (без XP, кроме закрытий).
- На главной при due>0 виден ReviewNudge «Xatolarni yop — N ta kutmoqda», ведущий на /testlar?daftar=1, где тетрадь открывается сразу.
- Все тексты на uz и ru; комментарии в новом Java/TS коде на узбекском.

Миграция: `xatolar_daftari`.

### B24 · «Второй шанс» XP и серия внутри теста / «Ikkinchi imkoniyat» XP va test ichidagi seriya
Для кого: ученик. Объём: S (полдня). Бэкенд: да. Откуда идея: Kahoot (answer streak), Quizlet (Answer Streaks), Canvas (multiple attempts), аудит: XP только за первую попытку убивает мотивацию.

В QuizService вместо isFirstAttempt сравнивается лучший прежний балл по scope: повтор, побивший рекорд, даёт 50% XP-банда с подписью «Rekord yangilandi», иначе это тренировка без XP. В QuizRunner и дуэли появляется счётчик «3 ketma-ket!», за каждые 5 верных подряд +1 XP (не более +5 за тест), новая метрика BEST_ANSWER_STREAK открывает достижение «O'n ketma-ket». В /testlar у эпохи подсказка «Oltin uchun yana 2 ta to'g'ri javob kerak». Сейчас XP только за первую попытку убивает желание пересдать.

Критерии приёмки:
- Повтор теста era:X с результатом выше лучшего прежнего даёт ceil(band/2) XP и recordBeaten=true; повтор без улучшения — 0 XP базового (плюс только streakBonus); первая попытка — полный band (JUnit).
- Лучший прежний результат считается по всем сложностям эпохи вместе (era:x:easy и era:x:hard — один scope).
- bestStreak считает самую длинную серию верных по порядку ответов; streakBonus = min(5, bestStreak/5): 4→0, 5→1, 10→2, 30→5 (JUnit).
- quiz_results получает best_streak и record_beaten; GET /api/quiz/best/{clientId} возвращает лучший результат по базовому scope с учётом всех попыток.
- Достижение «O'n ketma-ket» (BEST_ANSWER_STREAK, target 10) появляется в /profil и выдаётся при best_streak ≥ 10; миграция расширяет CHECK, иначе INSERT падает.
- На экране результата при побитом рекорде видно «Rekord yangilandi! +N XP»; при повторе без рекорда — подсказка с лучшим процентом; при серии ≥3 — бейдж «N ketma-ket!».
- В дуэли после 3 верных подряд появляется бейдж «3 ketma-ket!», после ошибки исчезает.
- На карточке эпохи в /testlar у игравшего ученика видна строка «Eng yaxshi: 14/20 · Oltin uchun yana 2 ta to'g'ri javob kerak»; у нового — ничего.
- Riddle остаётся «один раз в день»: повтор в тот же день не даёт XP.
- Все новые тексты на uz и ru.

Миграция: `javob_seriyasi_va_ikkinchi_imkoniyat`.

### B25 · Рейтинг класса «Sinfim», место в классе и подиум недели / «Sinfim» reytingi, sinfdagi o'rin va haftalik podium
Для кого: ученик и учитель. Объём: S (полдня). Бэкенд: да. Откуда идея: Duolingo (leagues), Sololearn, Kahoot (podium), Uchi.ru (таблица класса), аудит: нет классного лидерборда.

LeaderboardController получает scope=CLASS по classroomId профиля (findByClassroomIdOrderByXpDesc и xpEarnedSince уже есть). На /sinfim ученик видит список класса за неделю и за всё время, строку «Sinfda N-o'rin» и три пьедестала «Haftalik podium» с аватарами из qurolxona; ученику без класса показывается ClassroomJoin. У учителя на странице класса — кнопка «Podiumni ko'rsatish» для проектора. Профили с ролью TEACHER исключаются из публичного рейтинга.

Критерии приёмки:
- GET /api/leaderboard (ALL/WEEK/MONTH) не содержит профили, привязанные к users с ролью TEACHER или ADMIN; их XP не влияет на rank других (aheadOf согласован с ranking).
- GET /api/leaderboard/class?period=WEEK&clientId=X для ученика в классе возвращает всех одноклассников (включая с 0 XP), classRank, classSize, podium (≤3, только xp>0 за неделю, даже если period=ALL) и строку me; для ученика без класса → null (HTTP 200, тело null).
- На /sinfim ученик в классе видит «Sinfda N-o'rin», переключатель Hafta/Hammasi, три пьедестала с аватарами/маскотами и список класса; ученик без класса — прежнюю форму вступления.
- Строка текущего ученика подсвечена; реальные имена одноклассников на детской стороне не показываются (только displayName).
- Пустая неделя даёт текст «Bu hafta hali hech kim XP olmadi — birinchi bo'l!».
- Учитель на странице класса видит кнопку «Podiumni ko'rsatish», открывающую /oqituvchi/sinf/{id}/podium с крупными именами топ-3 недели и кнопкой полного экрана; чужой класс → ошибка от teacherApi (404) показывается Notice.
- ClassroomJoin в профиле показывает «Sinfda N-o'rin» при наличии класса.
- Ошибка сети на /sinfim показывает кнопку «Qayta urinish», повторный запрос восстанавливает список.
- Все тексты на uz и ru; LeaderboardServiceTest и sinfim/__tests__/page.test.tsx остаются зелёными.

### B12 · Флеш-карты: «Знаю/Не знаю», итог колоды, лимит, колода из теста / Flesh-kartalar: «Bilaman/Bilmadim», to'plam yakuni, limit, testdan to'plam
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: Blooket Study, Wayground Flashcards, Quizlet, аудит: флеш-карты без итогов.

В Flashcards.tsx появляются кнопки «Bilmadim / Bilaman» (клавиши 1/2), счётчик и экран итога с кнопкой «Повторить те, что не знал»; «Hammasini olish» ограничивается 20 картами за подход вместо 1800 по кругу; выбранная колода сохраняется в sessionStorage. В /testlar у каждой эпохи добавляется кнопка «O'rganish» — колода из уже загруженных QuestionDto (вопрос → ответ + пояснение) без новых запросов. Кнопка «Флеш-карточки» в библиотеке выносится на видное место, «сделать карточку из факта» — одним тапом.

Критерии приёмки:
- В режиме тренировки под картой есть кнопки «Bilmadim»/«Bilaman», клавиши 1/2 работают, счётчик показывает ✓/✗; на последней карте переход ведёт на итог, а не по кругу.
- Итог колоды показывает «Bilaman: k · Bilmadim: u» и кнопку «Bilmaganlarimni takrorlash», которая запускает колоду только из незнакомых; при u=0 кнопки нет и маскот празднует.
- «Hammasini olish» берёт не более 20 случайных карт (при n≤20 — все); подпись и подсказка это объясняют на uz/ru.
- Перезагрузка страницы /kutubxona в середине колоды предлагает «Davom ettirish (i/n)» и восстанавливает позицию; после выхода из итога сессия очищена.
- На экране результата теста есть «Shu savollarni o'rganish»: открывается колода вопрос→верный ответ+пояснение без новых запросов (network пуст).
- В /testlar на шаге выбора оружия (и на карточке эпохи) кнопка «O'rganish (oxirgi sinov)» появляется только если в sessionStorage есть колода этой эпохи.
- Кнопка «Flesh-kartalar» в библиотеке стоит первой в ряду фильтров и видна без прокрутки на 360px; у каждого факта есть «+ Kartaga», добавляющая собственную карту одним тапом с Toast.
- При наличии токена завершение колоды вызывает POST /api/classroom/cards-session (вызов не блокирует UI, ошибки не показываются).
- Все тексты на uz и ru; lib/flashcards.ts хелперы покрыты vitest.

### B18 · Чат с предком на телефоне: форма сверху, sticky-ввод / Ajdod bilan chat telefonda: forma yuqorida, yopishqoq kiritish maydoni
Для кого: ученик. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: чат на телефоне, Khan Academy Kids.

На экранах уже 1024px карточка предка сворачивается до строки «портрет-медальон + годы» (раскрывается тапом), панель сообщений идёт первой, форма ввода закрепляется внизу с учётом safe-area, получает autoFocus, aria-label, enterKeyHint="send" и подсказку maxLength. Маскот больше не перекрывает кнопку отправки. Сейчас до поля ввода на телефоне 2–3 экрана прокрутки, и дети бросают беседу, не начав.

Критерии приёмки:
- На ширине 375px после загрузки страницы предка поле ввода видно без прокрутки (находится в нижней части первого экрана), панель сообщений — над ним, карточка предка свёрнута до строки «медальон + имя + годы».
- Тап по строке предка раскрывает полную карточку (портрет, годы, summary), повторный тап сворачивает; на ≥1024px карточка всегда развёрнута слева и sticky как раньше.
- Форма ввода прилипает к низу при прокрутке сообщений, учитывает safe-area (на iPhone с «чёлкой» кнопка не под жестовой полосой).
- Поле имеет aria-label «Ajdodga savol»/«Вопрос предку», enterKeyHint=send (Enter на мобильной клавиатуре отправляет), счётчик «n/500» появляется с 400 символов.
- Маскот на мобиле поднят над формой и уменьшен — кнопка отправки кликабельна (проверка в DevTools: элемент под точкой кнопки — кнопка).
- autoFocus не срабатывает на мобиле (клавиатура не выезжает сама), на десктопе фокус в поле при открытии.
- Отправка сообщения, голосовой ввод и микро-тест работают как раньше (регрессии нет); на lg разметка визуально не изменилась.
- В лёгком режиме (data-lite) sticky-обёртка без blur, непрозрачная.
- Все новые тексты на uz и ru.

### B37 · Состояния not-found/error/loading, детские тексты ошибок, retry, таймаут / Not-found/error/loading holatlari, bolalarbop xato matnlari, qayta urinish, taymaut
Для кого: ученик и учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: аудит: нет not-found/error/loading, ложное пустое состояние.

Создаются app/not-found.tsx, error.tsx и (shell)/loading.tsx с логотипом и кнопкой «Bosh sahifaga». Двенадцать вхождений «Backend ishga tushganini tekshiring» заменяются на детское «Aloqa yo'q. Internetni tekshirib, qayta urinib ko'r» с кнопкой «Qayta urinish» и проверкой navigator.onLine; в api() добавляется AbortController с таймаутом 15 с. В qahramonlar/kutubxona/testlar вводится флаг loading, чтобы «история пуста» не показывалось во время загрузки; скелетоны по образцу leaderboard. На слабых телефонах и 2G ребёнок видит эти экраны ежедневно.

Критерии приёмки:
- Переход на /nimadir-yoq показывает страницу «Bunday sahifa yo'q» с логотипом и кнопкой «Bosh sahifaga» (uz/ru по выбранному языку).
- Исключение в клиентском компоненте страницы показывает error.tsx с «Nimadir buzildi» и кнопкой «Qayta urinish», вызывающей reset().
- При навигации между страницами shell виден loading.tsx с логотипом (имитация медленной сети в DevTools).
- api() прерывает запрос через 15 с и бросает ApiError kind='timeout' с детским текстом; при navigator.onLine=false — kind='offline'; при 500 — kind='http' со статусом (vitest с мок fetch).
- grep «Backend ishga tushganini» и «запущен ли бэкенд» по frontend/src даёт 0 совпадений; на 6 страницах при ошибке виден OfflineNotice с кнопкой «Qayta urinish», повтор перезапрашивает данные.
- Событие window 'online' автоматически повторяет загрузку один раз.
- В /qahramonlar и /kutubxona до ответа сервера показывается скелетон, а не «Hech kim topilmadi»/«kartochka topilmadi»; пустое состояние появляется только после успешного ответа с пустым списком.
- В лёгком режиме скелетоны не анимируются (html[data-lite]).
- Все новые тексты на uz и ru; существующие тесты (leaderboard, sinfim) зелёные.

## Спринт 4. Замкнутый цикл обучения и отчёт учителя ✅

**Цель.** Ученик учится порциями по 3 минуты, получает мгновенную проверку и подсказку предка в тесте, видит список дел «Vazifalar» и колокольчик; учитель видит самые трудные вопросы класса и создаёт из них задание, переносит оценки в Kundalik в один клик и получает на дашборде «Diqqat talab» с тем, что требует внимания.

### B71 · Mikro-dars: 3-минутный урок «5 карточек → 3 вопроса → +XP» / Mikro-dars: 3 daqiqalik dars «5 karta → 3 savol → +XP»
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Sololearn/Codecademy/Coursera (micro-lessons 2–3 min), Brilliant (step lesson), BBC Bitesize (revise → test), Khan Academy Kids (learning path), аудит: цикл «узнал → проверил» разорван.

GET /api/lessons/{eraCode|heroSlug}/next собирает урок из 4–6 карточек фактов одной темы и 2–3 вопросов с теми же factCardId. Ученик на странице эпохи и в блоке «Bugun» нажимает «Mikro-dars» и проходит цепочку «карточка → карточка → вопрос с мгновенной проверкой → итог +XP»; результат пишется в quiz_results со scope lesson:{topic}. Уроки упорядочены по хронологии эпохи и идут друг за другом. Один запрос ~10 КБ — работает на 2G и на перемене; сейчас эпоха = «прочитай 200 карточек или реши 20 вопросов», промежуточной порции нет.

Критерии приёмки:
- GET /api/lessons/era/temuriylar/next?clientId=x возвращает 4–6 карточек одной эпохи без detailUz/detailRu и 2–3 вопроса, все questions[].factCardId ∈ cards[].id (или из пула эпохи, если в порции < 2 вопросов); ответ ≤ 12 КБ без gzip.
- Повторный вызов после POST /api/quiz/submit со scope lesson:era:temuriylar:0 возвращает index=1; после прохождения всех порций index снова 0 и cycleDone=true.
- POST /api/quiz/submit со scope lesson:era:temuriylar:0 при первом прохождении начисляет score×5 XP, при повторном — 0 XP и firstAttempt=false; вопрос другой эпохи в таком submit даёт 400.
- Неизвестный kind/key или невалидный index в scope (lesson:era:x:abc) → 400/404 с узбекским сообщением, сервер не падает.
- Страница /mikro-dars/era/{code} проходит цепочку карточка→карточка→вопрос(мгновенная проверка)→итог, кнопка «Keyingi» вместо автоперехода; после итога Header обновляет XP без перезагрузки.
- На странице эпохи и странице предка есть кнопка «Mikro-dars», в блоке «Bugun» — квест «Mikro-dars».
- В отчёте учителя результат урока попадает в тему эпохи (baseScope lesson:era:temuriylar:3 → era:temuriylar), подпись содержит «dars 4»/«урок 4».
- В лёгком режиме нет confetti; интерфейс переведён uz/ru через useT.
- vitest MicroLesson.test.tsx и JUnit LessonServiceTest/QuizService lesson-scope тесты зелёные.

### B22 · Мгновенная обратная связь и подсказка предка в тесте / Testda zudlik bilan javob va ajdod maslahati
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Brilliant, Khan Academy (hints ladder), Prodigy, Uchi.ru.

POST /api/quiz/answer {questionId, chosenIndex} возвращает correct, explanation и factCardId: после выбора варианта карточка вопроса раскрывается зелёной или красной рамкой с пояснением (при пустом explanation — текст карточки факта), ссылками «Kartani o'qish» и «Ajdoddan so'rash», и кнопкой «Дальше» вместо автоперехода; в режимах с таймером — пауза 3 с. GET /api/quiz/hint/{id} отдаёт первое предложение карточки без правильного варианта; вопрос с подсказкой даёт половину XP, в HARD подсказка недоступна. В FilmQuiz поштучная проверка уже есть — распространяется на тесты по эпохам и героям, ответ пишется в quiz_answers с hint_used.

Критерии приёмки:
- В тесте эпохи после клика по варианту карточка вопроса сразу получает зелёную/красную рамку, текст правильного ответа и пояснение; при пустом explanation показан текст карточки факта (factUz/factRu).
- Ссылки «Kartani o'qish» и «Ajdoddan so'rash» видны только при наличии factCardId/heroSlug; первая открывает нужную карточку в /kutubxona?karta=ID, вторая предзаполняет вопрос на странице предка.
- Переход к следующему вопросу только по кнопке «Keyingi»; в MEDIUM/HARD таймер останавливается на время показа и максимум через 3 с идёт дальше сам.
- GET /api/quiz/hint/{id} возвращает первое предложение карточки, не содержащее текста правильного варианта; для вопроса без карточки — 404.
- Кнопка «Maslahat» отсутствует в HARD; сервер отвергает hintUsed=true в HARD (400).
- Вопрос, отвеченный верно с подсказкой, даёт половину веса в XP: 10/10 верных с 10 подсказками в EASY → round(15×0.5)=8 XP; без подсказок — 15 XP.
- Строки quiz_answers получают hint_used=true для вопросов с подсказкой.
- FilmQuiz продолжает работать и использует QuestionFeedback; итоговый экран QuizRunner помечает ответы «с подсказкой».
- Тексты uz/ru через useT; в лёгком режиме без анимаций.

Миграция: `savol_javoblarida_maslahat`.

### B28 · «Vazifalar» ученика: список дел, неделя, бейдж в шапке / O'quvchining «Vazifalar»i: ishlar ro'yxati, hafta, sarlavhadagi belgi
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Google Classroom (To-do), Moodle (Timeline), Canvas (Dashboard), Kundalik.Family.

GET /api/classroom/todo собирает одним запросом просроченные задания, задания со сроком ≤48 ч, загадку дня и стрик под угрозой. Новая страница (shell)/vazifalar с вкладками Tayinlangan / Kechikkan / Bajarilgan, полосой недели Du–Ya с точками-дедлайнами и бейджем на иконке в шапке. В блоке «Bugun» задание учителя всегда стоит первым. Пустое состояние: «Bugun hammasi tayyor — ajdodlar bilan suhbatlash».

Критерии приёмки:
- GET /api/classroom/todo для ученика в классе возвращает assigned/overdue/done по заданиям B27, riddle со статусом сегодняшней загадки и streak {days, activeToday, atRisk}; без токена — 401.
- Задание со сроком < now попадает в overdue, со сроком ≤ 48 ч — в assigned c soon=true, выполненное — в done со scorePct.
- Страница /vazifalar показывает три вкладки с количеством, полосу недели Du–Ya с точками дедлайнов и подсветкой сегодня; клик по дню фильтрует список.
- При отсутствии дел и решённой загадке показано пустое состояние «Bugun hammasi tayyor — ajdodlar bilan suhbatlash» со ссылкой на /qahramonlar.
- В шапке у вошедшего ученика есть иконка «Vazifalar» с числом = overdue + ближайшие (≤48 ч) + нерешённая загадка + стрик под угрозой; у гостя иконки нет; на телефоне пункт есть в меню.
- В блоке «Bugun» задание учителя стоит первым квестом, когда оно есть.
- Стрик помечается atRisk только после 18:00 Ташкента при streakDays>0 и неактивности сегодня.
- Все тексты uz/ru; страница работает в лёгком режиме без анимаций.
- vitest todo.test.ts и vazifalar page test, JUnit ClassroomServiceTest.todo зелёные.

### B29 · Колокольчик: уведомления внутри сайта / Qo'ng'iroqcha: sayt ichidagi bildirishnomalar
Для кого: ученик и учитель. Объём: M (день). Бэкенд: да. Откуда идея: Google Classroom, Canvas, Moodle, Kundalik.Family, Seesaw (Inbox).

Таблица notification (profile_id|teacher_id, kind, title_uz/ru, link, read_at), GET /api/me/notifications с кэшем unread-count на 60 с и опросом раз в 2 минуты только на активной вкладке, POST /seen. Ученик в шапке видит колокольчик с числом: новое задание, срок завтра, похвала учителя, достижение, итог недели, сработавший щит. Учитель в oqituvchi/layout — новый ученик в классе, задание просрочено у N. Уведомления генерируются сервисами по событиям плюс ночной @Scheduled для «muddat ertaga». Без push, e-mail и SMS.

Критерии приёмки:
- Миграция создаёт notifications с индексами; GET /api/me/notifications без токена → 401, с токеном ученика → {unread, items[]} только его записи, учителя — только его.
- GET /api/me/notifications/count отдаёт закэшированное значение не старше 60 с; после POST /seen возвращает 0 сразу (инвалидация).
- При вступлении ученика в класс учитель получает TEACHER_NEW_PUPIL со ссылкой на класс; при создании задания (B27) все ученики класса получают ASSIGNMENT_NEW со ссылкой /vazifalar.
- Ночной @Scheduled в 20:00 Ташкента создаёт DUE_TOMORROW только ученикам без результата и не дублирует запись при повторном запуске; после дедлайна учитель получает TEACHER_OVERDUE с числом N.
- Новое достижение после теста порождает ACHIEVEMENT-уведомление.
- Колокольчик в шапке ученика и в oqituvchi/layout показывает число непрочитанных, опрашивает /count раз в 120 с только когда вкладка видима (проверка fake timers + visibilityState), при открытии грузит список и помечает прочитанным.
- Нет push/e-mail/SMS; записи старше 90 дней удаляются планировщиком.
- Тексты uz/ru на сервере и клиенте; в лёгком режиме без анимаций.
- JUnit NotificationServiceTest и vitest notifications.test.ts/NotificationBell.test.tsx зелёные; ClassroomServiceTest компилируется с новым конструктором.

Миграция: `bildirishnomalar`.

### B57 · Отчёт по вопросам: самые трудные вопросы и задание из них / Savollar hisoboti: eng qiyin savollar va ulardan topshiriq
Для кого: учитель. Объём: M (день). Бэкенд: да. Откуда идея: Kahoot (Difficult questions), Khan Reimagined (Responses report), IXL (Trouble Spots), Gimkit (Question Breakdown), Яндекс Учебник, аудит: нет разбора по вопросам.

На базе quiz_answers в ClassroomService.report появляется hardestQuestions — топ-5/10 вопросов класса за период с процентом ошибок, распределением выбранных вариантов (мини-бары), текстом верного ответа и ссылкой на карточку факта; по заданию — сетка ученик×вопрос (зелёный/красный/пусто). На странице ученика — список его ошибок с фильтром «ещё не исправил». Кнопки «Shu savollardan topshiriq» (создаёт задание B27 из проваленных вопросов) и «Keyingi darsga qo'shish»; CSV расширяется. Учитель впервые видит не «42%», а какие именно вопросы завалил класс.

Критерии приёмки:
- GET /api/teacher/classes/{id}?days=30 содержит hardestQuestions: до 10 вопросов с ≥3 попытками, отсортированных по wrongPct DESC, с распределением по вариантам (сумма = attempts), correctIndex, factCardId, scopeLabel.
- Учитель чужого класса получает 404 на report и на /assignments/{id}/grid (та же политика owned).
- GET /api/teacher/pupils/{profileId} содержит mistakes с fixed=true для вопросов, на которые позже был верный ответ.
- GET /api/teacher/assignments/{id}/grid возвращает ученик×вопрос с OK/WRONG/null; на странице задания отрисована сетка зелёный/красный/пусто с % по колонкам.
- На странице класса карточка «Eng qiyin savollar» с мини-барами по вариантам, переключателем 7/30/90 дней, ссылкой на карточку факта; при < 3 попытках — текст-пустышка.
- Кнопка «Shu savollardan topshiriq» создаёт задание B27 из выбранных/проваленных вопросов (POST с questionIds) и ведёт на его страницу; «Keyingi darsga qo'shish» сохраняет id в localStorage и показывает «Qo'shildi ✔».
- На странице ученика список ошибок с фильтром «Hali tuzatilmagan» по умолчанию.
- CSV вопросов скачивается с BOM и «;», содержит текст верного ответа и распределение.
- TopicStat.perPupil присутствует (лучший % каждого ученика по теме) — используется B79.
- JUnit hardest()/mistakes()/grid тесты и vitest questionsCsv/QuestionBars/AnswerGrid зелёные.

Миграция: `savol_javoblari_indeksi`.

### B79 · Экспорт в журнал: 5-балльная шкала для Kundalik / Jurnalga eksport: Kundalik uchun 5 ballik shkala
Для кого: учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: Kundalik.com / eMaktab (электронный журнал), Google Classroom (gradebook export), аудит: перенести в журнал учитель должен вручную.

На странице результатов задания и у темы в отчёте появляется таблица «Ism · ball · baho» с конвертацией процентов в оценку по настраиваемым порогам (по умолчанию ≥90→5, 70–89→4, 50–69→3, <50→2, не делал — пусто); пороги сохраняются в localStorage учителя. Кнопки «Nusxalash jadval» (TSV в буфер — вставляется в Kundalik или Excel), «CSV» и «Chop etish». Локальная отметка «tekshirildi» по заданию, чтобы не переносить дважды. Чисто фронтенд поверх уже имеющихся данных — а учитель в Узбекистане обязан переносить результаты в Kundalik/eMaktab.

Критерии приёмки:
- gradeFor: 90→5, 89→4, 70→4, 69→3, 50→3, 49→2, null→null при порогах по умолчанию; изменённые пороги сохраняются в localStorage и применяются после перезагрузки.
- На странице результатов задания есть таблица «Ism · Ball · Baho», имена в формате «Familiya Ism», не делавшие — пустая оценка.
- «Nusxalash jadval» кладёт в буфер TSV; вставка в Excel/Kundalik даёт три колонки; при недоступном clipboard срабатывает fallback и всё равно показывается «Nusxalandi».
- «CSV» скачивает файл с BOM и «;»; «Chop etish» открывает печатную версию только с таблицей.
- Чекбокс «Tekshirildi» сохраняется per-задание/тема и после перезагрузки показывает «Jurnalga ko'chirilgan ✔».
- В отчёте класса у каждой темы кнопка «Jurnal» раскрывает таблицу оценок по лучшему проценту ученика в теме (perPupil из B57); при отсутствии данных кнопка скрыта.
- Невалидные пороги (не убывают) не сохраняются, показано сообщение.
- Никаких запросов к бэкенду, кроме уже имеющихся; тексты uz/ru.
- vitest grades.test.ts и GradeTable.test.tsx зелёные.

### B55 · «Diqqat talab»: инсайты на дашборде, «с прошлого визита», обновить / «Diqqat talab»: panelda ko'rsatmalar, «o'tgan tashrifdan», yangilash
Для кого: учитель. Объём: S (полдня). Бэкенд: нет. Откуда идея: Google Classroom Analytics, Teams Insights, Kundalik.Family (важные дела), Seesaw (Highlights), аудит: нет недельной сводки.

Над списком классов на /oqituvchi появляются 3–5 строк-действий из уже загруженного TeacherOverview/ClassReport: «7 o'quvchi 10 kun kirmadi», «Eng qiyin mavzu: Xonliklar — 42%», «Topshiriq muddati ertaga: 18/33», «Sinf maqsadiga yetdi» — каждая ведёт ссылкой с якорем в нужное место. Баннер «O'tgan tashrifdan: +N test, +M suhbat, K bola to'xtadi» считается по метке в localStorage. Кнопка «Yangilash» с временем последней загрузки и автообновление раз в 60 с, пока страница открыта на проекторе. Пустое состояние «Hammasi joyida».

Критерии приёмки:
- На /oqituvchi над статистикой есть карточка «Diqqat talab» с 0–5 строками; каждая строка — ссылка с якорем (#oquvchilar, #mavzular, страница задания), по клику страница прокручивается к нужной карточке.
- Правила: просроченное задание → «{n} o'quvchi bajarmadi»; срок в 24 ч → «muddati ertaga: done/total»; неактивные ≥1 → «{n} o'quvchi 7 kun kirmadi»; слабейшая тема <60% → «Eng qiyin mavzu»; класс с ≥80% и 100% активностью → «maqsadiga yetdi»; при отсутствии — «Hammasi joyida».
- Баннер «O'tgan tashrifdan: +N test, +M suhbat, K bola to'xtadi» показывается, если в localStorage есть метка старше 1 ч, и считается по разнице quizzesTotal/chatsTotal/activeWeek; метка перезаписывается при уходе со страницы, а не при автообновлении.
- Кнопка «Yangilash» перезапрашивает overview/classes/assignments и обновляет «Yangilangan: HH:MM»; автообновление каждые 60 с только при видимой вкладке (fake timers + visibilityState).
- Ошибка /api/teacher/assignments (B27 ещё нет) не ломает страницу — инсайты строятся без заданий.
- Тексты uz/ru; строки ≤ 5, приоритет: просрочено → срок завтра → неактивные → тема → цель.
- vitest insights.test.ts и Insights.test.tsx зелёные.

## Спринт 5. Мотивация, наставник и учитель как роль ✅

**Цель.** Ученик получает персональный «Keyingi qadam», щит серии и праздники вех, предок проверяет его по тому, что обсуждали, а учитель хвалит одним тапом; учитель регистрируется как учитель через заявку и печатает тест с ключом, карточки и пакет к уроку для класса, где нет ни проектора, ни телефонов.

### B07 · Персональные рекомендации «Keyingi qadam» / Shaxsiy tavsiyalar «Keyingi qadam»
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: IXL (Recommendations wall), Khan Academy (Up next), Coursera.

GET /api/profile/next-steps отдаёт 3–5 карточек по правилам без ML: задание учителя (приоритет 1), тема с худшим средним из последних 10 quiz_results, «добей до мастера» при 70–89%, следующая по хронологии эпоха без попыток, герой текущей эпохи без беседы, фильм эпохи без completedAt. Карточки показываются на главной под «Продолжить», в профиле и на экране результата теста (блок B06). В лёгком режиме — текстовые ссылки. Ученик всегда видит конкретный следующий шаг, а не каталог из 1800 карточек.

Критерии приёмки:
- GET /api/profile/{clientId}/next-steps для профиля без истории возвращает 3 карточки: NEXT_ERA (первая эпоха по ordinal), HERO_TALK (герой этой эпохи), FILM (если у эпохи есть PUBLISHED-фильм) — не меньше 3 и не больше 5 элементов, отсортированных по priority
- Для профиля, у которого последние 10 quiz_results содержат тему со средним < 50 %, первая карточка (при отсутствии задания учителя) — WEAK_TOPIC с href этой темы и pct в hint
- Тема с лучшим результатом 70–89 % даёт карточку MASTER; тема с 90 %+ или < 70 % её не даёт; тема из WEAK_TOPIC не дублируется в MASTER
- Герой, с которым уже есть Conversation, не предлагается в HERO_TALK; фильм с FilmWatch.completedAt != null не предлагается в FILM
- riddle-результаты не участвуют в расчёте слабой темы
- На главной (под «Продолжить»), в профиле (под панелью звания) и на экране результата теста виден блок «Keyingi qadam»/«Следующий шаг» с карточками-кнопками; на экране результата карточка текущего scope не показывается
- В лёгком режиме (html[data-lite]) блок рендерится как список текстовых ссылок без Panel и анимаций
- Переход по /testlar?davr=temuriylar открывает экран выбора сложности для Темуридов; /filmlar?film=3 открывает карточку фильма 3
- Все тексты блока переключаются UZ/RU через useT; заголовки карточек берутся из nameRu/titleRu при наличии, иначе uz
- JUnit NextStepsServiceTest и vitest NextSteps.test.tsx проходят; vitest существующих тестов не ломается

### B05 · Щит серии и праздники вех / Seriya qalqoni va bosqich bayramlari
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Duolingo (streak freeze, milestones), Sololearn (Streak Saver), аудит: стрик хрупкий.

Поле learner_profiles.streak_shields (0–2): при пропуске ровно одного дня LearnerProfile.touch() списывает щит, сохраняет серию и возвращает флаг shieldUsed. Щиты не покупаются — +1 за каждые 7 дней серии, за безошибочный тест и из сундука «Bugun». На вехах 3/7/14/30/100 дней ученик видит экран-печать на пергаменте и получает предмет экипировки; при сработавшем щите маскот говорит «Qalqon seriyangni saqlab qoldi» вместо грусти. В профиле — 7 кружков недели.

Критерии приёмки:
- Пропуск ровно одного дня при streak_shields>0: серия продолжается (+1 за сегодняшний день), streak_shields уменьшается на 1, shield_used_on = сегодня, SubmitResult.shieldUsed = true
- Пропуск одного дня при streak_shields=0 или пропуск двух и более дней → серия = 1, щит не списывается
- Каждые 7 дней серии (7, 14, 21…) щит начисляется ровно один раз (повторные touch в тот же день не добавляют), максимум 2 щита
- Безошибочный тест из ≥3 вопросов (не riddle) добавляет щит (до максимума 2); тест с ошибкой — нет
- GET /api/profile/{clientId} отдаёт streakShields, shieldUsedToday, pendingMilestone и weekDays из 7 булевых значений, где последний — сегодняшний день
- При достижении 3/7/14/30/100 дней ученик видит экран-печать на пергаменте с названием открытого STREAK-предмета; после «Davom etamiz» POST milestone-seen, и экран больше не показывается для этой вехи
- Если сработал щит, маскот при входе и после теста говорит «Qalqon seriyangni saqlab qoldi» (ru: «Щит сохранил твою серию»), а не грустную фразу
- В профиле видны 7 кружков недели с подписями дней UZ/RU и счётчик щитов n/2; в шапке у серии появляется 🛡️n при n>0
- В лёгком режиме экран вехи показывается без конфетти и анимации
- Flyway-миграция применяется на существующей базе: best_streak заполнен текущим streak_days, предметы STREAK для 5 вех существуют (без дублей)

Миграция: `seriya_qalqoni_va_bosqichlar`.

### B19 · «Meni sinab ko'r»: предок задаёт вопросы по обсуждённому / «Meni sinab ko'r»: ajdod muhokama qilingan mavzudan savol beradi
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Quizlet (Q-Chat), Khanmigo (Socratic mode), аудит: микро-тест не по обсуждённому.

В диалоге с предком появляется кнопка «Meni sinab ko'r»: герой задаёт question_uz одной из своих карточек, в приоритете — те, что уже использовались в беседе (ChatMessage.usedFactId); ответ — 3 варианта или свободный текст через существующий keyword-движок. Верно — пергамент с источником и +3 XP, неверно — текст карточки без выдумок. Мини-квиз после 2 ответов берётся из обсуждённых factCardId, а не случайно по всему герою; беседа начинает давать небольшой XP. Всё детерминированно, без LLM-ключа — чат превращается из справки в проверяемое обучение.

Критерии приёмки:
- POST /api/chat/{slug}/probe после беседы, где использовались карточки A и B, возвращает вопрос по A или B (не по случайной карточке героя), 3 варианта-факта, среди которых factUz целевой карточки, questionRu/optionsRu при наличии русских текстов
- Повторный probe в той же беседе не повторяет карточку, на которую уже дан верный ответ; когда обсуждённые исчерпаны — берёт остальные карточки героя детерминированно
- Верный ответ (вариант или свободный текст с ключевым словом карточки) → correct=true, +3 XP к профилю, ChatProbe.correct=true; второй верный ответ по той же карточке в той же беседе XP не даёт
- Неверный ответ → correct=false, в ответе factUz/factRu и source карточки, xpEarned=0; никакого сгенерированного текста
- Ответ на чужую/уже отвеченную пробу → 404/409
- GET /api/quiz/hero/{slug}?clientId=… после двух проб отдаёт вопросы, у которых factCardId входит в обсуждённые карточки (при наличии таких вопросов), добитые случайными до microQuizSize; без clientId поведение прежнее
- POST /api/chat/{slug} первый фактический ответ в беседе за день даёт xpEarned=2, последующие в тот же день — 0; отказы NO_FACT/OFF_TOPIC XP не дают
- В интерфейсе кнопка «Meni sinab ko'r» появляется после первого фактического ответа предка, кнопка «Mikro-sinov» — после 2 отвеченных проб; верный ответ показывает пергамент с источником и «+3 XP», маскот радуется; неверный — текст карточки в пунктирной рамке
- Все тексты карточки проверки переключаются UZ/RU; при отсутствии optionsRu показываются узбекские варианты
- Всё работает без LLM-ключа (FactCardRetrievalEngine); JUnit ProbeServiceTest и vitest ProbeCard.test.tsx проходят

Миграция: `ajdod_sinovi`.

### B30 · Похвала и баллы учителя одним тапом / O'qituvchi maqtovi va ballari bir bosishda
Для кого: ученик и учитель. Объём: M (день). Бэкенд: да. Откуда идея: ClassDojo (Points), Google Classroom (private comments), Seesaw (comments), Kundalik.Family.

Таблица teacher_award (teacher_id, profile_id, skill_code, xp, text ≤300, created_at, seen_at) и POST /api/teacher/classes/{id}/award {profileIds, skillCode} с лимитом 1 стикер в день на ученика. На странице класса и ученика учитель открывает bottom-sheet с 6 плитками («Barakalla!», «Faol ishtirok», «Darsda so'rayman», «Yana urinib ko'r» …) и кнопкой «Butun sinfga». Ученик видит «запечатанное письмо» в профиле и в колокольчике, получает +5–10 XP и реакцию маскота; ответить можно только «Rahmat» одной кнопкой — никаких чатов. Новый UnlockType TEACHER_AWARDS открывает редкие предметы экипировки.

Критерии приёмки:
- POST /api/teacher/classes/{id}/award {profileIds:[a,b], skillCode:"BARAKALLA"} создаёт по записи teacher_awards для a и b, начисляет каждому +10 XP и возвращает awarded=2
- Повторная похвала тому же ученику тем же учителем в тот же день (Tashkent) не создаётся: awarded=0, skipped=1, skippedProfileIds=[a]
- profileIds=null → похвала всему классу (все profiles с classroomId); ученик чужого класса в списке → 404; чужой класс → 404; неизвестный skillCode → 400; текст > 300 символов → 400
- Учитель на странице класса открывает bottom-sheet с 6 плитками и кнопкой «Butun sinfga», на странице ученика — с одной целью; после отправки карточки/таблица показывают ✓ «сегодня похвален» и счётчик похвал
- Ученик видит в профиле «запечатанное письмо», в шапке — конверт с числом непрочитанных; клик вскрывает письмо (seen_at ставится), показывает плитку, текст учителя и +N XP, маскот празднует
- Единственный ответ — кнопка «Rahmat» (thanked_at), повторное нажатие невозможно; текстового ввода у ученика нет
- Снаряжение с unlock_type TEACHER_AWARDS открывается при достижении числа похвал: GET /api/avatar показывает unlocked=true для «Ustoz muhri» после 3 похвал, progress 2/3 до этого
- Все тексты листа, письма и плиток двуязычны UZ/RU; названия плиток на бэке и фронте совпадают
- Существующие ClassroomServiceTest и AvatarUnlockTest обновлены под новые конструкторы и проходят; новый TeacherAwardServiceTest и vitest AwardSheet.test.tsx проходят
- Миграция добавляет TEACHER_AWARDS в CHECK avatar_items без потери существующих типов и вставляет 2 RARE-предмета

Миграция: `oqituvchi_maqtovi`.

### B52 · Учительский аккаунт: заявка «Я учитель», профиль, исключение из детских механик / O'qituvchi hisobi: «Men o'qituvchiman» arizasi, profil, bolalar mexanikalaridan chiqarish
Для кого: учитель. Объём: M (день). Бэкенд: да. Откуда идея: Google Classroom, Яндекс Учебник (регистрация учителя), аудит: стать учителем можно только через детскую регистрацию.

В /royxat появляется флажок «Men o'qituvchiman» → короткий путь (ФИО, школа, район, без маскота и архетипа) и статус PENDING_TEACHER. Методист в /admin/foydalanuvchilar видит очередь заявок с кнопкой «Tasdiqlash»; после выдачи роли учителю приходит уведомление в колокольчик (B29), а токен перевыпускается без выхода. Профиль учителя получает смену пароля и школу. ClassroomService.join запрещает учителю вступать в собственный класс, учитель исключается из публичного рейтинга. Без этого новая школа подключается только через детскую регистрацию и ручную выдачу роли.

Критерии приёмки:
- POST /api/auth/register с teacher=true и без birthDate создаёт users(role=USER, teacher_status=PENDING, teacher_requested_at), learner_profiles без avatar_gender/archetype/mascot, без стартового снаряжения и с excluded_from_ranking=true; ответ содержит teacherStatus="PENDING"
- Регистрация ученика (teacher отсутствует/false) не изменилась: birthDate обязателен, герой и маскот создаются, excluded_from_ranking=false
- GET /api/admin/teacher-requests отдаёт только PENDING (старые первыми); POST approve переводит role=TEACHER, teacher_status=APPROVED, пишет аудит; reject → REJECTED без смены роли
- GET /api/auth/me возвращает роль и teacherStatus из БД; POST /api/auth/refresh после одобрения отдаёт новый JWT с ролью TEACHER, и /api/teacher/classes с ним отвечает 200 — без выхода из аккаунта
- Профиль учителя (PENDING) на детском сайте показывает статус заявки без маскота, героя и «Мой класс»; после одобрения появляется кнопка в /oqituvchi, а кабинет открывается без повторного ввода пароля
- GET/PUT /api/teacher/me меняют ФИО и школу; новая школа подставляется в ClassroomService.create; POST /api/teacher/me/password с неверным текущим паролем → 401, с новым < 6 → 400
- Учитель-владелец класса при POST /api/classroom/join со своим кодом получает 400 с текстом «O'qituvchi o'z sinfiga o'quvchi sifatida qo'shila olmaydi»; аккаунт с ролью TEACHER → 403
- Профили с excluded_from_ranking=true отсутствуют в GET /api/leaderboard для ALL/WEEK/MONTH и не учитываются в rank других
- В /royxat флажок «Men o'qituvchiman» переключает путь на 2 шага (без даты рождения, героя, типа и маскота), кнопка «Ariza yuborish»; тексты UZ/RU
- Миграция помечает существующих TEACHER как APPROVED и исключает их профили из рейтинга; JUnit AuthServiceTeacherTest, обновлённый ClassroomServiceTest и vitest register.test.ts проходят

Миграция: `oqituvchi_arizasi`.

### B63 · Печатные материалы: тест с ключом, карточки, пакет к уроку / Chop etish materiallari: kalitli test, kartochkalar, dars paketi
Для кого: учитель. Объём: M (день). Бэкенд: нет. Откуда идея: Wordwall (print worksheet), Quizlet (print), Mission US (Classroom Guides), Khanmigo (exit ticket), Wayground Paper Mode.

Маршрут oqituvchi/chop/[scope]?n=10&lang=uz|ru с @media print (светлый фон, без орнаментов). Вариант A — 10 вопросов с квадратиками A/B/C/D в двух перемешанных вариантах, ключ ответов и пояснения на отдельном листе; вариант B — карточки «вопрос/факт» 2×4 с линиями сгиба и источником; вариант C — «Dars paketi»: выжимка эпохи из biographyUz, 3 главных героя с датами, 5 карточек, 3 вопроса для обсуждения. Кнопки «Chop etish» на странице класса и у слабой темы в отчёте. Только window.print(), без PDF-библиотек и изменений БД — для классов без проектора и телефонов это основной способ использовать платформу на уроке.

Критерии приёмки:
- GET /api/teacher/print/era:temuriylar?n=10&seed=7 (с учительским токеном) отдаёт 10 вопросов с correctIndex и explanationUz, 10 карточек, 3 героев эпохи, summaryUz из biographyUz; без токена — 401, с детским токеном — 403
- Повторный запрос с тем же seed отдаёт тот же набор и порядок; n=50 ограничивается до 20, n=1 — до 5; неизвестный scope → 400
- Публичные /api/quiz/** по-прежнему не содержат correctIndex
- Страница /oqituvchi/chop/era%3Atemuriylar?type=test печатает два варианта с разным порядком вопросов и вариантов и отдельный лист ключа, где буквы соответствуют своим вариантам (проверяется print.test.ts)
- type=cards даёт листы по 8 карточек 2×4 с пунктирными линиями сгиба, вопросом сверху, фактом и источником снизу
- type=packet даёт выжимку эпохи, 3 героев с годами, 5 карточек, 3 вопроса для обсуждения и строку домашнего задания с местом для кода класса
- В режиме печати (window.print / эмуляция media print) фон белый, шапка кабинета и панель управления скрыты, листы разделены page-break, формат A4
- Переключатель языка печати меняет только печатный контент (uz/ru), интерфейс панели остаётся на языке сайта; при отсутствии ru-текста печатается uz
- На странице класса есть кнопка «Chop etish» в шапке и ссылки «Test»/«Kartochkalar» у строк тем (кроме film:), открывающиеся в новой вкладке
- Не добавлено ни одной npm-зависимости (нет PDF-библиотек) и ни одной миграции; vitest print.test.ts и JUnit PrintPackServiceTest проходят

## Спринт 6. Игры, урок одной кнопкой, вход без барьеров, телефон ✅

**Цель.** Сайт быстро работает на слабых Android и ставится на телефон как PWA с офлайн-оболочкой; из тех же данных появляются пять игр, учитель собирает урок одной кнопкой «Bugungi dars» и даёт задание по короткой ссылке без входа, а новый ученик получает первую победу за 3 минуты ещё до регистрации. Порядок внутри спринта: B44 первым, B38 последним.

### B44 · Производительность на слабых телефонах и медленной сети / Kuchsiz telefonlar va sekin tarmoqda tezlik
Для кого: ученик и учитель. Объём: M (день). Бэкенд: да. Откуда идея: аудит: производительность.

На сервере WebConfig.addCorsMappings получает .maxAge(3600), Content-Type ставится только при наличии body — GET-запросы идут без preflight. На клиенте простой SWR-кэш профиля, аватара, heroes и eras в lib — шапка и маскот перестают перезапрашивать данные на каждом переходе; eraScenes, Character и WarriorFigure загружаются через next/dynamic; biographies.ru.ts переезжает в БД. Инлайн-скрипт в <head> выставляет data-lite до первой отрисовки, переходы (вихрь 620 мс, сейф 900 мс) сокращаются или отключаются по умолчанию на средних Android. Делается первым в спринте, до PWA.

Критерии приёмки:
- OPTIONS-preflight на любой /api/** отвечает заголовком Access-Control-Max-Age: 3600; в Network при переходе по 5 страницам подряд GET /api/eras и /api/heroes выполняются не более одного раза (TTL 10 мин), /api/profile/{id} — не чаще раза в 30 с, кроме события tirik-xp.
- GET-запросы без тела уходят без заголовка Content-Type (проверка в Network: для /api/eras нет OPTIONS).
- После прохождения теста (событие tirik-xp) XP в шапке обновляется без перезагрузки (прежняя анимация xpBumped работает).
- Первый JS-чанк лендинга и оболочки не содержит eraScenes: в `next build` размер First Load JS для `/` и `/(shell)/*` уменьшается, eraScenes/Character/WarriorFigure появляются как отдельные чанки.
- На странице /qahramonlar/amir-temur/tarjimai-hol при RU показывается русская биография из БД (столбец heroes.biography_ru), файл biographies.ru.ts отсутствует в репозитории, `npm run build` и `vitest` зелёные.
- В админке карточка предка имеет поля «Tarjimai hol (ru)» и «Qisqacha ma'lumot (ru, JSON)», сохранение PUT /api/admin/heroes/{id} записывает их.
- При localStorage tirik-engil=on атрибут data-lite присутствует на <html> уже в первом кадре (проверка: в DevTools Performance нет кадра без атрибута; визуально нет «мигания» анимаций при загрузке).
- На Android с hardwareConcurrency ≤ 6 (эмуляция UA + override) вихрь перехода длится 320 мс, сейф — 450 мс, «солнечный занавес» не показывается; на десктопе всё как раньше.
- Все существующие vitest/JUnit тесты проходят; добавлены cache.test.ts, liteBoot.test.ts, WebConfigTest.

Миграция: `ajdod_tarjimai_holi_ruscha_bazada`.

### B73 · Игровые шаблоны: Juftlash, Tartibla, Qaysi davr?, Tezkor takror, Xaritada top / O'yin shablonlari: Juftlash, Tartibla, Qaysi davr?, Tezkor takror, Xaritada top
Для кого: ученик и учитель. Объём: M (день). Бэкенд: да. Откуда идея: Wordwall (one set — many templates), Quizlet (Match), Memrise (Speed Review), Nearpod (Xaritada bos), Baamboozle, Horrible Histories.

Без нового контента, из fact_cards, events, heroes и карт: «Juftlash» — соединить пары герой↔дело и дата↔событие на время с личным рекордом; «Tartibla» — расставить 5 событий по хронологии; «Qaysi davr?» — рассортировать 8 героев/событий по эпохам; «Tezkor takror» — 60 с, 4 варианта, 3 жизни; «Xaritada top» — тап по городу на существующей SVG-карте эпохи. Выбор игры в /testlar и в наборе урока (B64), проекторный режим для «Sinf jangi». XP начисляется по scope game:{kind}:{era} через существующий submit; в лёгком режиме — без анимаций. Хронологическое упорядочивание — ключевой предметный навык истории.

Критерии приёмки:
- GET /api/games/juftlash?era=temuriylar возвращает 6 пар (items/targets по 6) без решения в теле; GET /api/games/juftlash?era=antik при < 4 предках с разными титулами возвращает 404 с сообщением.
- POST /api/games/{kind}/submit с полностью верными ответами первый раз за день даёт xpEarned=20 и запись quiz_results со scope game:{kind}:{era}; повторный submit в тот же день — xpEarned=0, firstAttempt=false; результат с total<5 — 0 XP.
- POST /api/quiz/submit со scope game:tezkor:temuriylar возвращает 400.
- В /oyinlar на телефоне 360px все 5 игр играбельны одним пальцем без drag-n-drop; кнопки ответов ≥ 56px в Qaysi davr?, ≥ 44px в Tartibla.
- Juftlash: после верной пары она подсвечивается зелёной и исчезает, неверная — красная и сбрасывается; рекорд времени сохраняется в localStorage и показывается при следующем запуске.
- Tezkor takror заканчивается при 0 жизней или 0 секунд, итог показывает счёт из ответов (total = число отвеченных), XP через GameResult.
- Xaritada top: тап в пределах 45 единиц от города засчитывается, точка города показывается после ответа; карта остаётся CentralAsiaBase с тем же viewBox.
- В лёгком режиме (data-lite) ни одна игра не вызывает confetti и framer-motion-анимаций (проверка: `html[data-lite]` + отсутствие canvas confetti).
- В отчёте учителя (sinf/[id]) игровые результаты отображаются строкой «O'yin · Juftlash · Temuriylar davri» (RU: «Игра · Пары · Эпоха Тимуридов»).
- Режим ?projector=1 увеличивает шрифт на 35% и показывает подпись «Proyektor rejimi»; /testlar содержит блок «O'yinlar» со ссылками на /oyinlar.

### B77 · Задание по короткой ссылке без входа: имя → тест → результат учителю / Kirishsiz qisqa havola orqali topshiriq: ism → test → natija o'qituvchiga
Для кого: ученик и учитель. Объём: M (день). Бэкенд: да. Откуда идея: Яндекс Учебник / Uchi.ru (задание по коду без входа), Kahoot (assigned PIN), Wordwall (assignment link).

У каждого задания (B27) появляется код вида K7P3 и ссылка tiriktarix.uz/v/K7P3: гость вводит только имя (без пароля и персональных данных) и проходит тест; результат пишется в assignment_guest_results (assignment_id, display_name, anonymousClientId, score). Учитель видит такие результаты отдельной строкой «mehmon: Санжар» с кнопкой «Hisobga bog'lash» — выбор ученика из ростера; вошедший ученик имя не вводит. При последующей регистрации с того же anonymousClientId результат переносится (attachTo уже есть). Аккаунты не создаются, контакты не собираются — ответ на реальность «30 детей, 10 телефонов, половина без аккаунтов».

Критерии приёмки:
- У каждого задания после создания есть guestCode из 4 символов алфавита ABCDEFGHJKMNPQRSTUVWXYZ23456789; у заданий, созданных до миграции, код появляется при первом чтении.
- GET /api/v/K7P3 без токена возвращает вопросы задания без correctIndex; неизвестный код → 404 с сообщением «Bunday havola topilmadi».
- Гость без аккаунта на /v/K7P3 вводит только имя и проходит тест; в assignment_guest_results появляется одна строка (display_name, anonymous_client_id, score, total), XP гостя записан в его анонимный learner_profile.
- Повторное прохождение тем же браузером обновляет строку (лучший счёт), а не создаёт вторую; имя короче 2 символов или с @/цифрами-только → 400 с понятным текстом.
- Вошедший ученик на /v/K7P3 не видит шаг имени; его результат попадает в результаты B27 как обычный, гостевой строки нет.
- Учитель видит гостевые строки отдельно, выбирает ученика из ростера своего класса и привязывает; попытка привязать к ученику чужого класса → 404; повторная привязка → 409.
- После регистрации с тем же anonymousClientId и вступления в класс гостевой результат появляется под именем ученика в результатах задания без действий учителя.
- На странице задания учителя есть ссылка tiriktarix.uz/v/{code}, кнопка копирования и (если есть компонент B35) QR.
- Все тексты в uz и ru через useT; QuizRunner без пропа onSubmit работает как прежде (существующие страницы не затронуты).

Миграция: `topshiriq_mehmon_natijalari`.

### B64 · «Bugungi dars»: набор урока одной кнопкой и панель «Начать урок» / «Bugungi dars»: bir tugma bilan dars to'plami va «Darsni boshlash» paneli
Для кого: учитель. Объём: M (день). Бэкенд: да. Откуда идея: Nearpod (Quick Launch), Khanmigo (teacher tools), Minecraft Education (lesson library), Duolingo for Schools, BBC Bitesize (class clips).

На главной панели учителя — сетка эпох и поиск по героям → карточка-набор к теме: «Sinf jangi», «O'yinlar» (B73), «Chop etish» (B63), «Topshiriq berish» (B27), «Film + 3 savol», «Ajdod bilan suhbat uchun 3 savol». GET /api/teacher/kit/{eraCode} подбирает вопросы, сбалансированные по темам (переиспользуется перемешивание загадки дня), справочная таблица «sinf 7/8/9 → эпохи/четверть» фильтрует по программе. У каждой слабой темы в отчёте — «Topshiriq qilib bering» с предзаполненным scope и сроком 7 дней. Без генерации ИИ — только проверенные вопросы; учитель получает ежедневную точку входа «начать урок».

Критерии приёмки:
- GET /api/teacher/kit/temuriylar возвращает ровно 10 вопросов с correctIndex, не более ceil(10/числоГрупп) вопросов на одного предка при достаточном пуле, 3 предков, 3 chatPrompts (из fact_cards с question_uz), до 5 событий, film или null, grades=[7].
- Два запроса kit в один день без shuffle дают одинаковый набор; с shuffle=1 — другой; с ?hero=amir-temur первые до 5 вопросов — вопросы Амира Темура и он первый в heroes.
- GET /api/teacher/kit/curriculum содержит все 9 узбекских эпох хотя бы раз; GET /api/teacher/kit/search?q=улуг возвращает Мирзо Улугбека с eraCode.
- Без учительского токена эндпоинты /api/teacher/kit/** возвращают 401/403.
- На /oqituvchi сверху блок «Bugungi dars» с чипсами класса; выбор «7-sinf» оставляет эпохи 7 класса; поиск по предку ведёт на /oqituvchi/dars/{era}?hero={slug}.
- Страница /oqituvchi/dars/temuriylar показывает 6 плиток «Начать урок», ссылки ведут на /oyinlar?kind=…&era=temuriylar&projector=1 и на формы B27/B63/B62 с предзаполненными параметрами.
- В отчёте класса у каждой темы есть кнопка «Topshiriq qilib bering» со ссылкой, содержащей scope темы и due=7.
- Кнопка «Копировать текст вопросов» кладёт в буфер 10 вопросов с вариантами и пометкой правильного.
- Все тексты переключаются UZ/RU; vitest и JUnit зелёные.

### B34 · Онбординг: короткая регистрация и первая победа за 3 минуты / Onboarding: qisqa ro'yxatdan o'tish va 3 daqiqada birinchi g'alaba
Для кого: ученик. Объём: M (день). Бэкенд: да. Откуда идея: Khan Academy Kids, Duolingo (lesson before signup), PBS Kids, аудит: регистрация 5 обязательных шагов.

Район, школа и ФИО на шаге 2 /royxat становятся необязательными (дозапрашиваются при вступлении в класс или заполняются учителем через B53); на бэкенде ослабляется V91-валидация для роли USER без класса. Поток «Boshlash» с лендинга: выбор маскота → 3 вопроса с картинками (QuizRunner без таймера) → первый сундук → «Natijani saqlab qo'yamizmi?» с логином; XP гостя переносится через anonymousClientId. Кнопки ≥56px, минимум текста; вопрос «Nechinchi sinfdasan?» ставит текущую эпоху первой на главной. Делается после B53, чтобы оба изменения регистрации не конфликтовали в username.ts.

Критерии приёмки:
- POST /api/auth/register с {username, password, mascot, grade:7, anonymousClientId} без имени/школы создаёт аккаунт (200), профиль имеет grade=7 и пустые first_name/last_name; с некорректным именем (цифры) по-прежнему 400.
- PATCH /api/auth/me/details без токена → 401; с токеном сохраняет имя/фамилию/класс и /api/auth/me возвращает detailsComplete=true.
- GET /api/quiz/starter?grade=7 возвращает 3 вопроса с portraitUrl предка (если у эпохи есть предки с портретами); submit scope=starter даёт до 30 XP один раз в жизни, повторный — 0 XP и firstAttempt=false.
- Гость проходит /boshlash (маскот → класс → 3 вопроса → сундук) за ≤ 3 минуты, не вводя ни одного текстового поля до экрана сохранения; все кнопки шагов ≥ 56px (проверка getBoundingClientRect ≥ 56).
- После «Сохранить» с псевдонимом и паролем XP сундука (например 30) виден в шапке и /profil, маскот — выбранный на шаге 1, grade сохранён.
- «Keyinroq» ведёт на главную, XP остаётся у гостя (localStorage clientId), повторное открытие /boshlash для гостя с пройденным starter сразу показывает экран сохранения (starter уже был — firstAttempt=false).
- На главной и в /testlar эпоха выбранного класса стоит первой с бейджем «Sening sinfing»; без выбранного класса порядок прежний.
- В /royxat шаг 2 можно пропустить; при заполнении некорректной даты/имени кнопка по-прежнему блокируется с подсказкой.
- После вступления в класс на /sinfim ученик без имени видит форму дозапроса и может её пропустить; учитель в отчёте видит введённое имя.
- Существующие тесты username.test.ts, LangSwitch, teacher — зелёные; добавлены grade.test.ts, StarterQuiz.test.tsx, AuthServiceOptionalDetailsTest.

Миграция: `oquvchi_sinf_raqami`.

### B38 · PWA: манифест, theme-color, оболочка офлайн / PWA: manifest, theme-color, oflayn qobiq
Для кого: ученик и учитель. Объём: M (день). Бэкенд: нет. Откуда идея: BBC Bitesize app, Khan Academy Kids (offline), аудит: нет PWA.

Добавляются public/manifest.webmanifest (name, short_name, иконки 192/512, display standalone, background #0a0d13, theme #c8a247) и export viewport с themeColor в layout.tsx. Service worker кэширует оболочку и статические ассеты (API вслепую не кэшируется) и показывает детскую офлайн-страницу; на Android появляется баннер «Telefonga o'rnat». В шапке — индикатор «Internetsiz rejim». Делается последним в спринте, после B44, чтобы precache не зафиксировал ассеты до перф-изменений.

Критерии приёмки:
- Lighthouse PWA (Chrome, production build): манифест валиден, есть иконки 192/512 и maskable, theme-color #c8a247, service worker зарегистрирован, страница отвечает 200 в офлайне (offline fallback).
- В Chrome на Android появляется системный prompt установки, а на сайте — баннер «Telefonga o'rnat»; «Keyin» скрывает его на 14 дней (localStorage tirik-pwa-dismissed); в standalone-режиме баннер не показывается; в /admin и /oqituvchi баннера нет.
- В офлайне переход по любому адресу сайта показывает детскую страницу /offline с кнопкой «Qayta urinish»; ни один запрос к api.tiriktarix.uz не обслуживается из кэша (DevTools → Application → Cache Storage не содержит URL API).
- В шапке при потере сети появляется «Internetsiz rejim», при возврате сети исчезает и профиль перезапрашивается.
- `/sw.js` отдаётся с Cache-Control: no-cache; после деплоя с новым VERSION старый кэш tt-shell-* удаляется при activate.
- Файлы из /_next/static/ после первой загрузки отдаются из кэша (cache-first), навигации — network-first с таймаутом 6 с.
- В dev-режиме (`next dev`) service worker не регистрируется; `npm run build` проходит; vitest зелёный (pwa.test.ts, online.test.ts, sw.test.ts).

## Спринт 7. Коллекция, время и вызов ✅
Добавлен 11 декабря 2026 после разбора 66 учебных сайтов (отчёт — `docs/issledovanie_uchebnyh_saytov.md`, спецификации — `docs/sprintlar/sprint-7/`). Миграции V351–V355.

- ✅ B48 · Альбом предков с редкостью карточек (/albom, счётчик в профиле).
- ✅ B86 · Игра «Qachon?»: угадай год, очки за близость (шестая игра в /oyinlar).
- ✅ B90 · Задание-игра от учителя (тип O'yin, цель по сумме очков). Миграция `oyin_topshiriq`.
- ✅ B47 · «Kim bu?» — загадка дня с кнопкой «Telegramda ulashish» (/kim-bu). Миграция `kimbu_natija_indeksi`.
- ✅ B88 · «Qal'ani himoya qil»: весь класс против войска в «Sinf jangi».
- ✅ B91 · Честная контрольная: ответы после срока, свой вариант каждому. Миграция `halol_nazorat`.
- ✅ B87 · Шкала времени на картах с режимом «Avto».
- ✅ B89 · «Juft seriya»: общая серия с одноклассником. Миграция `juft_seriya`.
- ✅ B50 · «Ota-onamga ko'rsat»: недельная карточка для родителей по ссылке (/ota-ona/[token]). Миграция `ota_ona_havolasi`.

## Не вошло в план (с причиной)

- B09 «Уровни мастерства по темам» (impact 4, L) — 2,5 дня съедают полспринта, нужны накопленные quiz_answers (B10) и поштучная проверка (B22); фундамент заложен, первый кандидат на спринт 7, вместе с ним уходит B60.
- B13 «Интервальное повторение карточек SM-2» (impact 4, L) — тетрадь ошибок B11 закрывает главный кейс «повтор ошибок» в 2,5 раза дешевле; полноценный SM-2 — следующий цикл.
- B16 «Глобальный поиск и серверная пагинация библиотеки» (impact 4, M) — B15 даёт поиск там, где он нужен ученику и учителю; серверная пагинация логично делается вместе с B82 после B44, не хватило объёма в спринте 6.
- B26 «Цель класса и командный квест недели» (impact 4, M) — социальная надстройка над B25; рейтинг класса, подиум недели (B25) и похвала учителя (B30) уже дают классу общую связку, место отдано B63/B52/B19 по требованию судей.
- B39 «Офлайн-пакет эпохи» (impact 4, L) — зависит от PWA B38, который выходит только в спринте 6; следующий цикл.
- B45 «Страница эпохи как путь с узлами» (impact 4, M) — микро-уроки B71, рекомендации B07 и прогресс на карточках B08 уже ведут ученика «что дальше» внутри эпохи; дорожка с узлами — первый пупил-кандидат на следующий цикл (dep B08 выполнен).
- B60 «Mahorat xaritasi» (impact 4, M) — зависит от B09, который не вошёл.
- B61 «Живая викторина класса по коду» (impact 4, L) — требует телефон у каждого ученика и polling-инфраструктуру; B62 «Sinf jangi» закрывает игру на уроке без устройств, B77 — задание на телефонах без аккаунтов; следующий цикл.
- B76 «Qaror qabul qil»: текстовый квест-решение (impact 4, L) — нужен авторский сюжетный контент методиста и редактор сцен, не реализуется агентами за один прогон.
- B82 «Диета трафика» (impact 4, M) — зависит от B44 из спринта 6; первый кандидат следующего цикла вместе с B16.
- B03 «Загадка дня знает, что решена» (impact 3, S) — в спринте 2 уже 7 пунктов; «мелочь на сдачу», если в спринтах 1–2 останется время.
- B14 «Закладки» (impact 3, M) — по объёму; флеш-карты из факта одним тапом (B12) частично закрывают потребность.
- B20 «Дуэль: разбор ошибок, ник, поиск тем» (impact 3, M) — по объёму; поиск по дуэльным темам входит в B15, разбор по quiz_answers — следующий цикл.
- B23 «Пояснение всегда и объявление достижений» (impact 3, S) — fallback пояснения на текст карточки учтён в описании B22; объявление новых достижений на экране результата — «мелочь на сдачу» для спринта 4–5.
- B31 «Лента класса» (impact 3, M) — по объёму; колокольчик B29 и похвала B30 закрывают связь учитель→ученик без ленты.
- B32 «Профиль: история тестов, календарь, итог недели» (impact 3, M) — по объёму; прогресс в каталогах (B08) и тетрадь ошибок (B11) дают ученику основную картину.
- B33 «Личная цель: дни в неделю и XP в день» (impact 3, M) — по объёму; дневные квесты B02 и стрик с щитом B05 выполняют ту же роль.
- B40 «Навигация: меню, бургер, «Наверх», skip-link» (impact 3, S) — по решению судей место в спринте 6 отдано B73/B77; «добивка» следующего цикла.
- B41 «Доступность теста и чата, клавиатура» (impact 3, S) — то же, вытеснен B73/B77; следующий цикл вместе с B40.
- B42 «Мобильная типографика и тап-зоны» (impact 3, S) — вытеснен B34 (impact 4) в спринте 6; первая «мелочь на сдачу», если останется время.
- B43 «Кириллические шрифты и локализация ошибок сервера» (impact 3, S) — по объёму; детские тексты ошибок частично закрывает B37.
- B46 «Озвучка, Kichik rejim, щадящие настройки» (impact 3, M) — по объёму; следующий цикл.
- B47 «Bugun tarixda» и «Kim bu?» (impact 3, S) — по объёму; игровые шаблоны B73 дают ежедневную игру из тех же данных.
- B48 «Альбом предков» (impact 3, M) — по объёму; точки «gaplashilgan» на медальонах (B08) дают базовую коллекцию.
- B49 «Карточка результата «Ustozga ko'rsat» и грамота» (impact 3, S) — по объёму; кандидат на следующий цикл вместе с B50.
- B50 «Отчёт для родителей без аккаунта» (impact 3, S) — по объёму; кандидат на следующий цикл.
- B54 «Управление классом: переименовать, удалить, архивировать, новый код» (impact 3, S) — по решению судей место отдано B19/B52; «мелочь на сдачу» для спринта 5.
- B56 «Фильтры и сортировка учеников» (impact 3, S) — по объёму; «Diqqat talab» (B55) выделяет проблемных учеников без фильтров.
- B58 «Единые метрики активности и XP за фильмы» (impact 3, S) — по объёму; «мелочь на сдачу», желательно рядом с B57 в спринте 4.
- B59 «Свернуть N+1 в отчётах учителя» (impact 3, M) — по объёму; актуален при 5+ классах, пока классы единичные.
- B65 «Инструменты урока: группы, таймер, колесо» (impact 3, S) — по объёму; «Sinf jangi» (B62) закрывает интерактив на проекторе.
- B66 «Выходной билет и чек-ин понимания» (impact 3, M) — по объёму; следующий цикл после B27.
- B67 «Страница ученика у учителя: хронология, календарь, печать» (impact 3, S) — по объёму; список ошибок ученика приходит с B57.
- B68 «Мобильная эргономика панели учителя» (impact 3, S) — по объёму; кандидат на «добивку» спринта 2 или 5.
- B72 «Сложность у вопросов и прогрессия уровней» (impact 3, M) — нужна статистика ошибок из quiz_answers за несколько недель; следующий цикл.
- B74 «Недельные лиги и значок месяца» (impact 3, M) — по объёму; рейтинг класса B25 даёт когорту равных.
- B75 «Boshlang'ich tashxis» (impact 3, M) — зависит от B09, который не вошёл.
- B78 «Savol ustaxonasi» (impact 3, M) — по объёму; следующий цикл после B62.
- B80 «Xatolik topdingizmi?» (impact 3, S) — по объёму; кандидат на «добивку» после B29.
- B83 «Узбекская кириллица» (impact 3, M) — по объёму; следующий цикл, особенно вместе с печатными материалами B63 и B53.
- B84 «Sinf sozlamalari: тихий режим» (impact 3, S) — зависит от B54, который не вошёл.
- B85 «Hozir sinfda»: живой экран активности (impact 3, M) — по объёму; «Diqqat talab» (B55) с автообновлением раз в 60 с покрывает урок.

## Как велась работа

Каждый спринт выполняется воркфлоу: фичи собираются агентами волнами по непересекающимся файлам, затем интегратор доводит tsc/eslint/vitest/mvn test до зелёного, три ревьюера (корректность, UX и двуязычие, безопасность) дают замечания, исправляющий их закрывает. После спринта — проверка в браузере и коммит.

## Спринт 8 (ночной, малый) ✅
См. `docs/sprintlar/sprint-8/README.md`: B92 «Slaydlar», B93 «Davr yo'li» (ex-B45).
